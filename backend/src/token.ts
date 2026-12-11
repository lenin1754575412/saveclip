import { createHmac, timingSafeEqual } from 'node:crypto';

import { ApiError } from './errors.ts';

type TokenPayload = {
  u: string;
  uid: string;
  did: string;
  p: string;
  h?: number;
  mediaType?: 'video' | 'audio';
  ext?: 'mp3' | 'm4a';
  bitrate?: number;
  exp: number;
};

const b64 = (buf) => Buffer.from(buf).toString('base64url');

/** Token firmado (HMAC-SHA256) y de corta vida: la app lo recibe en /resolve y lo usa en /download. */
export function signToken(payload: Omit<TokenPayload, 'exp'>, secret: string, ttlSeconds: number, now = Date.now()) {
  const body = b64(JSON.stringify({ ...payload, exp: Math.floor(now / 1000) + ttlSeconds }));
  return `${body}.${b64(createHmac('sha256', secret).update(body).digest())}`;
}

export function verifyToken(token: string | null, secret: string, now = Date.now()): TokenPayload {
  const [body, sig] = String(token ?? '').split('.');
  if (!body || !sig) throw new ApiError('INVALID_TOKEN');
  const expected = createHmac('sha256', secret).update(body).digest();
  let given;
  try {
    given = Buffer.from(sig, 'base64url');
  } catch {
    throw new ApiError('INVALID_TOKEN');
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw new ApiError('INVALID_TOKEN');
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    throw new ApiError('INVALID_TOKEN');
  }
  if (
    typeof payload?.u !== 'string' ||
    typeof payload?.uid !== 'string' ||
    typeof payload?.did !== 'string' ||
    typeof payload?.p !== 'string' ||
    !payload.exp ||
    payload.exp < Math.floor(now / 1000)
  ) {
    throw new ApiError('INVALID_TOKEN');
  }
  return payload as TokenPayload;
}
