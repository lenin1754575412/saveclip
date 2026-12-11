import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { env } from '@/core/config/env';
import { createHttpClient } from './httpClient';
import { parseAccountResponse } from '@/core/security/schemas';

const INSTALLATION_ID_KEY = 'saveclip.installation-id.v1';
const registrations = new Map<string, Promise<void>>();

export type AccountRole = 'FREE' | 'PREMIUM' | 'ADMIN';
export type AccountInfo = {
  userId: string;
  deviceId: string;
  role: AccountRole;
  status: 'ACTIVE' | 'SUSPENDED';
  entitlements: {
    platforms: string[];
    maxVideoHeight: number | null;
    maxAudioBitrate: number | null;
    whatsapp: boolean;
  };
};

async function installationId() {
  let id = await SecureStore.getItemAsync(INSTALLATION_ID_KEY);
  if (!id) {
    id = Crypto.randomUUID();
    await SecureStore.setItemAsync(INSTALLATION_ID_KEY, id);
  }
  return id;
}

async function ensureRegistered(baseURL: string, id: string) {
  const cached = registrations.get(baseURL);
  if (cached) return cached;

  const request = createHttpClient(baseURL)
    .post('/devices/register', {
      installationId: id,
      appVersion: env.appVersion,
      platform: apiPlatform(),
    })
    .then(() => undefined)
    .catch((error) => {
      registrations.delete(baseURL);
      throw error;
    });
  registrations.set(baseURL, request);
  return request;
}

function apiPlatform() {
  if (Platform.OS === 'android' || Platform.OS === 'ios') return Platform.OS;
  return 'other';
}

export async function getDeviceAuthorization(baseURL = env.resolverUrl) {
  const id = await installationId();
  await ensureRegistered(baseURL, id);
  return { Authorization: `Bearer ${id}` };
}

export async function fetchAccount(baseURL = env.resolverUrl): Promise<AccountInfo> {
  const headers = await getDeviceAuthorization(baseURL);
  const { data } = await createHttpClient(baseURL).get('/me', { headers });
  return parseAccountResponse(data);
}

export async function loginAccount(
  email: string,
  password: string,
  baseURL = env.resolverUrl,
): Promise<AccountInfo> {
  const id = await installationId();
  const { data } = await createHttpClient(baseURL).post('/auth/login', {
    email,
    password,
    installationId: id,
    appVersion: env.appVersion,
    platform: apiPlatform(),
  });
  registrations.delete(baseURL);
  return parseAccountResponse(data);
}

export async function logoutAccount(baseURL = env.resolverUrl): Promise<AccountInfo> {
  const headers = await getDeviceAuthorization(baseURL);
  const { data } = await createHttpClient(baseURL).post('/auth/logout', null, { headers });
  registrations.delete(baseURL);
  return parseAccountResponse(data);
}
