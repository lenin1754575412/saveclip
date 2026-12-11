/** Errores tipificados. Los códigos coinciden con los de la app (src/core/api/errors.ts). */
const STATUS = {
  INVALID_URL: 400,
  UNSUPPORTED_PLATFORM: 400,
  INVALID_TOKEN: 401,
  UNAUTHORIZED: 401,
  ACCOUNT_SUSPENDED: 403,
  PLAN_REQUIRED: 403,
  PRIVATE_CONTENT: 403,
  NOT_AVAILABLE: 404,
  PAYLOAD_TOO_LARGE: 413,
  DRM_PROTECTED: 422,
  RATE_LIMITED: 429,
  RESOLVER_DOWN: 502,
  INVALID_RESPONSE: 502,
  TIMEOUT: 504,
};

const MESSAGES = {
  INVALID_URL: 'Enlace inválido.',
  UNSUPPORTED_PLATFORM: 'Plataforma no soportada.',
  INVALID_TOKEN: 'Token inválido o vencido.',
  UNAUTHORIZED: 'Registra el dispositivo para continuar.',
  ACCOUNT_SUSPENDED: 'Esta cuenta está suspendida.',
  PLAN_REQUIRED: 'Esta plataforma o calidad requiere el plan Premium.',
  PRIVATE_CONTENT: 'Contenido privado o que requiere iniciar sesión.',
  NOT_AVAILABLE: 'Video no disponible.',
  PAYLOAD_TOO_LARGE: 'Solicitud demasiado grande.',
  DRM_PROTECTED: 'Contenido protegido con DRM.',
  RATE_LIMITED: 'Demasiadas solicitudes.',
  RESOLVER_DOWN: 'El extractor no pudo procesar el video ahora.',
  INVALID_RESPONSE: 'TikTok devolvió una respuesta inválida.',
  TIMEOUT: 'Tiempo de espera agotado.',
};

export type ApiErrorCode = keyof typeof STATUS;

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, message?: string) {
    super(message ?? MESSAGES[code] ?? 'Error.');
    this.name = 'ApiError';
    this.code = STATUS[code] ? code : 'RESOLVER_DOWN';
    this.status = STATUS[this.code];
  }
}

/**
 * Traduce la salida de error de yt-dlp a un código tipificado.
 * El orden importa: "confirma que no eres un bot" es un bloqueo al SERVIDOR, no contenido privado.
 */
export function mapYtdlpError(stderr: unknown = '') {
  const s = String(stderr);
  if (/not a bot|confirm you.?re not a bot/i.test(s)) return new ApiError('RESOLVER_DOWN', 'La plataforma bloqueó al servidor temporalmente.');
  if (/drm|widevine|protected by/i.test(s)) return new ApiError('DRM_PROTECTED');
  if (/HTTP Error 429|too many requests|rate.?limit/i.test(s) && !/login/i.test(s)) return new ApiError('RATE_LIMITED');
  if (/private video|this video is private|login required|sign in|log in|members.?only|age.?restricted|cookies/i.test(s)) return new ApiError('PRIVATE_CONTENT');
  if (/video unavailable|not available|has been removed|been deleted|HTTP Error 404|no video formats|unsupported url|does not exist/i.test(s)) return new ApiError('NOT_AVAILABLE');
  if (/timed out|timeout/i.test(s)) return new ApiError('TIMEOUT');
  return new ApiError('RESOLVER_DOWN');
}
