import * as FileSystem from 'expo-file-system/legacy';

/**
 * Archivos temporales de descarga. Se usa documentDirectory (no cache) porque el sistema puede
 * borrar la caché mientras una descarga está pausada.
 */
export const TMP_DIR = `${FileSystem.documentDirectory}saveclip-tmp/`;

export async function ensureTmpDir() {
  await FileSystem.makeDirectoryAsync(TMP_DIR, { intermediates: true }).catch(() => {});
}

export async function fileSize(uri) {
  const info = await FileSystem.getInfoAsync(uri);
  return info.exists ? info.size ?? 0 : 0;
}

export async function deleteQuiet(uri) {
  if (!uri) return;
  await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
}

export const freeSpace = () => FileSystem.getFreeDiskStorageAsync();

/** Borra los temporales (descargas incompletas). Devuelve los bytes liberados. */
export async function clearTmp() {
  const info = await FileSystem.getInfoAsync(TMP_DIR);
  const bytes = info.exists ? info.size ?? 0 : 0;
  await deleteQuiet(TMP_DIR);
  await ensureTmpDir();
  return bytes;
}
