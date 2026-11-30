import { nextToStart, normalizeAfterRestart } from '../queuePolicy.js';

const item = (id, status) => ({ id, status, progress: 0.5, speed: 10, eta: 5, resumeData: 'r' });

describe('nextToStart', () => {
  it('respeta el máximo de 2 concurrentes y el orden FIFO', () => {
    const items = [item('a', 'downloading'), item('b', 'queued'), item('c', 'queued'), item('d', 'queued')];
    expect(nextToStart(items, new Set(['a']), 2).map((i) => i.id)).toEqual(['b']);
    expect(nextToStart(items, new Set(), 2).map((i) => i.id)).toEqual(['b', 'c']);
  });
  it('no arranca nada si no hay cupo', () => {
    const items = [item('a', 'downloading'), item('b', 'downloading'), item('c', 'queued')];
    expect(nextToStart(items, new Set(['a', 'b']), 2)).toEqual([]);
  });
  it('ignora pausadas y las que ya corren', () => {
    const items = [item('a', 'paused'), item('b', 'queued')];
    expect(nextToStart(items, new Set(['b']), 2)).toEqual([]);
  });
});

describe('normalizeAfterRestart', () => {
  it('convierte descargas interrumpidas en pausadas conservando el punto de reanudación', () => {
    const [a, b, c] = normalizeAfterRestart([item('a', 'downloading'), item('b', 'queued'), item('c', 'saving')]);
    expect(a.status).toBe('paused');
    expect(a.resumeData).toBe('r');
    expect(b.status).toBe('queued');
    expect(c.status).toBe('paused');
    expect(c.resumeData).toBeNull();
  });
});
