/** Reglas puras del historial (el store las usa; así se pueden probar sin AsyncStorage). */

/** Lo más reciente primero, sin duplicados por id y con un tope de entradas. */
export function addEntry(entries, entry, max) {
  return [entry, ...entries.filter((e) => e.id !== entry.id)].slice(0, max);
}

const norm = (s) => String(s ?? '').toLowerCase();

/** Filtra por texto (título) y por plataforma ('all' = todas). */
export function filterEntries(entries, { query = '', platform = 'all' } = {}) {
  const q = norm(query).trim();
  return entries.filter(
    (e) => (platform === 'all' || e.platform === platform) && (!q || norm(e.title).includes(q)),
  );
}
