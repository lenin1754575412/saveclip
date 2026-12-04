import { AppError } from '../api/errors';
import { PLATFORMS } from '../config/platforms';

const URL_RE = /^(https?):\/\/([^\s/?#@:]+)(?::(\d{1,5}))?([/?][^\s#]*)?(?:#.*)?$/i;
const IPV4_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const MAX_LENGTH = 2048;

/**
 * Parser propio y estricto (no depende de `URL`, cuyo soporte varía en React Native).
 * Rechaza: credenciales en la URL (user@host), IPs literales, localhost y hosts sin punto.
 * `allowHosts` permite excepciones explícitas (p. ej. tu backend de desarrollo en la red local).
 */
type ParseUrlOptions = { allowHttp?: boolean; allowHosts?: string[] };

export function parseUrl(input: unknown, { allowHttp = false, allowHosts = [] }: ParseUrlOptions = {}) {
  if (typeof input !== 'string') return null;
  const value = input.trim();
  if (!value || value.length > MAX_LENGTH || /[\u0000-\u001f\u007f]/.test(value)) return null;

  const match = URL_RE.exec(value);
  if (!match) return null;

  const scheme = match[1] ?? '';
  const rawHost = match[2] ?? '';
  const port = match[3];
  const rest = match[4] ?? '';
  const host = rawHost.toLowerCase().replace(/\.$/, '');
  const explicitlyAllowed = allowHosts.includes(host);

  if (scheme.toLowerCase() === 'http' && !(allowHttp && explicitlyAllowed)) return null;
  if (!explicitlyAllowed) {
    if (IPV4_RE.test(host) || host === 'localhost' || !host.includes('.')) return null;
    if (host.endsWith('.local') || host.endsWith('.internal')) return null;
  }
  if (port !== undefined && Number(port) > 65535) return null;

  return { href: value, scheme: scheme.toLowerCase(), host, port: port ?? null, path: rest };
}

export const parseHttpsUrl = (input) => parseUrl(input);

/** ¿El host coincide con alguno de los dominios (o es un subdominio)? */
export function hostMatches(host: string, domains: readonly string[]) {
  return domains.some((d) => host === d || host.endsWith(`.${d}`));
}

/** Devuelve el id de la plataforma de una URL, o null si no está en la allowlist. */
export function detectPlatform(input: unknown) {
  const parsed = parseUrl(input);
  if (!parsed) return null;
  const found = Object.values(PLATFORMS).find((p) => hostMatches(parsed.host, p.domains));
  return found ? found.id : null;
}

/** Valida un enlace pegado por el usuario. Lanza AppError tipificado. */
export function validatePageUrl(input: unknown) {
  const parsed = parseUrl(input);
  if (!parsed) throw new AppError('INVALID_URL');
  const platform = detectPlatform(parsed.href);
  if (!platform) throw new AppError('UNSUPPORTED_PLATFORM');
  return { url: parsed.href, platform };
}

/**
 * Valida la URL de un archivo a descargar (viene de un resolver, o sea, es NO confiable).
 * Debe ser https y no apuntar a IPs/hosts internos. Los CDN reales son muchos, así que no se
 * usa allowlist de hosts aquí: la defensa es https + mime permitido + límites de tamaño.
 */
export function validateDownloadUrl(input: unknown, { allowHttpHosts = [] }: { allowHttpHosts?: string[] } = {}) {
  const parsed = parseUrl(input, { allowHttp: true, allowHosts: allowHttpHosts });
  if (!parsed) throw new AppError('INVALID_URL');
  return parsed;
}
