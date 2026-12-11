/**
 * Plataformas soportadas. Es una frontera de seguridad: `domains` alimenta la allowlist de
 * enlaces pegados y del WebView; `navDomains` son dominios extra permitidos SOLO para navegar
 * (consentimiento/cookies). Archivo puro (sin imports de React Native) para poder probarlo.
 *
 * `videoPage` decide si la URL actual del navegador es la página de un video concreto.
 */
export const PLATFORMS = {
  youtube: {
    id: 'youtube',
    name: 'YouTube',
    url: 'https://m.youtube.com',
    domains: ['youtube.com', 'youtu.be'],
    navDomains: ['accounts.google.com', 'consent.google.com'],
    videoPage: /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/)|youtu\.be\/[\w-]{6,})/i,
    sniffer: true,
    color: '#FF0033',
    icon: 'smart-display',
  },
  facebook: {
    id: 'facebook',
    name: 'Facebook',
    url: 'https://m.facebook.com',
    domains: ['facebook.com', 'fb.watch'],
    navDomains: [],
    videoPage:
      /(?:facebook\.com\/(?:watch|reel\/|[^/?#]+\/videos\/|video\.php|share\/(?:v|r)\/|story\.php)|fb\.watch\/)/i,
    sniffer: true,
    color: '#1877F2',
    icon: 'facebook',
  },
  tiktok: {
    id: 'tiktok',
    name: 'TikTok',
    url: 'https://www.tiktok.com',
    domains: ['tiktok.com'],
    navDomains: [],
    videoPage: /(?:tiktok\.com\/(?:@[\w.-]+\/video\/\d+|v\/\d+|t\/\w+))/i,
    sniffer: false,
    color: '#25F4EE',
    icon: 'music-video',
  },
  instagram: {
    id: 'instagram',
    name: 'Instagram',
    url: 'https://www.instagram.com',
    domains: ['instagram.com'],
    navDomains: [],
    videoPage: /instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/[\w-]+/i,
    sniffer: true,
    color: '#E1306C',
    icon: 'photo-camera',
  },
};

export type PlatformConfig = (typeof PLATFORMS)[keyof typeof PLATFORMS];

export const PLATFORM_LIST = Object.values(PLATFORMS);

export const getPlatformById = (id) => PLATFORMS[id] ?? null;

export const TIKTOK_SHARE_HOSTS = [
  'tiktok.com',
  'www.tiktok.com',
  'vm.tiktok.com',
  'vt.tiktok.com',
  'm.tiktok.com',
] as const;

export function tiktokVideoUrlFromAppLink(input: unknown) {
  if (typeof input !== 'string') return null;
  const match = /^snssdk\d+:\/\/aweme\/detail\/(\d+)(?:[?#].*)?$/i.exec(input);
  return match ? `https://www.tiktok.com/@_/video/${match[1]}` : null;
}

/** Nombre legible para mostrar, incluso de orígenes que no son plataformas web (WhatsApp). */
export function platformLabel(id) {
  if (id === 'whatsapp') return 'WhatsApp';
  return PLATFORMS[id]?.name ?? 'Otro';
}
