import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

import { strFromU8, unzipSync } from 'fflate';

import { ApiError } from './errors.ts';
import type { Persistence, TikTokConnection } from './persistence.ts';
import type { BackendConfig } from './types.ts';

const TIKTOK_API = 'https://open.tiktokapis.com';
const TIKTOK_AUTH = 'https://www.tiktok.com/v2/auth/authorize/';
export const TIKTOK_APP_CALLBACK_URI = 'saveclip://tiktok/callback';
const OAUTH_STATE_TTL_MS = 10 * 60_000;
const MAX_EXPORT_BYTES = 16 * 1024 * 1024;
const TIKTOK_MEDIA_DOMAINS = [
  'tiktok.com',
  'tiktokcdn.com',
  'tiktokcdn-us.com',
  'tiktokcdn-eu.com',
  'tiktokcdn-in.com',
  'byteoversea.com',
  'ibytedtos.com',
];

type TikTokTokenResponse = {
  access_token?: unknown;
  refresh_token?: unknown;
  open_id?: unknown;
  scope?: unknown;
  expires_in?: unknown;
  refresh_expires_in?: unknown;
  error?: unknown;
};

type TikTokVideo = {
  id: string;
  title: string;
  createdAt: string | null;
  downloadUrl: string;
  grant: string;
};

