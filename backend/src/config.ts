import { randomBytes } from 'node:crypto';

import type { BackendConfig } from './types.ts';

const int = (v, d) => (Number.isFinite(Number(v)) && v !== undefined && v !== '' ? Number(v) : d);
const tiktokScope = (value: string | undefined) =>
  value === 'portability.postsandprofile.single'
    ? 'portability.postsandprofile.single'
    : 'portability.postsandprofile.ongoing';

/** Toda la configuración viene del entorno (nunca del código). Ver .env.example. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): BackendConfig {
  const appSecret = env.APP_SECRET || '';
  if (!appSecret && env.NODE_ENV === 'production') {
    throw new Error('APP_SECRET es obligatorio en producción (mínimo 32 caracteres aleatorios).');
  }
  if (!env.DATABASE_URL && env.NODE_ENV === 'production') {
    throw new Error('DATABASE_URL es obligatorio en producción.');
  }
  return {
    port: int(env.PORT, 8787),
    host: env.HOST || '0.0.0.0',
    // URL pública del backend: se usa para construir los enlaces /download que recibe la app.
    publicUrl: (env.PUBLIC_URL || `http://localhost:${int(env.PORT, 8787)}`).replace(/\/+$/, ''),
    appSecret: appSecret || randomBytes(32).toString('hex'), // en desarrollo: secreto efímero
    ytdlpBin: env.YTDLP_BIN || 'yt-dlp',
    ffmpegBin: env.FFMPEG_BIN || 'ffmpeg',
    resolveTimeoutMs: int(env.RESOLVE_TIMEOUT_MS, 30_000),
    streamTimeoutMs: int(env.STREAM_TIMEOUT_MS, 30 * 60_000),
    maxFileBytes: int(env.MAX_FILE_BYTES, 2 * 1024 ** 3),
    maxConcurrentStreams: int(env.MAX_CONCURRENT_STREAMS, 2),
    maxConcurrentResolves: int(env.MAX_CONCURRENT_RESOLVES, 3),
    ratePerMinute: int(env.RATE_PER_MINUTE, 20),
    freeMaxVideoHeight: int(env.FREE_MAX_VIDEO_HEIGHT, 480),
    freeMaxAudioBitrate: int(env.FREE_MAX_AUDIO_BITRATE, 192),
    extractorVersion: (env.YTDLP_VERSION || 'unknown').slice(0, 64),
    // Cabecera con la IP real si estás detrás de Cloudflare ('cf-connecting-ip'). Vacío = IP del socket.
    clientIpHeader: (env.CLIENT_IP_HEADER || '').toLowerCase(),
    tokenTtlSeconds: int(env.TOKEN_TTL_SECONDS, 900),
    infoCacheSeconds: int(env.INFO_CACHE_SECONDS, 300),
    // Hosts de CDN cuyos enlaces directos suelen funcionar desde el teléfono (sin ligarse a la IP del servidor).
    directHosts: (env.DIRECT_HOSTS ?? 'fbcdn.net,cdninstagram.com').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
    tiktokClientKey: env.TIKTOK_CLIENT_KEY || '',
    tiktokClientSecret: env.TIKTOK_CLIENT_SECRET || '',
    tiktokRedirectUri: env.TIKTOK_REDIRECT_URI || '',
    tiktokPortabilityScope: tiktokScope(env.TIKTOK_PORTABILITY_SCOPE),
  };
}
