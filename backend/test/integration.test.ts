import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { SpawnOptions } from 'node:child_process';

import { loadConfig } from '../src/config.ts';

const fixtures = fileURLToPath(new URL('./fixtures/', import.meta.url));
const ytdlp = join(fixtures, 'fake-ytdlp.mjs');
const ffmpeg = join(fixtures, 'fake-ffmpeg.mjs');
chmodSync(ytdlp, 0o755);
chmodSync(ffmpeg, 0o755);

if (process.platform === 'win32') {
  const originalSpawn = childProcess.spawn;
  childProcess.spawn = ((command: string, args: readonly string[] = [], options?: SpawnOptions) => {
    if (command.toLowerCase().endsWith('.mjs')) {
      return originalSpawn(process.execPath, [command, ...args], options);
    }
    return originalSpawn(command, [...args], options);
  }) as typeof childProcess.spawn;
  syncBuiltinESMExports();
}

const { createApp } = await import('../src/server.ts');

const logFile = join(mkdtempSync(join(tmpdir(), 'saveclip-')), 'ffmpeg.log');
process.env.FAKE_FFMPEG_LOG = logFile;

let server;
let base;
const servers = [];

function start(overrides = {}) {
  const config = {
    ...loadConfig({
      APP_SECRET: 'test-secret-test-secret-test-secret-1234',
      YTDLP_BIN: ytdlp,
      FFMPEG_BIN: ffmpeg,
      RATE_PER_MINUTE: '1000',
      RESOLVE_TIMEOUT_MS: '1500',
    }),
    ...overrides,
  };
  server = createApp(config);
  servers.push(server);
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () => {
      base = `http://127.0.0.1:${server.address().port}`;
      config.publicUrl = base; // el servidor usa este objeto por referencia
      resolve(config);
    }),
  );
}

const post = (body, headers = { 'content-type': 'application/json' }) =>
  fetch(`${base}/resolve`, {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

before(() => start());
after(() =>
  servers.forEach((s) => {
    s.closeAllConnections();
    s.close();
  }),
);

test('GET /health', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
});

test('POST /resolve (YouTube): devuelve 360p a 4K, sin storyboards ni HLS', async () => {
  const res = await post({ url: 'https://www.youtube.com/watch?v=abc123' });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.platform, 'youtube');
  const videoFormats = data.formats.filter((f) => f.mediaType === 'video');
  const audioFormats = data.formats.filter((f) => f.mediaType === 'audio');
  assert.deepEqual(
    videoFormats.map((f) => f.quality),
    ['4K', '1080p', '720p', '480p', '360p'],
  );
  assert.equal(audioFormats.length, 6);
  assert.ok(videoFormats.every((f) => f.mode === 'proxy' && f.url.startsWith(`${base}/download?t=`)));
  assert.ok(videoFormats.every((f) => f.hasAudio === true));
  assert.equal(videoFormats.find((f) => f.height === 1080).mime, 'video/mp4');
  assert.ok(audioFormats.every((f) => f.mode === 'proxy' && f.hasAudio === true));
});

test('POST /resolve (TikTok): un solo archivo con audio, por proxy por exigir cabeceras', async () => {
  const data = await (await post({ url: 'https://www.tiktok.com/@a/video/7300' })).json();
  const videoFormats = data.formats.filter((f) => f.mediaType === 'video');
  const audioFormats = data.formats.filter((f) => f.mediaType === 'audio');
  assert.equal(videoFormats.length, 1);
  assert.equal(videoFormats[0].quality, '1080p'); // 576×1024 vertical ≈ 1024 -> estándar 1080
  assert.equal(videoFormats[0].mode, 'proxy');
  assert.equal(audioFormats.length, 6);
});