function hash(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

function encryptionKey(secret: string) {
  return createHash('sha256').update('saveclip:tiktok-token:v1:').update(secret).digest();
}

export function encryptTikTokToken(value: string, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(secret), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64url')).join('.');
}

export function decryptTikTokToken(value: string, secret: string) {
  const [iv, tag, encrypted] = value.split('.');
  if (!iv || !tag || !encrypted) throw new ApiError('RESOLVER_DOWN', 'No se pudo leer la conexión de TikTok.');
  try {
    const decipher = createDecipheriv('aes-256-gcm', encryptionKey(secret), Buffer.from(iv, 'base64url'));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([
      decipher.update(Buffer.from(encrypted, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    throw new ApiError('RESOLVER_DOWN', 'La conexión de TikTok necesita volver a autorizarse.');
  }
}

function b64(value: string) {
  return Buffer.from(value).toString('base64url');
}

type TikTokGrant = { uid: string; did: string; urlHash: string; exp: number };

export function hashTikTokDownloadUrl(url: string) {
  return hash(url);
}

export function signTikTokDownloadGrant(
  url: string,
  userId: string,
  deviceId: string,
  secret: string,
  ttlSeconds: number,
) {
  const payload: TikTokGrant = {
    uid: userId,
    did: deviceId,
    urlHash: hashTikTokDownloadUrl(url),
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = b64(JSON.stringify(payload));
  const signature = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${signature}`;
}

export function verifyTikTokDownloadGrant(token: unknown, secret: string, now = Date.now()) {
  if (typeof token !== 'string') throw new ApiError('UNAUTHORIZED');
  const [body, signature] = token.split('.');
  if (!body || !signature) throw new ApiError('UNAUTHORIZED');
  const expected = createHmac('sha256', secret).update(body).digest();
  const actual = Buffer.from(signature, 'base64url');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    throw new ApiError('UNAUTHORIZED');

  let payload: Partial<TikTokGrant>;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    throw new ApiError('UNAUTHORIZED');
  }
  if (
    typeof payload.uid !== 'string' ||
    typeof payload.did !== 'string' ||
    typeof payload.urlHash !== 'string' ||
    !/^[a-f0-9]{64}$/.test(payload.urlHash) ||
    typeof payload.exp !== 'number' ||
    payload.exp < Math.floor(now / 1000)
  ) {
    throw new ApiError('UNAUTHORIZED');
  }
  return payload as TikTokGrant;
}

export function isTikTokMediaUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 8192) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      TIKTOK_MEDIA_DOMAINS.some(
        (domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`),
      )
    );
  } catch {
    return false;
  }
}

function normalizeKey(value: string) {
  return value.toLowerCase().replace(/[^a-z]/g, '');
}

function scalar(value: unknown) {
  return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
}

function extractEntries(value: unknown, output: Array<{ title: string; createdAt: string | null; url: string }>) {
  if (Array.isArray(value)) {
    value.forEach((item) => extractEntries(item, output));
    return;
  }
  if (!value || typeof value !== 'object') return;

  const record = value as Record<string, unknown>;
  const downloadField = Object.entries(record).find(
    ([key, item]) =>
      typeof item === 'string' &&
      ['postedvideodownloadlink', 'videodownloadlink'].includes(normalizeKey(key)),
  );
  if (downloadField && isTikTokMediaUrl(downloadField[1])) {
    const title =
      scalar(record.Title ?? record.title ?? record['Post Title']) || 'Video propio de TikTok';
    const createdAt = scalar(record.Date ?? record.date) || null;
    output.push({ title: title.slice(0, 200), createdAt, url: downloadField[1] });
  }
  Object.values(record).forEach((item) => extractEntries(item, output));
}

function assertArchiveSize(archive: Uint8Array) {
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  const minEndRecord = Math.max(0, archive.byteLength - 22 - 0xffff);
  let endRecord = -1;
  for (let offset = archive.byteLength - 22; offset >= minEndRecord; offset -= 1) {
    if (
      view.getUint32(offset, true) === 0x06054b50 &&
      offset + 22 + view.getUint16(offset + 20, true) === archive.byteLength
    ) {
      endRecord = offset;
      break;
    }
  }
  if (endRecord < 0) throw new ApiError('INVALID_RESPONSE', 'TikTok devolvió una exportación ZIP inválida.');

  const entryCount = view.getUint16(endRecord + 10, true);
  const centralSize = view.getUint32(endRecord + 12, true);
  const centralOffset = view.getUint32(endRecord + 16, true);
  if (
    view.getUint16(endRecord + 4, true) !== 0 ||
    view.getUint16(endRecord + 6, true) !== 0 ||
    view.getUint16(endRecord + 8, true) !== entryCount ||
    entryCount > 10_000 ||
    centralOffset + centralSize > endRecord ||
    centralOffset + centralSize > archive.byteLength
  ) {
    throw new ApiError('INVALID_RESPONSE', 'TikTok devolvió una exportación ZIP inválida.');
  }

  let offset = centralOffset;
  let totalUncompressedBytes = 0;
  for (let index = 0; index < entryCount; index += 1) {
    if (offset + 46 > centralOffset + centralSize || view.getUint32(offset, true) !== 0x02014b50)
      throw new ApiError('INVALID_RESPONSE', 'TikTok devolvió una exportación ZIP inválida.');
    const compressedBytes = view.getUint32(offset + 20, true);
    const uncompressedBytes = view.getUint32(offset + 24, true);
    const nameBytes = view.getUint16(offset + 28, true);
    const extraBytes = view.getUint16(offset + 30, true);
    const commentBytes = view.getUint16(offset + 32, true);
    if (compressedBytes === 0xffffffff || uncompressedBytes === 0xffffffff)
      throw new ApiError('PAYLOAD_TOO_LARGE', 'La exportación de TikTok supera el tamaño admitido.');
    totalUncompressedBytes += uncompressedBytes;
    if (totalUncompressedBytes > MAX_EXPORT_BYTES)
      throw new ApiError('PAYLOAD_TOO_LARGE', 'La exportación de TikTok supera el tamaño admitido.');
    offset += 46 + nameBytes + extraBytes + commentBytes;
  }
  if (offset !== centralOffset + centralSize)
    throw new ApiError('INVALID_RESPONSE', 'TikTok devolvió una exportación ZIP inválida.');
}

export function extractTikTokVideosFromArchive(archive: Uint8Array) {
  if (archive.byteLength === 0 || archive.byteLength > MAX_EXPORT_BYTES)
    throw new ApiError('PAYLOAD_TOO_LARGE', 'La exportación de TikTok supera el tamaño admitido.');
  assertArchiveSize(archive);
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(archive);
  } catch {
    throw new ApiError('INVALID_RESPONSE', 'TikTok devolvió una exportación ZIP inválida.');
  }

  const entries: Array<{ title: string; createdAt: string | null; url: string }> = [];
  let totalUncompressedBytes = 0;
  for (const [name, content] of Object.entries(files)) {
    totalUncompressedBytes += content.byteLength;
    if (totalUncompressedBytes > MAX_EXPORT_BYTES || content.byteLength > MAX_EXPORT_BYTES)
      throw new ApiError('PAYLOAD_TOO_LARGE', 'La exportación de TikTok supera el tamaño admitido.');
    if (!name.toLowerCase().endsWith('.json')) continue;
    let data: unknown;
    try {
      data = JSON.parse(strFromU8(content));
    } catch {
      throw new ApiError('INVALID_RESPONSE', 'TikTok devolvió datos de publicaciones no válidos.');
    }
    extractEntries(data, entries);
  }

  const unique = new Map<string, (typeof entries)[number]>();
  for (const entry of entries) unique.set(entry.url, entry);
  return [...unique.values()].map((entry) => ({
    ...entry,
    id: `tiktok-${hash(entry.url).slice(0, 20)}`,
  }));
}

function readExpiry(value: unknown, fallbackSeconds: number) {
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 365 * 24 * 60 * 60)
    throw new ApiError('RESOLVER_DOWN', 'TikTok devolvió una expiración de token inválida.');
  return new Date(Date.now() + (seconds || fallbackSeconds) * 1000);
}

