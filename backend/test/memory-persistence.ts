import { randomUUID } from 'node:crypto';

import type {
  Account,
  AccountRole,
  DownloadStatus,
  JobState,
  LoginUser,
  MediaPlatform,
  Persistence,
  TikTokConnection,
  TikTokDataExport,
  TikTokOAuthState,
} from '../src/persistence.ts';

export class MemoryPersistence implements Persistence {
  private readonly devices = new Map<string, Account>();
  private readonly accounts = new Map<string, Omit<Account, 'deviceId'>>();
  private readonly loginUsers = new Map<string, LoginUser>();
  private readonly rateLimits = new Map<string, number>();
  private readonly jobs = new Map<
    string,
    { deviceId: string; state: JobState; downloadId?: string }
  >();
  private readonly downloads = new Map<
    string,
    {
      deviceId: string;
      platform: MediaPlatform;
      height: number | null;
      sizeBytes: bigint | null;
      status: DownloadStatus;
      jobId: string;
    }
  >();
  private readonly tiktokOAuthStates = new Map<string, TikTokOAuthState>();
  private readonly tiktokConnections = new Map<string, TikTokConnection>();
  private readonly tiktokDataExports = new Map<string, TikTokDataExport>();
  readonly providerErrors = new Map<string, number>();

  setRole(installationId: string, role: AccountRole) {
    const account = this.devices.get(installationId);
    if (!account) throw new Error('device not registered');
    account.role = role;
    this.accounts.set(account.userId, {
      userId: account.userId,
      role,
      status: account.status,
    });
  }

  getRole(installationId: string) {
    const account = this.devices.get(installationId);
    if (!account) throw new Error('device not registered');
    return account.role;
  }

  getDownload(downloadId: string) {
    return this.downloads.get(downloadId);
  }

  addLoginUser(email: string, user: LoginUser) {
    this.loginUsers.set(email, user);
  }

  async registerDevice({ installationId }: { installationId: string; appVersion: string; platform: 'ANDROID' | 'IOS' | 'OTHER' }) {
    const previous = this.devices.get(installationId);
    if (previous) return previous;
    const account: Account = {
      userId: randomUUID(),
      deviceId: randomUUID(),
      role: 'FREE',
      status: 'ACTIVE',
    };
    this.devices.set(installationId, account);
    this.accounts.set(account.userId, {
      userId: account.userId,
      role: account.role,
      status: account.status,
    });
    return account;
  }

  async authenticate(installationId: string) {
    return this.devices.get(installationId) ?? null;
  }

  async findUserForLogin(email: string) {
    return this.loginUsers.get(email) ?? null;
  }

  async loginDevice({ installationId, userId }: {
    installationId: string;
    appVersion: string;
    platform: 'ANDROID' | 'IOS' | 'OTHER';
    userId: string;
  }) {
    const user = [...this.loginUsers.values()].find((item) => item.userId === userId);
    if (!user) throw new Error('user not found');
    const previous = this.devices.get(installationId);
    const account: Account = {
      userId,
      deviceId: previous?.deviceId ?? randomUUID(),
      role: user.role,
      status: user.status,
    };
    this.devices.set(installationId, account);
    this.accounts.set(userId, { userId, role: user.role, status: user.status });
    return account;
  }

  async logoutDevice(installationId: string) {
    const previous = this.devices.get(installationId);
    if (!previous) return null;
    const account: Account = {
      userId: randomUUID(),
      deviceId: previous.deviceId,
      role: 'FREE',
      status: 'ACTIVE',
    };
    this.devices.set(installationId, account);
    this.accounts.set(account.userId, {
      userId: account.userId,
      role: account.role,
      status: account.status,
    });
    return account;
  }

  async getAccount(userId: string) {
    return this.accounts.get(userId) ?? null;
  }

