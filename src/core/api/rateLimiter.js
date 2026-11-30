import { AppError } from './errors.js';

/**
 * Rate limit local: evita martillar al backend desde el propio cliente.
 * Ventana de 1 minuto + intervalo mínimo entre solicitudes.
 */
export function createRateLimiter({ maxPerMinute = 8, minIntervalMs = 1500, now = Date.now } = {}) {
  let stamps = [];

  return {
    /** Lanza RATE_LIMITED (con retryAfterMs) si no se puede hacer otra solicitud ahora. */
    check() {
      const t = now();
      stamps = stamps.filter((s) => t - s < 60_000);
      const last = stamps[stamps.length - 1];
      if (last !== undefined && t - last < minIntervalMs) {
        throw new AppError('RATE_LIMITED', undefined, { retryAfterMs: minIntervalMs - (t - last) });
      }
      if (stamps.length >= maxPerMinute) {
        throw new AppError('RATE_LIMITED', undefined, { retryAfterMs: 60_000 - (t - stamps[0]) });
      }
      stamps.push(t);
    },
    reset() {
      stamps = [];
    },
  };
}
