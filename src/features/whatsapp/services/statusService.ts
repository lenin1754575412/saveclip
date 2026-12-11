import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { AppError, toAppError } from '@/core/api/errors';
import {
  beginDownloadActivity,
  finishDownloadActivityQuietly,
} from '@/core/api/downloadActivity';
import { getMediaPermission, requestMediaPermission } from '@/core/permissions';
import { sanitizeFilename } from '@/core/security/sanitizeFilename';
import { deleteQuiet, ensureTmpDir, saveToAlbum, TMP_DIR } from '@/core/storage';
import { useHistoryStore } from '@/features/history/store/history.store';

/**
 * Estados de WhatsApp (solo Android). No hay servidores ni scraping: WhatsApp ya guardó en el
 * teléfono los estados que el usuario VIO, dentro de una carpeta oculta. Se pide acceso a esa
 * carpeta con el selector del sistema (Storage Access Framework), sin MANAGE_EXTERNAL_STORAGE.
 */
const SAF = FileSystem.StorageAccessFramework;

export const VARIANTS = {
  whatsapp: { label: 'WhatsApp', path: 'Android/media/com.whatsapp/WhatsApp/Media/.Statuses' },
  business: { label: 'WhatsApp Business', path: 'Android/media/com.whatsapp.w4b/WhatsApp Business/Media/.Statuses' },
};
export type StatusVariant = keyof typeof VARIANTS;
export interface StatusItem {
  id: string;
  uri: string;
  name: string;
  ext: string;
  type: 'image' | 'video';
  mime: string;
}

const IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp'];
const VIDEO_EXT = ['mp4', '3gp', 'mkv', 'webm'];
const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', '3gp': 'video/3gpp', mkv: 'video/x-matroska', webm: 'video/webm' };

const nameOf = (uri) => decodeURIComponent(uri).split('/').pop() ?? '';
const extOf = (name) => name.split('.').pop()?.toLowerCase() ?? '';

/** Pide al usuario que elija la carpeta de estados. Devuelve su URI, o null si cancela. */
export async function pickStatusFolder(variant: StatusVariant = 'whatsapp') {
  const initial = SAF.getUriForDirectoryInRoot(VARIANTS[variant].path);
  const result = await SAF.requestDirectoryPermissionsAsync(initial);
  if (!result.granted) return null;
  return result.directoryUri;
}

/** Lista imágenes y videos de la carpeta o de una subcarpeta Statuses. */
export async function listStatuses(dirUri: string): Promise<StatusItem[]> {
  const children = await SAF.readDirectoryAsync(dirUri);
  const statusesFolder = children.find((uri) => {
    const name = nameOf(uri).toLowerCase().replace(/^\./, '');
    return name === 'statuses';
  });
  const uris = statusesFolder ? await SAF.readDirectoryAsync(statusesFolder) : children;
  return uris
    .map((uri): StatusItem | null => {
      const name = nameOf(uri);
      const ext = extOf(name);
      const type = IMAGE_EXT.includes(ext) ? 'image' : VIDEO_EXT.includes(ext) ? 'video' : null;
      return type ? { id: uri, uri, name, ext, type, mime: MIME[ext]! } : null;
    })
    .filter((item): item is StatusItem => item !== null)
    .reverse(); // el sistema no entrega fecha: se invierte el orden de lectura (los nuevos suelen ir al final)
}

async function ensureMediaPermission() {
  if ((await getMediaPermission()) === 'granted') return;
  if ((await requestMediaPermission()) !== 'granted') throw new AppError('PERMISSION_DENIED');
}

async function copyToTmp(item: StatusItem) {
  await ensureTmpDir();
  const base = sanitizeFilename(item.name.replace(/\.[^.]+$/, ''), { fallback: 'estado', maxLength: 50 });
  const target = `${TMP_DIR}status-${Date.now().toString(36)}-${base}.${item.ext}`;
  await FileSystem.copyAsync({ from: item.uri, to: target });
  return target;
}

/** Copia el estado a la galería (álbum propio) y lo registra en el historial. */
export async function saveStatus(item: StatusItem, albumName: string) {
  const activityId = await beginDownloadActivity({
    platform: 'whatsapp',
    mediaType: 'video',
    height: null,
    bitrate: null,
    sizeBytes: null,
  });
  let tmp: string | null = null;
  try {
    await ensureMediaPermission();
    tmp = await copyToTmp(item);
    const saved = await saveToAlbum(tmp, albumName);
    useHistoryStore.getState().add({
      id: `wa-${Date.now().toString(36)}`,
      pageUrl: null,
      platform: 'whatsapp',
      mediaType: item.type,
      title: item.type === 'video' ? 'Estado de WhatsApp (video)' : 'Estado de WhatsApp (imagen)',
      thumbnail: item.type === 'image' ? saved.uri : null,
      duration: null,
      quality: null,
      status: 'completed',
      error: null,
      sizeBytes: null,
      createdAt: Date.now(),
      assetId: saved.assetId,
      filePath: saved.uri,
    });
    await finishDownloadActivityQuietly(activityId, { status: 'COMPLETED' });
    return saved;
  } catch (error) {
    await finishDownloadActivityQuietly(activityId, {
      status: 'FAILED',
      errorCode: toAppError(error).code,
    });
    throw error;
  } finally {
    if (tmp) await deleteQuiet(tmp);
  }
}

export async function shareStatus(item: StatusItem) {
  if (!(await Sharing.isAvailableAsync())) throw new AppError('UNKNOWN');
  const tmp = await copyToTmp(item);
  try {
    await Sharing.shareAsync(tmp, { mimeType: item.mime });
  } finally {
    await deleteQuiet(tmp);
  }
}
