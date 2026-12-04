import { spawn } from 'node:child_process';
import type { ServerResponse } from 'node:http';

import { ApiError } from './errors.ts';
import { isSafeMediaUrl } from './allowlist.ts';
import type { BackendConfig, StreamSelection } from './types.ts';

const HEADER_ALLOW = new Set([
  'user-agent',
  'referer',
  'accept',
  'accept-language',
  'origin',
  'cookie',
]);

/** Cabeceras que yt-dlp indicó para el CDN, filtradas y sin saltos de línea (evita inyección). */
function headerBlock(headers: Record<string, string> = {}) {
  return Object.entries(headers)
    .filter(([k]) => HEADER_ALLOW.has(k.toLowerCase()))
    .map(([k, v]) => `${k}: ${String(v).replace(/[\r\n]+/g, ' ')}\r\n`)
    .join('');
}

/**
 * Argumentos de ffmpeg: une video (+ audio) y lo emite como MP4 fragmentado por stdout.
 * El video se copia sin recodificar. El audio se copia solo si ya es AAC; si es Opus u otro códec
 * (o desconocido) se recodifica a AAC, porque Opus dentro de MP4 no suena en la galería de Android.
 */
export function buildFfmpegArgs(
  { video, audio }: StreamSelection,
  { maxBytes }: { maxBytes: number },
) {
  const args = [
    '-nostdin',
    '-hide_banner',
    '-loglevel',
    'error',
    '-threads',
    '1',
    '-protocol_whitelist',
    'https,tls,tcp',
  ];
  const formats = audio ? [video, audio] : [video];
  for (const f of formats) {
    const headers = headerBlock(f.http_headers);
    args.push('-reconnect', '1', '-reconnect_streamed', '1', '-reconnect_delay_max', '5');
    if (headers) args.push('-headers', headers);
    args.push('-i', f.url);
  }
  if (audio) args.push('-map', '0:v:0', '-map', '1:a:0');
  else args.push('-map', '0:v:0', '-map', '0:a?');

  const audioCodec = (audio ?? video).acodec ?? '';
  const audioArgs = /^(mp4a|aac)/i.test(audioCodec)
    ? ['-c:a', 'copy']
    : ['-c:a', 'aac', '-b:a', '192k'];
  args.push(
    '-c:v',
    'copy',
    ...audioArgs,
    '-strict',
    '-2',
    '-fs',
    String(maxBytes),
    '-movflags',
    'frag_keyframe+empty_moov+default_base_moof',
    '-f',
    'mp4',
    'pipe:1',
  );
  return args;
}

/**
 * Envía la respuesta en streaming. No se escribe nada en disco. Espera el primer fragmento antes de
 * responder 200, para poder devolver un error JSON si ffmpeg falla al arrancar.
 */
export function streamMerged(
  res: ServerResponse,
  selection: StreamSelection,
  {
    config,
    sizeEstimate,
    onFinish,
  }: { config: BackendConfig; sizeEstimate: number | null; onFinish: () => void },
) {
  const formats = selection.audio ? [selection.video, selection.audio] : [selection.video];
  for (const f of formats) {
    if (!isSafeMediaUrl(f.url)) {
      onFinish();
      throw new ApiError('RESOLVER_DOWN');
    }
  }
  const ff = spawn(
    config.ffmpegBin,
    buildFfmpegArgs(selection, { maxBytes: config.maxFileBytes }),
    { stdio: ['ignore', 'pipe', 'pipe'], shell: false },
  );
  let started = false;
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    onFinish();
  };
  const timer = setTimeout(() => ff.kill('SIGKILL'), config.streamTimeoutMs);

  const fail = (error: ApiError) => {
    if (!started && !res.headersSent) {
      res.writeHead(error.status ?? 502, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      });
      res.end(
        JSON.stringify({ error: { code: error.code ?? 'RESOLVER_DOWN', message: error.message } }),
      );
    } else {
      res.destroy();
    }
    done();
  };

  ff.once('error', () => fail(new ApiError('RESOLVER_DOWN', 'No se pudo ejecutar ffmpeg.')));
  ff.stdout.once('data', (first) => {
    started = true;
    res.writeHead(200, {
      'Content-Type': 'video/mp4',
      'Content-Disposition': 'attachment; filename="video.mp4"',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...(sizeEstimate ? { 'X-Estimated-Size': String(sizeEstimate) } : {}),
    });
    res.write(first);
    ff.stdout.pipe(res);
  });
  ff.on('close', (code) => {
    if (!started) return fail(new ApiError('RESOLVER_DOWN'));
    if (code !== 0 && !res.writableEnded) res.destroy(); // corte a mitad: la app lo verá como error y reintentará
    done();
  });
  res.on('close', () => {
    ff.kill('SIGKILL'); // el cliente canceló o se desconectó
    done();
  });
}
