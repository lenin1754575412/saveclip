import { AppError } from '../../api/errors';
import { createRateLimiter } from '../../api/rateLimiter';
import { ResolverChain } from '../ResolverChain';

const OK = { id: '1', formats: [{ id: 'a', height: 720 }] };
const make = (name, impl, canHandle = true) => ({
  name,
  canHandle: () => canHandle,
  resolve: impl,
});

describe('ResolverChain', () => {
  it('devuelve el primer resolver que funciona y registra cuál fue', async () => {
    const chain = new ResolverChain([make('api', async () => OK), make('sniffer', async () => ({ ...OK, id: '2' }))]);
    const res = await chain.resolve({ url: 'x' });
    expect(res.id).toBe('1');
    expect(res.resolver).toBe('api');
  });

  it('cae al siguiente resolver si el primero falla por algo transitorio', async () => {
    const chain = new ResolverChain([
      make('api', async () => { throw new AppError('RESOLVER_DOWN'); }),
      make('sniffer', async () => OK),
    ]);
    expect((await chain.resolve({})).resolver).toBe('sniffer');
  });

  it('no sigue probando si el contenido es privado o tiene DRM', async () => {
    let called = false;
    const chain = new ResolverChain([
      make('api', async () => { throw new AppError('PRIVATE_CONTENT'); }),
      make('sniffer', async () => { called = true; return OK; }),
    ]);
    await expect(chain.resolve({})).rejects.toMatchObject({ code: 'PRIVATE_CONTENT' });
    expect(called).toBe(false);
  });

  it('trata un resultado sin formatos como no disponible', async () => {
    const chain = new ResolverChain([make('api', async () => ({ id: '1', formats: [] }))]);
    await expect(chain.resolve({})).rejects.toMatchObject({ code: 'NOT_AVAILABLE' });
  });

  it('acepta opciones bloqueadas aunque no haya formatos descargables', async () => {
    const lockedFormats = [
      { id: 'h720', mediaType: 'video' as const, height: 720, quality: '720p' },
    ];
    const chain = new ResolverChain([
      make('api', async () => ({ id: '1', formats: [], lockedFormats })),
    ]);

    await expect(chain.resolve({})).resolves.toMatchObject({ lockedFormats });
  });

  it('lanza UNSUPPORTED_PLATFORM si ningún resolver puede manejar el contexto', async () => {
    const chain = new ResolverChain([make('api', async () => OK, false)]);
    await expect(chain.resolve({})).rejects.toMatchObject({ code: 'UNSUPPORTED_PLATFORM' });
  });

  it('aplica el rate limit local antes de llamar a nadie', async () => {
    let calls = 0;
    const limiter = createRateLimiter({ maxPerMinute: 10, minIntervalMs: 1000, now: () => 1000 });
    const chain = new ResolverChain([make('api', async () => { calls += 1; return OK; })], { limiter });
    await chain.resolve({});
    await expect(chain.resolve({})).rejects.toMatchObject({ code: 'RATE_LIMITED' });
    expect(calls).toBe(1);
  });
});
