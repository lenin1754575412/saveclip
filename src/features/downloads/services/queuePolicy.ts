/** Reglas puras de la cola (sin efectos): fáciles de probar. */

/** Elementos que se pueden arrancar ahora: FIFO, respetando el máximo de concurrentes. */
export function nextToStart(items, runningIds, max) {
  const slots = Math.max(0, max - runningIds.size);
  return items.filter((i) => i.status === 'queued' && !runningIds.has(i.id)).slice(0, slots);
}

/**
 * Tras reiniciar la app no hay descargas en curso: las que estaban descargando pasan a
 * "pausada" para que el usuario decida reanudarlas; las que estaban guardando vuelven a empezar.
 */
export function normalizeAfterRestart(items) {
  return items.map((item) => {
    if (item.status === 'downloading') return { ...item, status: 'paused', speed: 0, eta: null };
    if (item.status === 'saving') {
      return { ...item, status: 'paused', speed: 0, eta: null, resumeData: null, progress: 0 };
    }
    return item;
  });
}