async function readLimitedBody(response: Response, maxBytes: number) {
  const reader = response.body?.getReader();
  if (!reader) throw new ApiError('INVALID_RESPONSE', 'TikTok devolvió una respuesta vacía.');
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new ApiError('PAYLOAD_TOO_LARGE', 'La exportación de TikTok supera el tamaño admitido.');
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function isConfigured(config: BackendConfig) {
  if (!config.tiktokClientKey || !config.tiktokClientSecret || !config.tiktokRedirectUri) return false;
  try {
    const uri = new URL(config.tiktokRedirectUri);
    return uri.protocol === 'https:' && !uri.search && !uri.hash;
  } catch {
    return false;
  }
}

export function createTikTokPortability(
  config: BackendConfig,
  store: Persistence,
  { fetcher = fetch }: { fetcher?: typeof fetch } = {},
) {
  const configured = isConfigured(config);
  const refreshes = new Map<string, Promise<string>>();

  function assertConfigured() {
    if (!configured) {
      throw new ApiError(
        'NOT_AVAILABLE',
        'La integración de TikTok no está configurada en el backend.',
      );
    }
  }

  async function fetchTikTok(url: string, init: RequestInit = {}) {
    let response: Response;
    try {
      response = await fetcher(url, {
        ...init,
        redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError')
        throw new ApiError('TIMEOUT', 'TikTok tardó demasiado en responder.');
      throw new ApiError('RESOLVER_DOWN', 'No se pudo conectar con TikTok.');
    }
    return response;
  }

  async function postTokenForm(body: URLSearchParams): Promise<TikTokTokenResponse> {
    const response = await fetchTikTok(`${TIKTOK_API}/v2/oauth/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body,
    });
    const payload = (await response.json().catch(() => null)) as TikTokTokenResponse | null;
    if (!response.ok || !payload || payload.error) {
      throw new ApiError('UNAUTHORIZED', 'TikTok no autorizó la conexión. Vuelve a intentarlo.');
    }
    return payload;
  }

  async function persistTokens(userId: string, payload: TikTokTokenResponse) {
    const accessToken = payload.access_token;
    const refreshToken = payload.refresh_token;
    const openId = payload.open_id;
    const scopes = typeof payload.scope === 'string' ? payload.scope : '';
    if (
      typeof accessToken !== 'string' ||
      typeof refreshToken !== 'string' ||
      typeof openId !== 'string' ||
      !scopes.split(',').map((scope) => scope.trim()).includes(config.tiktokPortabilityScope)
    ) {
      throw new ApiError(
        'UNAUTHORIZED',
        'TikTok no concedió el permiso de portabilidad de publicaciones requerido.',
      );
    }
    const expiresIn = Number(payload.expires_in);
    const refreshExpiresIn = Number(payload.refresh_expires_in);
    const connection: TikTokConnection = {
      userId,
      openId,
      accessTokenEncrypted: encryptTikTokToken(accessToken, config.appSecret),
      refreshTokenEncrypted: encryptTikTokToken(refreshToken, config.appSecret),
      scopes,
      accessExpiresAt: readExpiry(expiresIn, 0),
      refreshExpiresAt: readExpiry(refreshExpiresIn, 0),
    };
    await store.upsertTikTokConnection(connection);
    return connection;
  }

  async function startAuthorization(userId: string, deviceId: string) {
    assertConfigured();
    const state = randomBytes(32).toString('base64url');
    await store.createTikTokOAuthState({
      stateHash: hash(state),
      userId,
      deviceId,
      expiresAt: new Date(Date.now() + OAUTH_STATE_TTL_MS),
    });
    const url = new URL(TIKTOK_AUTH);
    url.searchParams.set('client_key', config.tiktokClientKey);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', config.tiktokPortabilityScope);
    url.searchParams.set('redirect_uri', config.tiktokRedirectUri);
    url.searchParams.set('state', state);
    return url.toString();
  }

  async function completeAuthorization(code: unknown, state: unknown) {
    assertConfigured();
    if (typeof code !== 'string' || code.length > 4096 || typeof state !== 'string' || state.length > 256)
      throw new ApiError('UNAUTHORIZED');
    const oauthState = await store.consumeTikTokOAuthState(hash(state), new Date());
    if (!oauthState) throw new ApiError('UNAUTHORIZED', 'La autorización de TikTok venció. Inténtalo otra vez.');

    const body = new URLSearchParams({
      client_key: config.tiktokClientKey,
      client_secret: config.tiktokClientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: config.tiktokRedirectUri,
    });
    const tokens = await postTokenForm(body);
    await persistTokens(oauthState.userId, tokens);
    return oauthState;
  }

  async function accessToken(userId: string) {
    const pending = refreshes.get(userId);
    if (pending) return pending;

    const operation = (async () => {
      assertConfigured();
      const connection = await store.getTikTokConnection(userId);
      if (!connection) throw new ApiError('UNAUTHORIZED', 'Conecta primero tu cuenta de TikTok.');
      if (connection.accessExpiresAt.getTime() > Date.now() + 60_000)
        return decryptTikTokToken(connection.accessTokenEncrypted, config.appSecret);
      if (connection.refreshExpiresAt.getTime() <= Date.now())
        throw new ApiError('UNAUTHORIZED', 'La conexión de TikTok venció. Vuelve a conectarla.');

      const body = new URLSearchParams({
        client_key: config.tiktokClientKey,
        client_secret: config.tiktokClientSecret,
        grant_type: 'refresh_token',
        refresh_token: decryptTikTokToken(connection.refreshTokenEncrypted, config.appSecret),
      });
      const tokens = await postTokenForm(body);
      await persistTokens(userId, tokens);
      const updated = await store.getTikTokConnection(userId);
      if (!updated) throw new ApiError('RESOLVER_DOWN');
      return decryptTikTokToken(updated.accessTokenEncrypted, config.appSecret);
    })();

    refreshes.set(userId, operation);
    try {
      return await operation;
    } finally {
      refreshes.delete(userId);
    }
  }

  async function authorizedJson(userId: string, path: string, body: unknown) {
    const token = await accessToken(userId);
    const response = await fetchTikTok(`${TIKTOK_API}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
    const payload = (await response.json().catch(() => null)) as
      | { data?: Record<string, unknown>; error?: { code?: string } }
      | null;
    if (!response.ok || !payload || (payload.error?.code && payload.error.code !== 'ok')) {
      throw new ApiError('NOT_AVAILABLE', 'TikTok no pudo completar la solicitud de exportación.');
    }
    return payload.data ?? {};
  }

  async function requestExport(userId: string, deviceId: string) {
    const data = await authorizedJson(userId, '/v2/user/data/add/?fields=request_id', {
      data_format: 'json',
      category_selection_list: ['video'],
    });
    const requestId = String(data.request_id ?? '');
    if (!/^\d{1,32}$/.test(requestId))
      throw new ApiError('INVALID_RESPONSE', 'TikTok devolvió un identificador de exportación inválido.');
    await store.createTikTokDataExport({
      requestId,
      userId,
      deviceId,
      createdAt: new Date(),
    });
    return { requestId };
  }

  async function exportStatus(userId: string, requestId: string) {
    const saved = await store.getTikTokDataExport(requestId, userId);
    if (!saved) throw new ApiError('NOT_AVAILABLE', 'No se encontró esa exportación de TikTok.');
    const data = await authorizedJson(
      userId,
      '/v2/user/data/check/?fields=request_id,status,data_format,category_selection_list',
      { request_id: requestId },
    );
    const status = data.status;
    if (!['pending', 'downloading', 'expired', 'cancelled'].includes(String(status)))
      throw new ApiError('INVALID_RESPONSE', 'TikTok devolvió un estado de exportación desconocido.');
    return { requestId, status };
  }

  async function latestExportStatus(userId: string, deviceId: string) {
    const saved = await store.getLatestTikTokDataExport(userId, deviceId);
    if (!saved) return { requestId: null, status: null };
    return exportStatus(userId, saved.requestId);
  }

  async function exportVideos(userId: string, deviceId: string, requestId: string): Promise<TikTokVideo[]> {
    const saved = await store.getTikTokDataExport(requestId, userId);
    if (!saved || saved.deviceId !== deviceId)
      throw new ApiError('NOT_AVAILABLE', 'No se encontró esa exportación de TikTok.');

    const status = await exportStatus(userId, requestId);
    if (status.status !== 'downloading')
      throw new ApiError('NOT_AVAILABLE', 'TikTok todavía está preparando la exportación.');

    const token = await accessToken(userId);
    const response = await fetchTikTok(`${TIKTOK_API}/v2/user/data/download/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/zip, application/octet-stream',
      },
      body: JSON.stringify({ request_id: requestId }),
    });
    if (!response.ok) throw new ApiError('NOT_AVAILABLE', 'No se pudo obtener la exportación de TikTok.');
    const archive = await readLimitedBody(response, MAX_EXPORT_BYTES);
    const entries = extractTikTokVideosFromArchive(archive);
    return entries.map((entry) => ({
      id: entry.id,
      title: entry.title,
      createdAt: entry.createdAt,
      downloadUrl: entry.url,
      grant: signTikTokDownloadGrant(
        entry.url,
        userId,
        deviceId,
        config.appSecret,
        config.tokenTtlSeconds,
      ),
    }));
  }

  async function connectionInfo(userId: string) {
    const connection = await store.getTikTokConnection(userId);
    if (!connection) return { configured, connected: false };
    return {
      configured,
      connected: true,
      openId: connection.openId,
      scopes: connection.scopes,
      expiresAt: connection.refreshExpiresAt.toISOString(),
    };
  }

  async function disconnect(userId: string) {
    await store.deleteTikTokConnection(userId);
  }

  return {
    configured,
    startAuthorization,
    completeAuthorization,
    connectionInfo,
    requestExport,
    exportStatus,
    latestExportStatus,
    exportVideos,
    disconnect,
  };
}
