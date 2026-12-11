import { ApiError } from './errors.ts';
import type { BackendConfig } from './types.ts';
import type { AccountRole } from './persistence.ts';

export function entitlementsForRole(role: AccountRole, config: BackendConfig) {
  const paid = role !== 'FREE';
  return {
    role,
    platforms: paid
      ? ['youtube', 'tiktok', 'instagram', 'facebook', 'whatsapp']
      : ['youtube', 'instagram', 'facebook'],
    maxVideoHeight: paid ? null : config.freeMaxVideoHeight,
    maxAudioBitrate: paid ? null : config.freeMaxAudioBitrate,
    whatsapp: paid,
  };
}

export function assertPlatformAllowed(role: AccountRole, platform: string) {
  if (role === 'FREE' && ['tiktok', 'whatsapp'].includes(platform)) {
    throw new ApiError('PLAN_REQUIRED');
  }
}

export function assertVideoAllowed(role: AccountRole, height: number, config: BackendConfig) {
  if (role === 'FREE' && height > config.freeMaxVideoHeight) {
    throw new ApiError('PLAN_REQUIRED');
  }
}

export function assertAudioAllowed(role: AccountRole, bitrate: number, config: BackendConfig) {
  if (role === 'FREE' && bitrate > config.freeMaxAudioBitrate) {
    throw new ApiError('PLAN_REQUIRED');
  }
}
