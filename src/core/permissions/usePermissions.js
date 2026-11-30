import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { getMediaPermission, openAppSettings, requestMediaPermission } from './mediaPermission';

/**
 * Estado del permiso de galería. Se refresca al volver a la app (por si el usuario lo cambió
 * en Ajustes). `status` puede ser 'checking' mientras se consulta por primera vez.
 */
export function usePermissions() {
  const [status, setStatus] = useState('checking');

  const refresh = useCallback(async () => {
    try {
      setStatus(await getMediaPermission());
    } catch {
      setStatus('denied');
    }
  }, []);

  const request = useCallback(async () => {
    try {
      const next = await requestMediaPermission();
      setStatus(next);
      return next;
    } catch {
      setStatus('denied');
      return 'denied';
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMediaPermission()
      .then((next) => {
        if (active) setStatus(next);
      })
      .catch(() => {
        if (active) setStatus('denied');
      });

    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => {
      active = false;
      sub.remove();
    };
  }, [refresh]);

  return { status, request, refresh, openSettings: openAppSettings };
}
