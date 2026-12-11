import { createHash } from 'node:crypto';

import type { PrismaClient } from '@prisma/client';

export type AccountRole = 'FREE' | 'PREMIUM' | 'ADMIN';
export type DevicePlatform = 'ANDROID' | 'IOS' | 'OTHER';
export type MediaPlatform = 'YOUTUBE' | 'TIKTOK' | 'INSTAGRAM' | 'FACEBOOK' | 'WHATSAPP';
export type JobState = 'RUNNING' | 'SUCCEEDED' | 'FAILED';
export type DownloadStatus = 'STARTED' | 'COMPLETED' | 'FAILED';

export type Account = {
  userId: string;
  deviceId: string;
  role: AccountRole;
  status: 'ACTIVE' | 'SUSPENDED';
};

export type LoginUser = {
  userId: string;
  role: AccountRole;
  status: 'ACTIVE' | 'SUSPENDED';
  passwordHash: string | null;
};

export type TikTokOAuthState = {
  stateHash: string;
  userId: string;
  deviceId: string;
  expiresAt: Date;
};

export type TikTokConnection = {
  userId: string;
  openId: string;
  accessTokenEncrypted: string;
  refreshTokenEncrypted: string;
  scopes: string;
  accessExpiresAt: Date;
  refreshExpiresAt: Date;
};

export type TikTokDataExport = {
  requestId: string;
  userId: string;
  deviceId: string;
  createdAt: Date;
};

export type Persistence = {
  registerDevice(input: {
    installationId: string;
    appVersion: string;
    platform: DevicePlatform;
  }): Promise<Account>;
  authenticate(installationId: string): Promise<Account | null>;
  findUserForLogin(email: string): Promise<LoginUser | null>;
  loginDevice(input: {
    installationId: string;
    appVersion: string;
    platform: DevicePlatform;
    userId: string;
  }): Promise<Account>;
  logoutDevice(installationId: string): Promise<Account | null>;
  getAccount(userId: string): Promise<Omit<Account, 'deviceId'> | null>;
  incrementRateLimit(key: string, windowStart: Date): Promise<number>;
  cleanupRateLimits(before: Date): Promise<void>;
  createJob(deviceId: string, downloadId?: string): Promise<string>;
  finishJob(id: string, state: Exclude<JobState, 'RUNNING'>, errorCode?: string | null): Promise<void>;
  recordProviderError(extractorVersion: string, errorCode: string, day: Date): Promise<void>;
  createDownload(input: {
    userId: string;
    deviceId: string;
    platform: MediaPlatform;
    height: number | null;
    sizeBytes: bigint | null;
  }): Promise<{ downloadId: string; jobId: string }>;
  finishDownload(input: {
    downloadId: string;
    deviceId: string;
    status: Exclude<DownloadStatus, 'STARTED'>;
    sizeBytes?: bigint | null;
    errorCode?: string | null;
  }): Promise<boolean>;
  createTikTokOAuthState(input: TikTokOAuthState): Promise<void>;
  consumeTikTokOAuthState(stateHash: string, now: Date): Promise<Omit<TikTokOAuthState, 'stateHash'> | null>;
  cleanupTikTokOAuthStates(before: Date): Promise<void>;
  upsertTikTokConnection(input: TikTokConnection): Promise<void>;
  getTikTokConnection(userId: string): Promise<TikTokConnection | null>;
  deleteTikTokConnection(userId: string): Promise<void>;
  createTikTokDataExport(input: TikTokDataExport): Promise<void>;
  getTikTokDataExport(requestId: string, userId: string): Promise<TikTokDataExport | null>;
  getLatestTikTokDataExport(userId: string, deviceId: string): Promise<TikTokDataExport | null>;
};

const hashInstallationId = (installationId: string) =>
  createHash('sha256').update(installationId).digest('hex');

function accountFrom(device): Account {
  return {
    userId: device.user.id,
    deviceId: device.id,
    role: device.user.role,
    status: device.user.status,
  };
}

