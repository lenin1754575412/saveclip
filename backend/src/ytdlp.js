import { spawn } from 'node:child_process';

import { ApiError, mapYtdlpError } from './errors.js';

/**
 * Ejecuta un proceso SIN shell (los argumentos van como lista: no hay inyección de comandos),
 * con tope de salida y tiempo máximo.
 */
export function runCapture(bin, args, { timeoutMs, maxStdout = 20 * 1024 * 1024 }) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'], shell: false });
    let out = '';
    let err = '';
    let tooBig = false;
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs);

    child.stdout.on('data', (chunk) => {
      out += chunk;
      if (out.length > maxStdout) {
        tooBig = true;
        child.kill('SIGKILL');
      }
    });
    child.stderr.on('data', (chunk) => {
      if (err.length < 64 * 1024) err += chunk;
    });
    child.on('error', () => {
      clearTimeout(timer);
      reject(new ApiError('RESOLVER_DOWN', 'No se pudo ejecutar el extractor.'));
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      if (signal === 'SIGKILL') return reject(new ApiError(tooBig ? 'RESOLVER_DOWN' : 'TIMEOUT'));
      if (code !== 0) {
        // Solo en desarrollo: muestra la causa real de yt-dlp (en producción los logs no llevan enlaces).
        if (process.env.NODE_ENV !== 'production')
          console.error('[yt-dlp]', err.trim().split('\n').slice(-3).join(' | ').slice(0, 400));
        return reject(mapYtdlpError(err));
      }
      resolve(out);
    });
  });
}

/** Consulta yt-dlp con caché corta y deduplicación de solicitudes simultáneas al mismo enlace. */
export function createInfoProvider(config) {
  const cache = new Map(); // url -> { at, info }
  const inflight = new Map(); // url -> Promise
  let active = 0;

  async function fetchInfo(url) {
    if (active >= config.maxConcurrentResolves)
      throw new ApiError('RATE_LIMITED', 'El servidor está ocupado. Inténtalo en unos segundos.');
    active += 1;
    try {
      const out = await runCapture(
        config.ytdlpBin,
        [
          '-J',
          '--no-playlist',
          '--no-warnings',
          '--no-config',
          '--no-cache-dir',
          '--socket-timeout',
          '15',
          '--',
          url,
        ],
        { timeoutMs: config.resolveTimeoutMs },
      );
      try {
        return JSON.parse(out);
      } catch {
        throw new ApiError('RESOLVER_DOWN');
      }
    } finally {
      active -= 1;
    }
  }

  return async function getInfo(url, now = Date.now()) {
    const hit = cache.get(url);
    if (hit && now - hit.at < config.infoCacheSeconds * 1000) return hit.info;
    if (inflight.has(url)) return inflight.get(url);

    const promise = fetchInfo(url)
      .then((info) => {
        cache.set(url, { at: Date.now(), info });
        if (cache.size > 100) cache.delete(cache.keys().next().value);
        return info;
      })
      .finally(() => inflight.delete(url));
    inflight.set(url, promise);
    return promise;
  };
}
