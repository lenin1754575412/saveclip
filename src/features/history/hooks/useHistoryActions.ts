import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback } from 'react';
import type { AlertButton } from 'react-native';
import { Alert } from 'react-native';

import { deleteFile, deleteFromGallery, getAssetPlayableUri } from '@/core/storage';
import { showToast } from '@/shared/components';

import { useHistoryStore } from '../store/history.store';

/** Acciones sobre el historial: reproducir, compartir, borrar y limpiar todo. */
export function useHistoryActions() {
  const router = useRouter();
  const remove = useHistoryStore((s) => s.remove);
  const clear = useHistoryStore((s) => s.clear);

  const play = useCallback((entry) => router.push(`/player/${entry.id}`), [router]);

  const share = useCallback(async (entry) => {
    try {
      const uri = (await getAssetPlayableUri(entry.assetId)) ?? entry.filePath;
      if (!uri || !(await Sharing.isAvailableAsync())) {
        showToast('No se puede compartir este archivo', 'error');
        return;
      }
      await Sharing.shareAsync(uri);
    } catch {
      showToast('No se pudo compartir el archivo', 'error');
    }
  }, []);

  /** Pregunta si también se borra el archivo de la galería. */
  const confirmRemove = useCallback(
    (entry) => {
      const buttons: AlertButton[] = [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Quitar del historial', onPress: () => remove(entry.id) },
      ];
      if (entry.status === 'completed' && entry.assetId) {
        buttons.push({
          text: 'Borrar también el archivo',
          style: 'destructive',
          onPress: async () => {
            await deleteFromGallery(entry.assetId);
            remove(entry.id);
          },
        });
      } else if (entry.status === 'completed' && entry.mediaType === 'audio' && entry.filePath) {
        buttons.push({
          text: 'Borrar también el archivo',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteFile(entry.filePath);
              remove(entry.id);
            } catch {
              showToast('No se pudo borrar el archivo de audio', 'error');
            }
          },
        });
      }
      Alert.alert('Eliminar', entry.title, buttons);
    },
    [remove],
  );

  const confirmClear = useCallback(() => {
    Alert.alert('Limpiar historial', 'Se quitarán todos los elementos del historial. Los archivos ya guardados no se borran.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Limpiar todo', style: 'destructive', onPress: clear },
    ]);
  }, [clear]);

  return { play, share, confirmRemove, confirmClear };
}
