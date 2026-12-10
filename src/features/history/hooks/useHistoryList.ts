import { useMemo, useState } from 'react';

import { filterEntries } from '../services/historyPolicy';
import { useHistoryStore } from '../store/history.store';

/** Lista del historial con búsqueda y filtros de plataforma y tipo de medio. */
export function useHistoryList() {
  const entries = useHistoryStore((s) => s.entries);
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState('all');
  const [mediaType, setMediaType] = useState('all');
  const filtered = useMemo(
    () => filterEntries(entries, { query, platform, mediaType }),
    [entries, query, platform, mediaType],
  );
  return {
    entries: filtered,
    total: entries.length,
    query,
    setQuery,
    platform,
    setPlatform,
    mediaType,
    setMediaType,
  };
}
