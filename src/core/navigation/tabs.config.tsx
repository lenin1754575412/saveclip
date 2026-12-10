import { features } from '@/core/config';

/**
 * Definición única de las tabs: orden, ícono y disponibilidad.
 * `key` coincide con el nombre de la carpeta en app/(tabs)/<key>/index.ts(x).
 */
export const TABS = [
  { key: 'explore', icon: 'explore', labelKey: 'tabs.explore', enabled: true },
  { key: 'whatsapp', icon: 'chat', labelKey: 'tabs.whatsapp', enabled: features.whatsappEnabled },
  { key: 'downloads', icon: 'download', labelKey: 'tabs.downloads', enabled: true },
  { key: 'settings', icon: 'settings', labelKey: 'tabs.settings', enabled: true },
] as const;

export const ENABLED_TABS = TABS.filter((tab) => tab.enabled);
