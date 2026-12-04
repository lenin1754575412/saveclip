import { heightFromDimensions, pickFormat, qualityLabel, snapHeight, sortFormats } from '../qualityUtils';

const f = (height) => ({ id: `f${height}`, height });
const FORMATS = [f(360), f(1080), f(480), f(2160), f(720)];

describe('qualityLabel', () => {
  it('etiqueta 360p a 4K', () => {
    expect([360, 480, 720, 1080, 1440, 2160, 4320].map(qualityLabel)).toEqual(['360p', '480p', '720p', '1080p', '2K', '4K', '8K']);
    expect(qualityLabel(null)).toBe('Original');
  });
});

describe('heightFromDimensions', () => {
  it('usa el lado corto (videos verticales y horizontales)', () => {
    expect(heightFromDimensions(1080, 1920)).toBe(1080);
    expect(heightFromDimensions(1920, 1080)).toBe(1080);
    expect(heightFromDimensions(3840, 2160)).toBe(2160);
    expect(heightFromDimensions(0, 0)).toBeNull();
  });
  it('ajusta alturas casi estándar', () => {
    expect(snapHeight(1088)).toBe(1080);
    expect(snapHeight(722)).toBe(720);
  });
});

describe('sortFormats / pickFormat', () => {
  it('ordena de mayor a menor', () => {
    expect(sortFormats(FORMATS).map((x) => x.height)).toEqual([2160, 1080, 720, 480, 360]);
  });
  it('best devuelve la mayor', () => {
    expect(pickFormat(FORMATS, 'best')!.height).toBe(2160);
  });
  it('toma la mayor que no supere la preferida', () => {
    expect(pickFormat(FORMATS, 1080)!.height).toBe(1080);
    expect(pickFormat(FORMATS, 900)!.height).toBe(720);
    expect(pickFormat(FORMATS, 400)!.height).toBe(360);
  });
  it('si todas superan la preferida, devuelve la más baja', () => {
    expect(pickFormat([f(720), f(1080)], 360)!.height).toBe(720);
  });
  it('maneja lista vacía y calidades desconocidas', () => {
    expect(pickFormat([], 720)).toBeNull();
    expect(pickFormat([{ id: 'x', height: null }], 720)!.id).toBe('x');
  });
});
