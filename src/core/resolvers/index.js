import { env } from '../config/env';
import { LIMITS } from '../config/limits';
import { createRateLimiter } from '../api/rateLimiter.js';
import { createApiResolver } from './ApiResolver';
import { createMockResolver } from './MockResolver';
import { ResolverChain } from './ResolverChain.js';
import { snifferResolver } from './SnifferResolver';

export { ResolverChain } from './ResolverChain.js';
export * from './qualityUtils.js';

const limiter = createRateLimiter({
  maxPerMinute: LIMITS.resolveMaxPerMinute,
  minIntervalMs: LIMITS.resolveMinIntervalMs,
});

/**
 * Orden elegido a propósito: primero el backend (única vía fiable para YouTube y para tener TODAS
 * las calidades hasta 4K), y como respaldo el sniffer del WebView (gratis, calidad única).
 * Con EXPO_PUBLIC_PROVIDER=mock solo se usa el simulado.
 */
export function createResolverChain(provider = env.provider) {
  if (provider === 'mock') return new ResolverChain([createMockResolver()], { limiter });
  return new ResolverChain([createApiResolver(), snifferResolver], { limiter });
}

export const resolverChain = createResolverChain();

/** Cadena de pruebas (sin errores aleatorios ni límite) para el botón de simulación en desarrollo. */
export const devMockChain = new ResolverChain([createMockResolver({ failureRate: 0, latencyMs: 600 })]);
