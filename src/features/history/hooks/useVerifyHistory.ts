import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { getMediaPermission } from '@/core/permissions';
import { assetExists } from '@/core/storage';

import { useHistoryStore } from '../store/history.store';

/**
 * Al enfocar la pantalla comprueba que los archivos sigan en la galería y marca "missing"
 * los borrados (y recupera los que volvieron). Sin permiso de lectura no se verifica nada,
 * para no marcar archivos como perdidos por error.
 */
export function useVerifyHistory() {
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        if ((await getMediaPermission()) !== 'granted') return;
        const { entries, update } = useHistoryStore.getState();
        for (const entry of entries) {
          if (!alive) return;
          if (entry.status !== 'completed' && entry.status !== 'missing') continue;
          const exists = await assetExists(entry.assetId);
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
