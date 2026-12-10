import { AppError } from '../api/errors';
import type { ResolverFormat } from './ResolverChain';
import { extensionFromMime } from '../security/sanitizeFilename';
import { validateDownloadUrl } from '../security/validateUrl';
import { heightFromDimensions, qualityLabel } from './qualityUtils';

const STREAM_RE = /\.(m3u8|mpd)(\?|#|$)/i;

/**
 * Fragmentos sueltos, no el video completo: en YouTube son pistas DASH de solo video (sin audio) y
 * suelen ser anuncios o videos precargados; en Facebook/Instagram, rangos de bytes de un segmento.
 */
const PARTIAL_RE = /googlevideo\.com|videoplayback|[?&](bytestart|byteend|range|mime_type)=/i;

/**
 * Resolver "gratis, sin servidor": usa los archivos de video que el script inyectado detectó
 * en la página (candidatos). Solo sirve cuando la página expone un .mp4/.webm directo
 * (típico en Facebook e Instagram, a veces en TikTok). NUNCA se usa en YouTube: allí solo
 * detecta pistas de video sin audio, a menudo de otro video, y descargaría algo distinto a lo que ves.
 * Ignora transmisiones segmentadas (HLS/DASH), que suelen estar cifradas o fragmentadas.
 */
export const snifferResolver = {
  name: 'sniffer',
  canHandle: (ctx) =>
    ctx?.platform !== 'youtube' && Array.isArray(ctx?.sniffed) && ctx.sniffed.length > 0,

  async resolve(ctx) {
    const usable = ctx.sniffed.filter(
      (c) => !c.unsupported && !STREAM_RE.test(c.url) && !PARTIAL_RE.test(c.url),
    );
    if (usable.length === 0) throw new AppError('UNSUPPORTED_STREAM');

    const formats: ResolverFormat[] = [];
    for (const [index, candidate] of usable.entries()) {
      try {
        validateDownloadUrl(candidate.url);
      } catch {
        continue;
      }
      const height = heightFromDimensions(candidate.width, candidate.height);
      const mime = candidate.mime?.startsWith('video/') ? candidate.mime : 'video/mp4';
      formats.push({
        id: `sniffed-${index}`,
        mediaType: 'video',
        height,
        quality: qualityLabel(height),
        sizeBytes: null,
        mime,
        ext: extensionFromMime(mime),
        hasAudio: false, // no se puede saber desde la página: la hoja avisa "podría guardarse sin audio"
        url: candidate.url,
        mode: 'direct',
      });
    }
    if (formats.length === 0) throw new AppError('INVALID_RESPONSE');

    const first = usable[0];
    return {
      id: `sniffed-${Date.now().toString(36)}`,
      platform: ctx.platform,
      title: first.title || 'Video',
      thumbnail: first.poster ?? null,
      duration: first.duration ?? null,
      formats,
    };
  },
};
