const EXT_BY_MIME: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/3gpp': '3gp',
  'video/quicktime': 'mov',
  'video/x-matroska': 'mkv',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/aac': 'aac',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/**
 * Limpia un nombre de archivo: sin rutas (path traversal), sin caracteres de control ni
 * reservados, sin puntos iniciales/finales, con longitud máxima y nombres reservados de Windows.
 */
export function sanitizeFilename(input, { fallback = 'video', maxLength = 80 } = {}) {
  let name = String(input ?? '')
    .normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\.{2,}/g, '.')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+/, '')
    .replace(/[.\s]+$/, '');

  if (name.length > maxLength) name = name.slice(0, maxLength).trim();
  if (!name || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name)) return fallback;
  return name;
}

export function extensionFromMime(mime, fallback = 'mp4') {
  return EXT_BY_MIME[String(mime ?? '').toLowerCase().split(';')[0]!.trim()] ?? fallback;
}

/** `<id>-<titulo>.<ext>`: el id evita colisiones; el título sanitizado lo hace legible. */
export function buildFileName(id, title, mime) {
  const safeId = String(id).replace(/[^\w-]/g, '').slice(0, 40) || 'file';
  return `${safeId}-${sanitizeFilename(title, { maxLength: 60 })}.${extensionFromMime(mime)}`;
}
