import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from '@/core/storage';

const DEFAULTS: Pick<
  SettingsStore,
  'themeMode' | 'defaultQuality' | 'albumName' | 'incognito' | 'recentDownloadsView'
> = {
  themeMode: 'dark', // 'system' | 'light' | 'dark'
  defaultQuality: 'best', // 'best' | 2160 | 1080 | 720 | 480 | 360
  albumName: 'SaveClip',
  incognito: true, // el navegador interno no conserva cookies ni sesión
  recentDownloadsView: 'grid',
};

export type ThemeMode = 'system' | 'light' | 'dark';
export type DefaultQuality = 'best' | 2160 | 1080 | 720 | 480 | 360;
export type RecentDownloadsView = 'grid' | 'list';

interface SettingsStore {
  themeMode: ThemeMode;
  defaultQuality: DefaultQuality;
  albumName: string;
  incognito: boolean;
  recentDownloadsView: RecentDownloadsView;
  setThemeMode: (themeMode: ThemeMode) => void;
  setDefaultQuality: (defaultQuality: DefaultQuality) => void;
  setAlbumName: (albumName: string) => void;
  setIncognito: (incognito: boolean) => void;
  setRecentDownloadsView: (view: RecentDownloadsView) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setThemeMode: (themeMode) => set({ themeMode }),
      setDefaultQuality: (defaultQuality) => set({ defaultQuality }),
      setAlbumName: (albumName) => set({ albumName }),
      setIncognito: (incognito) => set({ incognito }),
      setRecentDownloadsView: (recentDownloadsView) => set({ recentDownloadsView }),
    }),
    {
      name: 'saveclip.settings',
      version: 5,
      storage: persistStorage,
      migrate: (persisted, version) => ({
        ...DEFAULTS,
        ...(persisted as Partial<SettingsStore>),
        // v1 guardaba 'system' por defecto: se migra a oscuro una sola vez.
        ...(version < 2 ? { themeMode: 'dark' } : {}),
        ...(version < 5 ? { recentDownloadsView: DEFAULTS.recentDownloadsView } : {}),
      }),
    },
  ),
);
