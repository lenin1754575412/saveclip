/**
 * Calidades. Formato de cada `format`:
 * { id, height|null, quality, sizeBytes|null, mime, ext, hasAudio, url, mode: 'direct'|'proxy' }
 */
export const STANDARD_HEIGHTS = [144, 240, 360, 480, 720, 1080, 1440, 2160, 4320];

/** 4320 -> '8K', 2160 -> '4K', 1440 -> '2K', 720 -> '720p', null -> 'Original'. */
export function qualityLabel(height) {
  if (!height) return 'Original';
  if (height >= 4320) return '8K';
  if (height >= 2160) return '4K';
  if (height >= 1440) return '2K';
  return `${height}p`;
}

/** La calidad se mide por el lado corto: 1080×1920 (vertical) es 1080p, igual que 1920×1080. */
export function heightFromDimensions(width, height) {
  const short = Math.min(Number(width) || 0, Number(height) || 0);
  return short > 0 ? snapHeight(short) : null;
}

/** Ajusta alturas "casi estándar" (1088 -> 1080) con 10 % de tolerancia. */
export function snapHeight(height) {
  const match = STANDARD_HEIGHTS.find((s) => Math.abs(s - height) / s <= 0.1);
  return match ?? height;
}

/** Mayor calidad primero; las de calidad desconocida al final. */
export function sortFormats(formats) {
  return [...formats].sort((a, b) => (b.height ?? -1) - (a.height ?? -1));
}

/**
 * Elige el formato según la preferencia: 'best' o una altura (360, 720, 1080, 2160...).
 * Toma la mayor calidad que no supere la preferida; si todas la superan, la más baja.
 */
export function pickFormat(formats, preferred = 'best') {
  const sorted = sortFormats(formats);
  if (sorted.length === 0) return null;
  if (preferred === 'best') return sorted[0];
  const target = Number(preferred);
  const known = sorted.filter((f) => f.height);
  if (known.length === 0) return sorted[0];
  return known.find((f) => f.height <= target) ?? known[known.length - 1];
}

export const QUALITY_OPTIONS = [
  { value: 'best', label: 'Mejor' },
  { value: 2160, label: '4K' },
  { value: 1080, label: '1080p' },
  { value: 720, label: '720p' },
  { value: 480, label: '480p' },
  { value: 360, label: '360p' },
];
