import { AppError } from '../api/errors';
import { TIKTOK_SHARE_HOSTS } from '../config/platforms';
import { parseUrl } from './validateUrl';

export const TIKTOK_LINK_INVALID_MESSAGE =
  'Pega o comparte un enlace https válido de TikTok (tiktok.com, vm.tiktok.com o vt.tiktok.com).';

const URL_IN_TEXT_RE = /https?:\/\/[^\s<>"']+/i;
const TRAILING_PUNCTUATION_RE = /[.,!?;:)\]}]+$/;
const TIKTOK_SHARE_HOST_SET: ReadonlySet<string> = new Set(TIKTOK_SHARE_HOSTS);

/** Extrae el primer enlace web de un texto compartido y quita puntuación final del mensaje. */
export function extractFirstUrlFromText(text: unknown) {
  if (typeof text !== 'string') return null;
  const match = URL_IN_TEXT_RE.exec(text);
  if (!match) return null;

  const url = match[0].replace(TRAILING_PUNCTUATION_RE, '');
  return url || null;
}

/** Devuelve un enlace TikTok aceptado o null si el texto no supera la allowlist. */
export function getTikTokIncomingUrl(text: unknown) {
  const url = extractFirstUrlFromText(text);
  const parsed = parseUrl(url);
  if (
    !parsed ||
    parsed.scheme !== 'https' ||
    parsed.port !== null ||
    !TIKTOK_SHARE_HOST_SET.has(parsed.host)
  ) {
    return null;
  }
  return parsed.href;
}

/** Acepta únicamente enlaces HTTPS de los hosts públicos de TikTok usados para compartir. */
export function validateTikTokIncomingUrl(text: unknown) {
  const url = getTikTokIncomingUrl(text);
  if (!url) throw new AppError('INVALID_URL', TIKTOK_LINK_INVALID_MESSAGE);
  return url;
}
