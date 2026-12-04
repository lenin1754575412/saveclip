import { env } from '../config/env';
import { LIMITS } from '../config/limits';
import { AppError } from '../api/errors';
import { createHttpClient } from '../api/httpClient';
import { withRetry } from '../api/retry';
import { parseResolveResult } from '../security/schemas';
import { parseUrl, validateDownloadUrl } from '../security/validateUrl';

/** Hosts a los que se permite http:// (solo desarrollo, para tu backend en la red local). */
export function devHttpHosts() {
  if (!__DEV__) return [];
  const parsed = parseUrl(env.resolverUrl, { allowHttp: true, allowHosts: [hostOf(env.resolverUrl)] });
  return parsed ? [parsed.host] : [];
}

const hostOf = (url) => /^https?:\/\/([^/:?#]+)/i.exec(url)?.[1]?.toLowerCase() ?? '';

/**
 * Resolver que consulta TU backend (yt-dlp + ffmpeg). Es el camino fiable para YouTube y para
 * calidades altas (1080p/4K), donde audio y video vienen separados y hay que unirlos.
 * Contrato: docs/BACKEND.md.
 */
type ApiResolverOptions = {
  baseURL?: string;
  client?: ReturnType<typeof createHttpClient>;
};

export function createApiResolver({ baseURL = env.resolverUrl, client }: ApiResolverOptions = {}) {
  const http = client ?? createHttpClient(baseURL);
  const resolverHost = hostOf(baseURL);

  return {
    name: 'api',
    canHandle: (ctx) => Boolean(baseURL) && Boolean(ctx?.url),

    async resolve(ctx) {
      const { data } = await withRetry(() => http.post('/resolve', { url: ctx.url }), {
        retries: 2,
        baseMs: LIMITS.retryBaseMs,
      });
      const result = parseResolveResult(data);

      // Cada formato debe ser https (o http solo en dev) y los "proxy" deben apuntar a TU backend.
      const allowHttpHosts = devHttpHosts();
      const formats = result.formats.filter((format) => {
        try {
          const parsed = validateDownloadUrl(format.url, { allowHttpHosts });
          return format.mode !== 'proxy' || parsed.host === resolverHost;
        } catch {
          return false;
        }
      });
      if (formats.length === 0) throw new AppError('INVALID_RESPONSE');
      return { ...result, formats };
    },
  };
}
