import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { LIMITS } from '@/core/config/limits';
import { persistStorage } from '@/core/storage';

import { addEntry } from '../services/historyPolicy';

export interface HistoryEntry {
  id: string;
  pageUrl: string | null;
  platform: 'youtube' | 'facebook' | 'tiktok' | 'instagram' | 'whatsapp';
  mediaType?: 'video' | 'audio' | 'image';
  title: string;
  thumbnail: string | null;
  duration: number | null;
  quality: string | null;
  status: 'completed' | 'failed' | 'missing';
  error: string | null;
  sizeBytes: number | null;
  createdAt: number;
  assetId: string | null;
  filePath: string | null;
}

interface HistoryStore {
  entries: HistoryEntry[];
  add: (entry: HistoryEntry) => void;
  update: (id: string, patch: Partial<HistoryEntry>) => void;
  remove: (id: string) => void;
  clear: () => void;
}

/**
 * Historial persistente (solo metadatos; los archivos viven en la galería).
 * Entry: { id, pageUrl, platform, mediaType, title, thumbnail, duration, quality, status, error,
 *          sizeBytes, createdAt, assetId, filePath }
 * status: 'completed' | 'failed' | 'missing'
 *
 * Si el historial crece mucho, migrar a expo-sqlite con una tabla `history` con estas columnas
 * (ver docs/BACKEND.md, sección "Migración a SQLite").
 */
export const useHistoryStore = create<HistoryStore>()(
  persist(
    (set) => ({
      entries: [],
      add: (entry) => set((s) => ({ entries: addEntry(s.entries, entry, LIMITS.maxHistory) })),
      update: (id, patch) =>
        set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      remove: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
      clear: () => set({ entries: [] }),
    }),
    {
      name: 'saveclip.history',
      version: 2,
      storage: persistStorage,
      migrate: (persisted) => {
        const state = (persisted ?? {}) as { entries?: HistoryEntry[] };
        return {
          ...state,
          entries: (state.entries ?? []).map((entry) => ({
            ...entry,
            mediaType:
              entry.mediaType ??
              (entry.platform === 'whatsapp' && entry.title.toLowerCase().includes('(imagen)')
                ? 'image'
                : 'video'),
          })),
        };
      },
    },
  ),
);
