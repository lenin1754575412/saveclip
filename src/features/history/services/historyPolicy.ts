/** Reglas puras del historial (el store las usa; así se pueden probar sin AsyncStorage). */

/** Lo más reciente primero, sin duplicados por id y con un tope de entradas. */
export function addEntry<T extends { id: string }>(entries: T[], entry: T, max: number): T[] {
  return [entry, ...entries.filter((e) => e.id !== entry.id)].slice(0, max);
}

const norm = (s) => String(s ?? '').toLowerCase();

/** Filtra por título, plataforma y tipo de medio ('all' = todos). */
export function filterEntries<T extends { title: string; platform: string; mediaType?: string }>(
  entries: T[],
  {
    query = '',
    platform = 'all',
    mediaType = 'all',
  }: { query?: string; platform?: string; mediaType?: string } = {},
): T[] {
  const q = norm(query).trim();
  return entries.filter(
    (e) =>
      (platform === 'all' || e.platform === platform) &&
      (mediaType === 'all' || (e.mediaType ?? 'video') === mediaType) &&
      (!q || norm(e.title).includes(q)),
  );
}
