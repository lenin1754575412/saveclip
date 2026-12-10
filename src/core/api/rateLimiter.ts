import { AppError } from './errors';

/**
 * Rate limit local: evita martillar al backend desde el propio cliente.
 * Ventana de 1 minuto + intervalo mínimo entre solicitudes.
 */
type RateLimiterOptions = {
  maxPerMinute?: number;
  minIntervalMs?: number;
  now?: () => number;
};

export function createRateLimiter({ maxPerMinute = 8, minIntervalMs = 1500, now = Date.now }: RateLimiterOptions = {}) {
  let stamps: number[] = [];

  return {
    /** Lanza RATE_LIMITED (con retryAfterMs) si no se puede hacer otra solicitud ahora. */
    check() {
      const t = now();
      stamps = stamps.filter((s) => t - s < 60_000);
      const last = stamps[stamps.length - 1];
      if (last !== undefined && t - last < minIntervalMs) {
        throw new AppError('RATE_LIMITED', undefined, { retryAfterMs: minIntervalMs - (t - last) });
      }
      const oldest = stamps[0];
      if (stamps.length >= maxPerMinute && oldest !== undefined) {
        throw new AppError('RATE_LIMITED', undefined, { retryAfterMs: 60_000 - (t - oldest) });
      }
      stamps.push(t);
    },
    reset() {
      stamps = [];
    },
  };
}
