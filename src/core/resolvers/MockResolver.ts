import { AppError } from '../api/errors';
import type { AppErrorCode } from '../api/errors';
import { qualityLabel } from './qualityUtils';

/**
 * Archivo de prueba REAL y pequeño (15 s, con audio): así el motor de descargas (progreso, cola,
 * guardado en galería) se prueba de punta a punta sin backend. NO es el video que ves en el
 * navegador: el modo simulado siempre descarga este mismo archivo. Si deja de existir, cambia esta URL.
 */
export const SAMPLE_VIDEO_URL =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';

const HEIGHTS = [2160, 1080, 720, 480, 360];
const MB = 1024 * 1024;
const SIZE_MB = { 2160: 160, 1080: 52, 720: 26, 480: 14, 360: 8 };
const FAILURES: AppErrorCode[] = ['NOT_AVAILABLE', 'PRIVATE_CONTENT', 'RESOLVER_DOWN'];

const TITLES = {
  youtube: 'Supercar Drift Neon Rain',
  tiktok: 'Increíble Timelapse Atardecer 4K',
  instagram: 'Receta Ramen Callejero',
  facebook: 'Concierto en vivo - mejores momentos',
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Resolver simulado: latencia, formatos 360p a 4K y errores aleatorios configurables. */
export function createMockResolver({
  latencyMs = 900,
  failureRate = 0.1,
  random = Math.random,
} = {}) {
  return {
    name: 'mock',
    canHandle: () => true,
    async resolve(ctx) {
      await wait(latencyMs);
      if (random() < failureRate) {
        throw new AppError(FAILURES[Math.floor(random() * FAILURES.length)] ?? 'UNKNOWN');
      }
      const platform = ctx.platform ?? 'tiktok';
      return {
        id: `mock-${platform}-${Date.now().toString(36)}`,
        platform,
        title: TITLES[platform] ?? 'Video de demostración',
        thumbnail: null,
        duration: 45 + Math.floor(random() * 120),
        formats: HEIGHTS.map((height) => ({
          id: `mock-${height}`,
          mediaType: 'video' as const,
          height,
          quality: qualityLabel(height),
          sizeBytes: SIZE_MB[height] * MB,
          mime: 'video/mp4',
          ext: 'mp4',
          hasAudio: true,
          url: SAMPLE_VIDEO_URL,
          mode: 'direct' as const,
        })),
      };
    },
  };
}
