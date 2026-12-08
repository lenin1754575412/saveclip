/**
 * Calidades. Formato de cada `format`:
 * { id, mediaType, height|null, bitrate|null, quality, sizeBytes|null, mime, ext, hasAudio, url, mode }
 */
export const STANDARD_HEIGHTS = [144, 240, 360, 480, 720, 1080, 1440, 2160, 4320];

/** 4320 -> '8K', 2160 -> '4K', 1440 -> '2K', 720 -> '720p', null -> 'Original'. */
export function qualityLabel(height: number | null | undefined) {
  if (!height) return 'Original';
  if (height >= 4320) return '8K';
  if (height >= 2160) return '4K';
  if (height >= 1440) return '2K';
  return `${height}p`;
}

/** La calidad se mide por el lado corto: 1080×1920 (vertical) es 1080p, igual que 1920×1080. */
export function heightFromDimensions(
  width: number | string | null | undefined,
  height: number | string | null | undefined,
) {
  const short = Math.min(Number(width) || 0, Number(height) || 0);
  return short > 0 ? snapHeight(short) : null;
}

/** Ajusta alturas "casi estándar" (1088 -> 1080) con 10 % de tolerancia. */
export function snapHeight(height: number) {
  const match = STANDARD_HEIGHTS.find((s) => Math.abs(s - height) / s <= 0.1);
  return match ?? height;
}

/** Mayor calidad primero; las de calidad desconocida al final. */
export type FormatLike = {
  id?: string;
  height?: number | null;
  bitrate?: number | null;
  quality?: string;
  sizeBytes?: number | null;
  hasAudio?: boolean;
};

export function sortFormats<T extends FormatLike>(formats: T[]): T[] {
  return [...formats].sort(
    (a, b) =>
      (b.height ?? -1) - (a.height ?? -1) ||
      (b.bitrate ?? -1) - (a.bitrate ?? -1),
  );
}

/**
 * Elige el formato según la preferencia: 'best' o una altura (360, 720, 1080, 2160...).
 * Toma la mayor calidad que no supere la preferida; si todas la superan, la más baja.
 */
export function pickFormat<T extends FormatLike>(formats: T[], preferred: string | number = 'best'): T | null {
  const sorted = sortFormats(formats);
  const first = sorted[0];
  if (!first) return null;
  if (preferred === 'best') return first;
  const target = Number(preferred);
  const known = sorted.filter(
    (f): f is T & { height: number } =>
      f.height !== null && f.height !== undefined && Boolean(f.height),
  );
  if (known.length === 0) return first;
  return known.find((f) => f.height <= target) ?? known[known.length - 1] ?? null;
}

export const QUALITY_OPTIONS = [
  { value: 'best', label: 'Mejor' },
  { value: 2160, label: '4K' },
  { value: 1080, label: '1080p' },
  { value: 720, label: '720p' },
  { value: 480, label: '480p' },
  { value: 360, label: '360p' },
] as const;