test('POST /resolve: errores tipificados', async () => {
  const cases = [
    [{ url: 'https://www.youtube.com/watch?v=private' }, 403, 'PRIVATE_CONTENT'],
    [{ url: 'https://www.youtube.com/watch?v=gone' }, 404, 'NOT_AVAILABLE'],
    [{ url: 'https://www.youtube.com/watch?v=botcheck' }, 502, 'RESOLVER_DOWN'],
    [{ url: 'https://www.youtube.com/watch?v=drm' }, 422, 'DRM_PROTECTED'],
    [{ url: 'https://evil.io/x' }, 400, 'UNSUPPORTED_PLATFORM'],
    [{ url: 'https://169.254.169.254/' }, 400, 'INVALID_URL'],
    [{ url: 123 }, 400, 'INVALID_URL'],
  ];
  for (const [body, status, code] of cases) {
    const res = await post(body);
    assert.equal(res.status, status, JSON.stringify(body));
    assert.equal((await res.json()).error.code, code);
  }
});

test('POST /resolve: tiempo agotado y cuerpo demasiado grande', async () => {
  const slow = await post({ url: 'https://www.youtube.com/watch?v=slow' });
  assert.equal(slow.status, 504);
  const big = await post(JSON.stringify({ url: 'https://youtu.be/' + 'a'.repeat(6000) }));
  assert.equal(big.status, 413);
  assert.equal((await big.json()).error.code, 'PAYLOAD_TOO_LARGE');
  const noType = await post({ url: 'https://youtu.be/abc' }, {});
  assert.equal(noType.status, 400);
});

test('GET /download: une video+audio por ffmpeg y entrega MP4 en streaming', async () => {
  const data = await (await post({ url: 'https://www.youtube.com/watch?v=abc123' })).json();
  const f1080 = data.formats.find((f) => f.height === 1080);
  const res = await fetch(f1080.url);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'video/mp4');
  const bytes = Buffer.from(await res.arrayBuffer());
  assert.equal(bytes.length, 4096);

  const calls = readFileSync(logFile, 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l));
  const args = calls[calls.length - 1];
  assert.ok(args.includes('-protocol_whitelist'));
  const inputs = args.filter((_, i) => args[i - 1] === '-i');
  assert.equal(inputs.length, 2);
  assert.ok(inputs[0].includes('avc1.640028'), 'elige el video H.264 de 1080p');
  assert.ok(inputs[1].includes('audio-m4a'), 'prefiere audio AAC');
});

test('GET /download: entrega audio MP3 con formato y bitrate firmados', async () => {
  const data = await (await post({ url: 'https://www.youtube.com/watch?v=abc123' })).json();
  const format = data.formats.find((f) => f.id === 'audio-mp3-320');
  const res = await fetch(format.url);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'audio/mpeg');
  assert.match(res.headers.get('content-disposition'), /audio\.mp3/);
  assert.equal((await res.arrayBuffer()).byteLength, 4096);
});

test('GET /download: token inválido o manipulado', async () => {
  const bad = await fetch(`${base}/download?t=basura`);
  assert.equal(bad.status, 401);
  const none = await fetch(`${base}/download`);
  assert.equal(none.status, 401);
});

test('GET /download: error de ffmpeg antes de emitir datos devuelve JSON, no un archivo roto', async () => {
  const data = await (await post({ url: 'https://www.youtube.com/watch?v=abc123' })).json();
  process.env.FAKE_FFMPEG_FAIL = '1';
  const res = await fetch(data.formats[0].url);
  delete process.env.FAKE_FFMPEG_FAIL;
  assert.equal(res.status, 502);
  assert.equal((await res.json()).error.code, 'RESOLVER_DOWN');
});

test('rutas desconocidas y límite por IP', async () => {
  assert.equal((await fetch(`${base}/admin`)).status, 404);
  assert.equal((await fetch(`${base}/resolve`)).status, 404); // GET no permitido

  const limited = await start({ ratePerMinute: 3 });
  assert.ok(limited);
  const results = [];
  for (let i = 0; i < 5; i += 1) results.push((await post({ url: 'https://evil.io/x' })).status);
  assert.deepEqual(results.slice(0, 3), [400, 400, 400]);
  assert.deepEqual(results.slice(3), [429, 429]);
  assert.ok(existsSync(logFile));
});
