import { useMemo, useState } from 'react';

import { filterEntries } from '../services/historyPolicy';
import { useHistoryStore } from '../store/history.store';

/** Lista del historial con búsqueda y filtro por plataforma. */
export function useHistoryList() {
  const entries = useHistoryStore((s) => s.entries);
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState('all');
  const filtered = useMemo(() => filterEntries(entries, { query, platform }), [entries, query, platform]);
  return { entries: filtered, total: entries.length, query, setQuery, platform, setPlatform };
}
