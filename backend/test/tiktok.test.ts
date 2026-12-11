import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { strToU8, zipSync } from 'fflate';

import { loadConfig } from '../src/config.ts';
import {
  createTikTokPortability,
  decryptTikTokToken,
  encryptTikTokToken,
  extractTikTokVideosFromArchive,
  isTikTokMediaUrl,
  signTikTokDownloadGrant,
  verifyTikTokDownloadGrant,
} from '../src/tiktok.ts';
import { MemoryPersistence } from './memory-persistence.ts';

const secret = 'test-secret-test-secret-test-secret-1234';
const scope = 'portability.postsandprofile.ongoing';

function config() {
  return loadConfig({
    APP_SECRET: secret,
    TIKTOK_CLIENT_KEY: 'test-client-key',
    TIKTOK_CLIENT_SECRET: 'test-client-secret',
    TIKTOK_REDIRECT_URI: 'https://api.saveclip.test/tiktok/oauth/callback',
    TIKTOK_PORTABILITY_SCOPE: scope,
  });
}

function exportArchive() {
  return zipSync({
    'user_data.json': strToU8(
      JSON.stringify({
        Posts: [
          {
            Title: 'My video',
            Date: '2026-01-02',
            'Posted Video Download Link': 'https://v16-webapp-prime.tiktok.com/video/1?sig=temporary',
          },
        ],
      }),
    ),
  });
}

test('TikTok token encryption protects values and detects tampering', () => {
  const encrypted = encryptTikTokToken('user-access-token', secret);
  assert.notEqual(encrypted, 'user-access-token');
  assert.equal(decryptTikTokToken(encrypted, secret), 'user-access-token');
  assert.throws(() => decryptTikTokToken(`${encrypted}x`, secret));
});

test('TikTok media URLs reject non-HTTPS, credentials, and untrusted hosts', () => {
  assert.equal(isTikTokMediaUrl('https://v16-webapp-prime.tiktok.com/video/1?sig=x'), true);
  assert.equal(isTikTokMediaUrl('http://v16-webapp-prime.tiktok.com/video/1'), false);
  assert.equal(isTikTokMediaUrl('https://tiktok.com.evil.example/video/1'), false);
  assert.equal(isTikTokMediaUrl('https://user@tiktok.com/video/1'), false);
});

test('TikTok export rejects oversized ZIP contents before decompression', () => {
  const archive = exportArchive();
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  let centralDirectory = -1;
  for (let offset = 0; offset + 46 <= archive.byteLength; offset += 1) {
    if (view.getUint32(offset, true) === 0x02014b50) {
      centralDirectory = offset;
      break;
    }
  }
  assert.notEqual(centralDirectory, -1);
  view.setUint32(centralDirectory + 24, 16 * 1024 * 1024 + 1, true);
  assert.throws(() => extractTikTokVideosFromArchive(archive), /supera el tamaño admitido/);
});

test('TikTok portability OAuth, own-post export, and signed download grants', async () => {
  const store = new MemoryPersistence();
  const account = await store.registerDevice({
    installationId: randomUUID(),
    appVersion: 'test',
    platform: 'ANDROID',
  });
  const archive = exportArchive();
  const fetchCalls: string[] = [];
  const fetcher: typeof fetch = async (input) => {
    const url = String(input);
    fetchCalls.push(url);
    if (url.endsWith('/v2/oauth/token/')) {
      return new Response(
        JSON.stringify({
          access_token: 'test-access-token',
          refresh_token: 'test-refresh-token',
          open_id: 'tik-user-1',
          scope,
          expires_in: 7200,
          refresh_expires_in: 15_552_000,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    if (url.includes('/v2/user/data/add/')) {
      return new Response(JSON.stringify({ data: { request_id: 123451234512345 }, error: { code: 'ok' } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (url.includes('/v2/user/data/check/')) {
      return new Response(
        JSON.stringify({ data: { status: 'downloading' }, error: { code: 'ok' } }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    if (url.endsWith('/v2/user/data/download/')) {
      return new Response(archive, { status: 200, headers: { 'content-type': 'application/zip' } });
    }
    throw new Error('Unexpected mocked TikTok API request');
  };
  const service = createTikTokPortability(config(), store, { fetcher });

  const authorizationUrl = new URL(
    await service.startAuthorization(account.userId, account.deviceId),
  );
  assert.equal(authorizationUrl.searchParams.get('scope'), scope);
  assert.equal(
    authorizationUrl.searchParams.get('redirect_uri'),
    'https://api.saveclip.test/tiktok/oauth/callback',
  );

  await service.completeAuthorization('authorization-code', authorizationUrl.searchParams.get('state'));
  await assert.rejects(
    service.completeAuthorization('replayed-code', authorizationUrl.searchParams.get('state')),
  );
  assert.deepEqual(await service.connectionInfo(account.userId), {
    configured: true,
    connected: true,
    openId: 'tik-user-1',
    scopes: scope,
    expiresAt: (await store.getTikTokConnection(account.userId))?.refreshExpiresAt.toISOString(),
  });

  const { requestId } = await service.requestExport(account.userId, account.deviceId);
  assert.equal(requestId, '123451234512345');
  assert.equal((await service.exportStatus(account.userId, requestId)).status, 'downloading');
  const videos = await service.exportVideos(account.userId, account.deviceId, requestId);
  assert.equal(videos.length, 1);
  assert.equal(videos[0]?.title, 'My video');
  assert.equal(videos[0]?.downloadUrl, 'https://v16-webapp-prime.tiktok.com/video/1?sig=temporary');
  const grant = verifyTikTokDownloadGrant(videos[0]?.grant, secret);
  assert.equal(grant.uid, account.userId);
  assert.equal(grant.did, account.deviceId);
  assert.equal(
    grant.urlHash,
    createHash('sha256').update(videos[0]!.downloadUrl).digest('hex'),
  );
  assert.ok(grant.exp > Math.floor(Date.now() / 1000));
  assert.equal(fetchCalls.length, 5);
});

test('TikTok download grants are bound to account, device, URL, and expiry', () => {
  const url = 'https://v16-webapp-prime.tiktok.com/video/1?sig=temporary';
  const token = signTikTokDownloadGrant(url, 'user-1', 'device-1', secret, 60);
  const grant = verifyTikTokDownloadGrant(token, secret);
  assert.equal(grant.uid, 'user-1');
  assert.equal(grant.did, 'device-1');
  assert.notEqual(grant.urlHash, createHash('sha256').update(`${url}x`).digest('hex'));
  assert.throws(() => verifyTikTokDownloadGrant(token, secret, (grant.exp + 1) * 1000));
});
