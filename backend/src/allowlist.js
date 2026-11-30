import { ApiError } from './errors.js';

/** Dominios soportados. Es la defensa principal contra SSRF: solo se aceptan estos. */
export const PLATFORM_DOMAINS = {
  youtube: ['youtube.com', 'youtu.be'],
  facebook: ['facebook.com', 'fb.watch'],
  tiktok: ['tiktok.com'],
  instagram: ['instagram.com'],
};

const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const matches = (host, domains) => domains.some((d) => host === d || host.endsWith(`.${d}`));

export function platformOf(host) {
  return Object.entries(PLATFORM_DOMAINS).find(([, domains]) => matches(host, domains))?.[0] ?? null;
}

/**
 * Valida y normaliza el enlace de página: https, sin credenciales ni puertos raros, sin IPs,
 * solo dominios de la allowlist. Devuelve { url, platform }. Lanza ApiError.
 */
export function validatePageUrl(input) {
  if (typeof input !== 'string' || input.length === 0 || input.length > 2048 || /[\u0000-\u001f\u007f\s]/.test(input.trim())) {
    throw new ApiError('INVALID_URL');
  }
  let url;
  try {
    url = new URL(input.trim());
  } catch {
    throw new ApiError('INVALID_URL');
  }
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) {
    throw new ApiError('INVALID_URL');
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (IPV4.test(host) || host.includes(':') || !host.includes('.')) throw new ApiError('INVALID_URL');
  const platform = platformOf(host);
  if (!platform) throw new ApiError('UNSUPPORTED_PLATFORM');
  url.hash = '';
  return { url: url.toString(), platform };
}

/** URL de un stream que ffmpeg va a leer: https y host público (no IP ni interno). */
export function isSafeMediaUrl(input) {
  try {
    const url = new URL(input);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' && !url.username && !url.password && !IPV4.test(host) && !host.includes(':') && host.includes('.') && !host.endsWith('.local') && !host.endsWith('.internal');
  } catch {
    return false;
  }
}

export const hostOf = (input) => {
  try {
    return new URL(input).hostname.toLowerCase();
  } catch {
    return '';
  }
};
export const hostMatches = matches;
