import { useCallback, useMemo, useRef, useState } from 'react';

import type { PlatformConfig } from '@/core/config/platforms';
import { isNavigationAllowed } from '@/core/security/webviewGuards';
import { parseSnifferMessage } from '@/core/security/schemas';
import { validateDownloadUrl } from '@/core/security/validateUrl';

const MAX_CANDIDATES = 20;

type SnifferMessage = NonNullable<ReturnType<typeof parseSnifferMessage>>;
type MediaCandidate = {
  url: string;
  mime?: string;
  width?: number;
  height?: number;
  duration?: number;
  title?: string;
  poster?: string;
  unsupported?: boolean;
};

/** Convierte un mensaje validado del sniffer en un candidato de descarga (o null). */
function toCandidate(msg: SnifferMessage): MediaCandidate | null {
  if (!msg.url) return null;
  try {
    validateDownloadUrl(msg.url);
  } catch {
    return null;
  }
  return {
    url: msg.url,
    mime: msg.mime,
    width: msg.width,
    height: msg.height,
    duration: msg.duration,
    title: msg.title,
    poster: msg.poster,
    unsupported: msg.unsupported,
  };
}

/**
 * Estado de detección del navegador interno. Mantiene la URL actual, si es la página de un
 * video, y los archivos que el script inyectado encontró. NO llama a ningún servidor: la
 * resolución (que sí puede hacerlo) ocurre solo cuando el usuario toca el botón de descarga.
 */
export function useMediaDetection(platform: PlatformConfig) {
  const [pageUrl, setPageUrl] = useState(platform.url);
  const [sniffed, setSniffed] = useState<MediaCandidate[]>([]);
  const pageRef = useRef(platform.url);

  const updatePage = useCallback((url) => {
    if (!url || url === pageRef.current) return;
    pageRef.current = url;
    setPageUrl(url);
    setSniffed([]);
  }, []);

  /** Navegación detectada por el WebView (onNavigationStateChange). */
  const handleNavigation = useCallback(
    (navState) => {
      if (isNavigationAllowed(navState.url, platform)) updatePage(navState.url);
    },
    [platform, updatePage],
  );

  /** Mensajes del script inyectado. Se ignoran los que no vienen de un dominio permitido. */
  const handleMessage = useCallback(
    (event) => {
      const { url: origin, data } = event.nativeEvent;
      if (!isNavigationAllowed(origin, platform)) return;
      const msg = parseSnifferMessage(data);
      if (!msg) return;

      if (msg.type === 'location') {
        if (msg.pageUrl && isNavigationAllowed(msg.pageUrl, platform)) updatePage(msg.pageUrl);
        return;
      }
      const candidate = toCandidate(msg);
      if (!candidate) return;
      setSniffed((prev) => (prev.some((c) => c.url === candidate.url) ? prev : [...prev.slice(-(MAX_CANDIDATES - 1)), candidate]));
    },
    [platform, updatePage],
  );

  const isVideoPage = useMemo(() => platform.videoPage.test(pageUrl), [platform, pageUrl]);

  /** Contexto para la cadena de resolvers. */
  const snapshot = useCallback(() => ({ url: pageRef.current, platform: platform.id, sniffed }), [platform, sniffed]);

  return { pageUrl, isVideoPage, sniffedCount: sniffed.length, handleMessage, handleNavigation, snapshot };
}
