import { hostMatches, parseUrl } from './validateUrl.js';

/**
 * Decide si el WebView puede cargar una URL.
 *  - Solo https (bloquea intent://, file://, javascript:, data:, http:, etc.).
 *  - Navegación principal: solo dominios de la plataforma (+ dominios de consentimiento).
 *  - Subrecursos/iframes: cualquier https (los sitios cargan CDNs y analítica propias).
 *    about:blank se permite porque algunos sitios lo usan internamente.
 */
export function isNavigationAllowed(url, platform, { isTopFrame = true } = {}) {
  if (url === 'about:blank') return true;
  const parsed = parseUrl(url);
  if (!parsed) return false;
  if (!isTopFrame) return true;
  return hostMatches(parsed.host, [...platform.domains, ...(platform.navDomains ?? [])]);
}
