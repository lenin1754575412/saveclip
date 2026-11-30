import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

import { validatePageUrl } from './allowlist.js';
import { loadConfig } from './config.js';
import { ApiError } from './errors.js';
import { availableHeights, buildResolveResponse, selectStreams } from './formats.js';
import { streamMerged } from './stream.js';
import { signToken, verifyToken } from './token.js';
import { createInfoProvider } from './ytdlp.js';

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'",
  'Referrer-Policy': 'no-referrer',
};

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...SECURITY_HEADERS });
  res.end(JSON.stringify(body));
}

const sendError = (res, error) => {
  const e = error instanceof ApiError ? error : new ApiError('RESOLVER_DOWN');
  if (e.code === 'PAYLOAD_TOO_LARGE') {
    // Responder 413 y cortar la conexión: no se sigue leyendo un cuerpo que ya sabemos que es excesivo.
    res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8', Connection: 'close', ...SECURITY_HEADERS });
    res.end(JSON.stringify({ error: { code: e.code, message: e.message } }), () => res.socket?.destroy());
    return;
  }
  sendJson(res, e.status, { error: { code: e.code, message: e.message } });
};

/** Lee el cuerpo con tope de tamaño (4 KB): /resolve solo recibe { url }. */
function readJson(req, limit = 4096) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        req.removeAllListeners('data');
        req.pause();
        reject(new ApiError('PAYLOAD_TOO_LARGE'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new ApiError('INVALID_URL'));
      }
    });
    req.on('error', () => reject(new ApiError('INVALID_URL')));
  });
}

/** Límite por IP: ventana fija de 1 minuto. En memoria (suficiente para una instancia). */
function createRateLimiter(perMinute) {
  const hits = new Map();
  const timer = setInterval(() => {
    const t = Date.now();
    for (const [ip, v] of hits) if (t - v.start > 60_000) hits.delete(ip);
  }, 30_000);
  timer.unref();
  return (ip) => {
    const t = Date.now();
    const entry = hits.get(ip);
    if (!entry || t - entry.start > 60_000) {
      hits.set(ip, { start: t, count: 1 });
      return;
    }
    entry.count += 1;
    if (entry.count > perMinute) throw new ApiError('RATE_LIMITED');
  };
}

export function createApp(config = loadConfig()) {
  const getInfo = createInfoProvider(config);
  const limit = createRateLimiter(config.ratePerMinute);
  let activeStreams = 0;

  const clientIp = (req) => (config.clientIpHeader && req.headers[config.clientIpHeader]?.toString().split(',')[0].trim()) || req.socket.remoteAddress || 'unknown';

  async function handleResolve(req, res) {
    limit(clientIp(req));
    if (!String(req.headers['content-type'] ?? '').includes('application/json')) throw new ApiError('INVALID_URL');
    const { url } = await readJson(req);
    const { url: pageUrl } = validatePageUrl(url);
    const info = await getInfo(pageUrl);
    sendJson(res, 200, buildResolveResponse(info, { pageUrl, config }));
  }

  async function handleDownload(req, res, query) {
    limit(clientIp(req));
    const payload = verifyToken(query.get('t'), config.appSecret);
    const { url: pageUrl } = validatePageUrl(payload.u); // el token está firmado, pero se revalida igual
    if (activeStreams >= config.maxConcurrentStreams) throw new ApiError('RATE_LIMITED', 'Hay demasiadas descargas en curso. Inténtalo en un momento.');

    const info = await getInfo(pageUrl);
    if (!availableHeights(info).includes(payload.h)) throw new ApiError('NOT_AVAILABLE');
    const selection = selectStreams(info, payload.h);
    if (!selection) throw new ApiError('NOT_AVAILABLE');

    const size = [selection.video, selection.audio].filter(Boolean).reduce((s, f) => s + (f.filesize ?? f.filesize_approx ?? 0), 0) || null;
    activeStreams += 1;
    streamMerged(res, selection, { config, sizeEstimate: size, onFinish: () => (activeStreams -= 1) });
  }

  const server = createServer(async (req, res) => {
    const started = Date.now();
    const url = new URL(req.url ?? '/', 'http://local');
    // Log mínimo: método, ruta (sin query: contiene el token) y estado. Nunca enlaces ni IPs.
    res.on('finish', () => console.log(`${req.method} ${url.pathname} ${res.statusCode} ${Date.now() - started}ms`));

    try {
      if (req.method === 'GET' && url.pathname === '/health') return sendJson(res, 200, { ok: true, uptime: Math.round(process.uptime()) });
      if (req.method === 'POST' && url.pathname === '/resolve') return await handleResolve(req, res);
      if (req.method === 'GET' && url.pathname === '/download') return await handleDownload(req, res, url.searchParams);
      throw new ApiError('NOT_AVAILABLE', 'Ruta no encontrada.');
    } catch (error) {
      if (!res.headersSent) sendError(res, error);
      else res.destroy();
    }
  });

  server.headersTimeout = 15_000;
  server.requestTimeout = 0; // /download puede tardar: lo acota streamTimeoutMs
  server.keepAliveTimeout = 5_000;
  return server;
}

// Arranque directo: `node src/server.js`
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = loadConfig();
  const server = createApp(config);
  server.listen(config.port, config.host, () => console.log(`SaveClip backend escuchando en :${config.port}`));
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

export { signToken };