  async incrementRateLimit(key: string, windowStart: Date) {
    const id = `${key}|${windowStart.toISOString()}`;
    const count = (this.rateLimits.get(id) ?? 0) + 1;
    this.rateLimits.set(id, count);
    return count;
  }

  async cleanupRateLimits(before: Date) {
    for (const [key] of this.rateLimits) {
      const timestamp = key.slice(key.lastIndexOf('|') + 1);
      if (new Date(timestamp) < before) this.rateLimits.delete(key);
    }
  }

  async createJob(deviceId: string, downloadId?: string) {
    const id = randomUUID();
    this.jobs.set(id, { deviceId, state: 'RUNNING', downloadId });
    return id;
  }

  async finishJob(id: string, state: Exclude<JobState, 'RUNNING'>) {
    const job = this.jobs.get(id);
    if (job) this.jobs.set(id, { ...job, state });
  }

  async recordProviderError(extractorVersion: string, errorCode: string, day: Date) {
    const key = `${extractorVersion}:${errorCode}:${day.toISOString()}`;
    this.providerErrors.set(key, (this.providerErrors.get(key) ?? 0) + 1);
  }

  async createDownload(input: {
    userId: string;
    deviceId: string;
    platform: MediaPlatform;
    height: number | null;
    sizeBytes: bigint | null;
  }) {
    const downloadId = randomUUID();
    const jobId = randomUUID();
    this.downloads.set(downloadId, { ...input, status: 'STARTED', jobId });
    this.jobs.set(jobId, { deviceId: input.deviceId, state: 'RUNNING', downloadId });
    return { downloadId, jobId };
  }

  async finishDownload({
    downloadId,
    deviceId,
    status,
    sizeBytes,
  }: {
    downloadId: string;
    deviceId: string;
    status: Exclude<DownloadStatus, 'STARTED'>;
    sizeBytes?: bigint | null;
    errorCode?: string | null;
  }) {
    const download = this.downloads.get(downloadId);
    if (!download || download.deviceId !== deviceId) return false;
    this.downloads.set(downloadId, {
      ...download,
      status,
      sizeBytes: sizeBytes ?? download.sizeBytes,
    });
    const job = this.jobs.get(download.jobId);
    if (job) this.jobs.set(download.jobId, {
      ...job,
      state: status === 'COMPLETED' ? 'SUCCEEDED' : 'FAILED',
    });
    return true;
  }

  async createTikTokOAuthState(input: TikTokOAuthState) {
    this.tiktokOAuthStates.set(input.stateHash, input);
  }

  async consumeTikTokOAuthState(stateHash: string, now: Date) {
    const state = this.tiktokOAuthStates.get(stateHash);
    this.tiktokOAuthStates.delete(stateHash);
    if (!state || state.expiresAt <= now) return null;
    return { userId: state.userId, deviceId: state.deviceId, expiresAt: state.expiresAt };
  }

  async cleanupTikTokOAuthStates(before: Date) {
    for (const [hash, state] of this.tiktokOAuthStates) {
      if (state.expiresAt < before) this.tiktokOAuthStates.delete(hash);
    }
  }

  async upsertTikTokConnection(input: TikTokConnection) {
    this.tiktokConnections.set(input.userId, input);
  }

  async getTikTokConnection(userId: string) {
    return this.tiktokConnections.get(userId) ?? null;
  }

  async deleteTikTokConnection(userId: string) {
    this.tiktokConnections.delete(userId);
  }

  async createTikTokDataExport(input: TikTokDataExport) {
    this.tiktokDataExports.set(input.requestId, input);
  }

  async getTikTokDataExport(requestId: string, userId: string) {
    const item = this.tiktokDataExports.get(requestId);
    return item?.userId === userId ? item : null;
  }

  async getLatestTikTokDataExport(userId: string, deviceId: string) {
    return (
      [...this.tiktokDataExports.values()]
        .filter((item) => item.userId === userId && item.deviceId === deviceId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null
    );
  }
}
