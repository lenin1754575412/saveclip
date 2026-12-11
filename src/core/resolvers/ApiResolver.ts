import { env } from '../config/env';
import { AppError } from '../api/errors';
import { createHttpClient } from '../api/httpClient';
import { parseResolveResult } from '../security/schemas';
import { parseUrl, validateDownloadUrl } from '../security/validateUrl';
import { getDeviceAuthorization } from '../api/deviceIdentity';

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
  getAuthorization?: () => Promise<Record<string, string>>;
};

export function createApiResolver({
  baseURL = env.resolverUrl,
  client,
  getAuthorization,
}: ApiResolverOptions = {}) {
  const http = client ?? createHttpClient(baseURL);
  const resolverHost = hostOf(baseURL);
  const authorize = getAuthorization ?? (() => getDeviceAuthorization(baseURL));

  return {
    name: 'api',
    canHandle: (ctx) => Boolean(baseURL) && Boolean(ctx?.url),

    async resolve(ctx) {
      // yt-dlp can take up to the backend's 30-second resolve limit; retries are manual in the sheet.
      const headers = await authorize();
      const { data } = await http.post('/resolve', { url: ctx.url }, { headers });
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
      if (formats.length === 0 && (result.lockedFormats?.length ?? 0) === 0)
        throw new AppError('INVALID_RESPONSE');
      return { ...result, formats };
    },
  };
}
