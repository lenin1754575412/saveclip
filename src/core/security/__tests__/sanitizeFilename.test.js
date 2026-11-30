import { buildFileName, extensionFromMime, sanitizeFilename } from '../sanitizeFilename.js';

describe('sanitizeFilename', () => {
  it('elimina rutas y path traversal', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('etc passwd');
    expect(sanitizeFilename('..\\..\\windows\\system32')).not.toContain('..');
    expect(sanitizeFilename('a/b\\c')).toBe('a b c');
  });
  it('quita caracteres reservados y de control', () => {
    expect(sanitizeFilename('vi:de*o?"<>|\u0000\n')).toBe('vi de o');
  });
  it('usa el valor por defecto si queda vacío o es reservado', () => {
    expect(sanitizeFilename('....')).toBe('video');
    expect(sanitizeFilename('   ')).toBe('video');
    expect(sanitizeFilename('CON')).toBe('video');
    expect(sanitizeFilename(null, { fallback: 'x' })).toBe('x');
  });
  it('limita la longitud', () => {
    expect(sanitizeFilename('a'.repeat(300)).length).toBeLessThanOrEqual(80);
  });
  it('construye nombres con id y extensión según mime', () => {
    expect(extensionFromMime('video/webm; codecs=vp9')).toBe('webm');
    expect(extensionFromMime('algo/raro')).toBe('mp4');
    const name = buildFileName('abc/../1', 'Mi video: genial', 'video/mp4');
    expect(name.endsWith('.mp4')).toBe(true);
    expect(name.includes('/')).toBe(false);
    expect(name.includes('..')).toBe(false);
  });
});
