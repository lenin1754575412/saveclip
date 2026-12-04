const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

type RetryMetadata = { retryable?: unknown; retryAfterMs?: number };
const retryMetadata = (error: unknown): RetryMetadata =>
  error && typeof error === 'object' ? error : {};

/**
 * Reintenta `fn` con backoff exponencial y jitter (no martilla al proveedor).
 * Solo reintenta si `shouldRetry(error)` es verdadero (por defecto: errores marcados retryable).
 */
export async function withRetry(
  fn,
  {
    retries = 2,
    baseMs = 1000,
    factor = 2,
    jitter = 0.3,
    shouldRetry = (error) => Boolean(retryMetadata(error).retryable),
    sleep = defaultSleep,
    random = Math.random,
  } = {},
) {
  let attempt = 0;
  for (;;) {
    try {
      return await fn(attempt);
    } catch (error) {
      if (attempt >= retries || !shouldRetry(error)) throw error;
      const base = baseMs * factor ** attempt;
      const delay = Math.round(base * (1 - jitter + random() * jitter * 2));
      await sleep(retryMetadata(error).retryAfterMs ?? delay);
      attempt += 1;
    }
  }
}
