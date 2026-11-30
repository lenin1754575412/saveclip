import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from '@/core/storage';

import { normalizeAfterRestart } from '../services/queuePolicy';

/**
 * Cola de descargas activas (queued | downloading | paused | saving), en orden FIFO.
 * Se persiste para poder reanudar tras cerrar la app. Item:
 * { id, pageUrl, platform, title, thumbnail, duration, quality, height, sizeBytes, mime, ext,
 *   mode, sourceUrl, albumName, status, progress, speed, eta, tmpPath, resumeData, createdAt }
 */
export const useQueueStore = create(
  persist(
    (set) => ({
      items: [],
      add: (item) => set((s) => ({ items: [...s.items, item] })),
      update: (id, patch) =>
        set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
    }),
    {
      name: 'saveclip.queue',
      version: 1,
      storage: persistStorage,
      partialize: (s) => ({ items: s.items }),
      merge: (persisted, current) => ({
        ...current,
        items: normalizeAfterRestart(persisted?.items ?? []),
      }),
    },
  ),
);
