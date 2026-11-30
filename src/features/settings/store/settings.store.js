import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from '@/core/storage';

const DEFAULTS = {
  themeMode: 'dark', // 'system' | 'light' | 'dark'
  defaultQuality: 'best', // 'best' | 2160 | 1080 | 720 | 480 | 360
  albumName: 'SaveClip',
  incognito: true, // el navegador interno no conserva cookies ni sesión
};

export const useSettingsStore = create(
  persist(
    (set) => ({
      ...DEFAULTS,
      setThemeMode: (themeMode) => set({ themeMode }),
      setDefaultQuality: (defaultQuality) => set({ defaultQuality }),
      setAlbumName: (albumName) => set({ albumName }),
      setIncognito: (incognito) => set({ incognito }),
    }),
    {
      name: 'saveclip.settings',
      version: 3,
      storage: persistStorage,
      migrate: (persisted, version) => ({
        ...DEFAULTS,
        ...persisted,
        // v1 guardaba 'system' por defecto: se migra a oscuro una sola vez.
        ...(version < 2 ? { themeMode: 'dark' } : {}),
      }),
    },
  ),
);
