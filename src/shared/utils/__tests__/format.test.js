import { formatBytes, formatDuration, formatEta, formatSpeed } from '../format.js';

describe('format', () => {
  it('formatea tamaños', () => {
    expect(formatBytes(0)).toBe('—');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(18.4 * 1024 * 1024)).toBe('18.4 MB');
    expect(formatBytes(1.5 * 1024 * 1024 * 1024)).toBe('1.5 GB');
  });
  it('formatea velocidad, tiempo y duración', () => {
    expect(formatSpeed(4.2 * 1024 * 1024)).toBe('4.2 MB/s');
    expect(formatEta(12)).toBe('~12s restantes');
    expect(formatEta(150)).toBe('~2m 30s restantes');
    expect(formatDuration(45)).toBe('00:45');
    expect(formatDuration(3725)).toBe('1:02:05');
  });
});
