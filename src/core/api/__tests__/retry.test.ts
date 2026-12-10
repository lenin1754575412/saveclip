import { AppError, toAppError } from '../errors';
import { createRateLimiter } from '../rateLimiter';
import { withRetry } from '../retry';

describe('withRetry', () => {
  it('reintenta errores transitorios con backoff exponencial', async () => {
    const waits: number[] = [];
    let calls = 0;
    const result = await withRetry(
      async () => {
        calls += 1;
        if (calls < 3) throw new AppError('NO_NETWORK');
        return 'ok';
      },
      {
        retries: 3,
        baseMs: 100,
        jitter: 0,
        sleep: async (ms) => {
          waits.push(ms);
        },
      },
    );
    expect(result).toBe('ok');
    expect(calls).toBe(3);
    expect(waits).toEqual([100, 200]);
  });

  it('no reintenta errores definitivos', async () => {
    let calls = 0;
    await expect(
      withRetry(async () => { calls += 1; throw new AppError('PRIVATE_CONTENT'); }, { sleep: async () => {} }),
    ).rejects.toMatchObject({ code: 'PRIVATE_CONTENT' });
    expect(calls).toBe(1);
  });

  it('se rinde al agotar los reintentos', async () => {
    let calls = 0;
    await expect(
      withRetry(async () => { calls += 1; throw new AppError('TIMEOUT'); }, { retries: 2, sleep: async () => {} }),
    ).rejects.toMatchObject({ code: 'TIMEOUT' });
    expect(calls).toBe(3);
  });
});

describe('toAppError', () => {
  it('clasifica errores comunes', () => {
    expect(toAppError(new Error('Network request failed')).code).toBe('NO_NETWORK');
    expect(toAppError(new Error('ENOSPC: no space left on device')).code).toBe('NO_SPACE');
    expect(toAppError(new Error('boom')).code).toBe('UNKNOWN');
  });
});

describe('createRateLimiter', () => {
  it('limita por intervalo y por minuto', () => {
    let t = 0;
    const limiter = createRateLimiter({ maxPerMinute: 2, minIntervalMs: 1000, now: () => t });
    limiter.check();
    t = 500;
    expect(() => limiter.check()).toThrow();
    t = 1500;
    limiter.check();
    t = 3000;
    expect(() => limiter.check()).toThrow();
    t = 62_000;
    limiter.check();
  });
});
