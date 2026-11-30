import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { LIMITS } from '@/core/config/limits';
import { persistStorage } from '@/core/storage';

import { addEntry } from '../services/historyPolicy';

/**
 * Historial persistente (solo metadatos; los archivos viven en la galería).
 * Entry: { id, pageUrl, platform, title, thumbnail, duration, quality, status, error,
 *          sizeBytes, createdAt, assetId, filePath }
 * status: 'completed' | 'failed' | 'missing'
 *
 * Si el historial crece mucho, migrar a expo-sqlite con una tabla `history` con estas columnas
 * (ver docs/BACKEND.md, sección "Migración a SQLite").
 */
export const useHistoryStore = create(
  persist(
    (set) => ({
      entries: [],
      add: (entry) => set((s) => ({ entries: addEntry(s.entries, entry, LIMITS.maxHistory) })),
      update: (id, patch) =>
        set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      remove: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
      clear: () => set({ entries: [] }),
    }),
    { name: 'saveclip.history', version: 1, storage: persistStorage },
  ),
);
