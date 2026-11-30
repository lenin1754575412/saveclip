import { AppError, ErrorCode, toAppError } from '../api/errors.js';

/** Con estos errores no tiene sentido probar otro resolver: el contenido no se puede obtener. */
const FINAL_CODES = new Set([
  ErrorCode.INVALID_URL,
  ErrorCode.PRIVATE_CONTENT,
  ErrorCode.DRM_PROTECTED,
  ErrorCode.RATE_LIMITED,
]);

/**
 * Cadena de estrategias. Cada resolver implementa:
 *   name: string
 *   canHandle(ctx): boolean
 *   resolve(ctx): Promise<{ id, platform, title, thumbnail, duration, formats[] }>
 * `ctx` = { url, platform, sniffed?: [] }. La UI solo conoce la cadena, nunca a un resolver concreto.
 */
export class ResolverChain {
  constructor(resolvers, { limiter } = {}) {
    this.resolvers = resolvers;
    this.limiter = limiter;
  }

  async resolve(ctx) {
    const candidates = this.resolvers.filter((r) => r.canHandle(ctx));
    if (candidates.length === 0) throw new AppError('UNSUPPORTED_PLATFORM');

    this.limiter?.check();

    let lastError = null;
    for (const resolver of candidates) {
      try {
        const result = await resolver.resolve(ctx);
        if (result?.formats?.length > 0) return { ...result, resolver: resolver.name };
        lastError = new AppError('NOT_AVAILABLE');
      } catch (error) {
        lastError = toAppError(error);
        if (FINAL_CODES.has(lastError.code)) throw lastError;
      }
    }
    throw lastError ?? new AppError('NOT_AVAILABLE');
  }
}