export function createPrismaPersistence(prisma: PrismaClient): Persistence {
  return {
    async registerDevice({ installationId, appVersion, platform }) {
      const device = await prisma.device.upsert({
        where: { authTokenHash: hashInstallationId(installationId) },
        create: {
          authTokenHash: hashInstallationId(installationId),
          appVersion,
          platform,
          user: { create: { role: 'FREE' } },
        },
        update: { appVersion, platform, lastSeenAt: new Date() },
        include: { user: true },
      });
      return accountFrom(device);
    },

    async authenticate(installationId) {
      const device = await prisma.device.findUnique({
        where: { authTokenHash: hashInstallationId(installationId) },
        include: { user: true },
      });
      if (!device) return null;
      await prisma.device.update({
        where: { id: device.id },
        data: { lastSeenAt: new Date() },
      });
      return accountFrom(device);
    },

    async findUserForLogin(email) {
      const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, role: true, status: true, passwordHash: true },
      });
      return user
        ? { userId: user.id, role: user.role, status: user.status, passwordHash: user.passwordHash }
        : null;
    },

    async loginDevice({ installationId, appVersion, platform, userId }) {
      const device = await prisma.device.upsert({
        where: { authTokenHash: hashInstallationId(installationId) },
        create: {
          authTokenHash: hashInstallationId(installationId),
          appVersion,
          platform,
          user: { connect: { id: userId } },
        },
        update: { userId, appVersion, platform, lastSeenAt: new Date() },
        include: { user: true },
      });
      return accountFrom(device);
    },

    async logoutDevice(installationId) {
      const device = await prisma.device.findUnique({
        where: { authTokenHash: hashInstallationId(installationId) },
        select: { id: true },
      });
      if (!device) return null;

      const account = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({ data: { role: 'FREE' } });
        const updatedDevice = await tx.device.update({
          where: { id: device.id },
          data: { userId: user.id, lastSeenAt: new Date() },
          include: { user: true },
        });
        return accountFrom(updatedDevice);
      });
      return account;
    },

    async getAccount(userId) {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      return user ? { userId: user.id, role: user.role, status: user.status } : null;
    },

    async incrementRateLimit(key, windowStart) {
      const result = await prisma.rateLimit.upsert({
        where: { key_windowStart: { key, windowStart } },
        create: { key, windowStart, count: 1 },
        update: { count: { increment: 1 } },
        select: { count: true },
      });
      return result.count;
    },

    async cleanupRateLimits(before) {
      await prisma.rateLimit.deleteMany({ where: { windowStart: { lt: before } } });
    },

    async createJob(deviceId, downloadId) {
      const job = await prisma.job.create({ data: { deviceId, downloadId } });
      return job.id;
    },

    async finishJob(id, state, errorCode = null) {
      await prisma.job.update({
        where: { id },
        data: { state, finishedAt: new Date(), errorCode },
      });
    },

    async recordProviderError(extractorVersion, errorCode, day) {
      await prisma.providerLog.upsert({
        where: { extractorVersion_errorCode_day: { extractorVersion, errorCode, day } },
        create: { extractorVersion, errorCode, day, count: 1n },
        update: { count: { increment: 1n } },
      });
    },

    async createDownload({ userId, deviceId, platform, height, sizeBytes }) {
      return prisma.$transaction(async (tx) => {
        const download = await tx.download.create({
          data: { userId, deviceId, platform, height, sizeBytes },
        });
        const job = await tx.job.create({
          data: { deviceId, downloadId: download.id },
        });
        return { downloadId: download.id, jobId: job.id };
      });
    },

    async finishDownload({ downloadId, deviceId, status, sizeBytes, errorCode = null }) {
      const download = await prisma.download.findFirst({
        where: { id: downloadId, deviceId },
        select: { id: true },
      });
      if (!download) return false;
      await prisma.$transaction([
        prisma.download.update({
          where: { id: downloadId },
          data: {
            status,
            ...(sizeBytes !== undefined ? { sizeBytes } : {}),
          },
        }),
        prisma.job.updateMany({
          where: { downloadId, deviceId, state: 'RUNNING' },
          data: {
            state: status === 'COMPLETED' ? 'SUCCEEDED' : 'FAILED',
            finishedAt: new Date(),
            errorCode,
          },
        }),
      ]);
      return true;
    },

    async createTikTokOAuthState(input) {
      await prisma.tikTokOAuthState.create({ data: input });
    },

    async consumeTikTokOAuthState(stateHash, now) {
      return prisma.$transaction(async (tx) => {
        const state = await tx.tikTokOAuthState.findUnique({ where: { stateHash } });
        if (!state) return null;
        await tx.tikTokOAuthState.delete({ where: { stateHash } });
        if (state.expiresAt <= now) return null;
        return { userId: state.userId, deviceId: state.deviceId, expiresAt: state.expiresAt };
      });
    },

    async cleanupTikTokOAuthStates(before) {
      await prisma.tikTokOAuthState.deleteMany({ where: { expiresAt: { lt: before } } });
    },

    async upsertTikTokConnection(input) {
      await prisma.tikTokConnection.upsert({
        where: { userId: input.userId },
        create: input,
        update: {
          openId: input.openId,
          accessTokenEncrypted: input.accessTokenEncrypted,
          refreshTokenEncrypted: input.refreshTokenEncrypted,
          scopes: input.scopes,
          accessExpiresAt: input.accessExpiresAt,
          refreshExpiresAt: input.refreshExpiresAt,
        },
      });
    },

    async getTikTokConnection(userId) {
      return prisma.tikTokConnection.findUnique({ where: { userId } });
    },

    async deleteTikTokConnection(userId) {
      await prisma.tikTokConnection.deleteMany({ where: { userId } });
    },

    async createTikTokDataExport(input) {
      await prisma.tikTokDataExport.create({ data: input });
    },

    async getTikTokDataExport(requestId, userId) {
      return prisma.tikTokDataExport.findFirst({ where: { requestId, userId } });
    },

    async getLatestTikTokDataExport(userId, deviceId) {
      return prisma.tikTokDataExport.findFirst({
        where: { userId, deviceId },
        orderBy: { createdAt: 'desc' },
      });
    },
  };
}
