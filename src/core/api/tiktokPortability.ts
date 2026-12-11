import { AppError } from './errors';
import { getDeviceAuthorization } from './deviceIdentity';
import { createHttpClient } from './httpClient';
import { env } from '@/core/config/env';
import {
  tiktokAuthorizationSchema,
  tiktokConnectionSchema,
  tiktokExportStatusSchema,
  tiktokVideosSchema,
} from '@/core/security/schemas';

export type TikTokConnectionInfo = {
  configured: boolean;
  connected: boolean;
  openId?: string;
  scopes?: string;
  expiresAt?: string;
};

export type TikTokExportStatus = {
  requestId: string | null;
  status: 'pending' | 'downloading' | 'expired' | 'cancelled' | null;
};

export type TikTokExportVideo = {
  id: string;
  title: string;
  createdAt: string | null;
  downloadUrl: string;
  grant: string;
};

function assertConfigured() {
  if (env.provider !== 'real' || !env.resolverUrl) throw new AppError('NOT_AVAILABLE');
}

function parseResponse(schema, data) {
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new AppError('INVALID_RESPONSE');
  return parsed.data;
}

async function request() {
  assertConfigured();
  return {
    client: createHttpClient(),
    headers: await getDeviceAuthorization(),
  };
}

export async function getTikTokConnection() {
  const { client, headers } = await request();
  const { data } = await client.get('/tiktok/connection', { headers });
  return parseResponse(tiktokConnectionSchema, data);
}

export async function startTikTokAuthorization() {
  const { client, headers } = await request();
  const { data } = await client.post('/tiktok/oauth/start', null, { headers });
  return parseResponse(tiktokAuthorizationSchema, data).authorizationUrl;
}

export async function requestTikTokExport() {
  const { client, headers } = await request();
  const { data } = await client.post('/tiktok/exports', null, { headers });
  const parsed = parseResponse(tiktokExportStatusSchema, {
    requestId: data?.requestId,
    status: null,
  });
  if (!parsed.requestId) throw new AppError('INVALID_RESPONSE');
  return parsed.requestId;
}

export async function getLatestTikTokExportStatus() {
  const { client, headers } = await request();
  const { data } = await client.get('/tiktok/exports/latest', { headers });
  return parseResponse(tiktokExportStatusSchema, data);
}

export async function getTikTokExportVideos(requestId: string) {
  if (!/^\d{1,32}$/.test(requestId)) throw new AppError('INVALID_RESPONSE');
  const { client, headers } = await request();
  const { data } = await client.get(`/tiktok/exports/${requestId}/videos`, { headers });
  return parseResponse(tiktokVideosSchema, data).videos;
}
