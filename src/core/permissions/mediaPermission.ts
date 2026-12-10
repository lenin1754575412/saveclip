import * as MediaLibrary from 'expo-media-library/legacy';
import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';

// Expo Go no puede pedir permisos completos de medios en Android; la app necesita un development build.
const UNAVAILABLE_IN_EXPO_GO = Platform.OS === 'android' && Constants.appOwnership === 'expo';
const WRITE_ONLY = Platform.OS === 'ios';
const GRANULAR: MediaLibrary.GranularPermission[] = ['video', 'audio'];

/** 'undetermined' | 'granted' | 'denied' (se puede volver a pedir) | 'blocked' (solo en Ajustes). */
function toState(response) {
  if (response.granted) return 'granted';
  if (!response.canAskAgain) return 'blocked';
  return response.status === 'undetermined' ? 'undetermined' : 'denied';
}

export async function getMediaPermission() {
  if (UNAVAILABLE_IN_EXPO_GO) return 'unavailable';
  return toState(await MediaLibrary.getPermissionsAsync(WRITE_ONLY, GRANULAR));
}

export async function requestMediaPermission() {
  if (UNAVAILABLE_IN_EXPO_GO) return 'unavailable';
  return toState(await MediaLibrary.requestPermissionsAsync(WRITE_ONLY, GRANULAR));
}

export const openAppSettings = () => Linking.openSettings();
