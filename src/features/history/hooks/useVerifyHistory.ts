import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { getMediaPermission } from '@/core/permissions';
import { assetExists, fileExists } from '@/core/storage';

import { useHistoryStore } from '../store/history.store';

/**
 * Al enfocar la pantalla comprueba los archivos guardados y marca "missing" los borrados.
 * Los archivos de la app se pueden comprobar sin permiso de galería.
 */
export function useVerifyHistory() {
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const hasGalleryPermission = (await getMediaPermission()) === 'granted';
        const { entries, update } = useHistoryStore.getState();
        for (const entry of entries) {
          if (!alive) return;
          if (entry.status !== 'completed' && entry.status !== 'missing') continue;
          if (entry.assetId && !hasGalleryPermission) continue;
          const exists = entry.assetId
            ? await assetExists(entry.assetId)
            : await fileExists(entry.filePath);
          if (exists && entry.status === 'missing') update(entry.id, { status: 'completed' });
          if (!exists && entry.status === 'completed') update(entry.id, { status: 'missing' });
        }
      })();
      return () => {
        alive = false;
      };
    }, []),
  );
}
