/**
 * Errores tipificados de toda la app. Cada código tiene un mensaje claro y accionable en español.
 * Archivo puro (sin imports de React Native).
 */
export const ErrorCode = Object.freeze({
  INVALID_URL: 'INVALID_URL',
  UNSUPPORTED_PLATFORM: 'UNSUPPORTED_PLATFORM',
  UNAUTHORIZED: 'UNAUTHORIZED',
  PLAN_REQUIRED: 'PLAN_REQUIRED',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  PRIVATE_CONTENT: 'PRIVATE_CONTENT',
  DRM_PROTECTED: 'DRM_PROTECTED',
  UNSUPPORTED_STREAM: 'UNSUPPORTED_STREAM',
  NOT_AVAILABLE: 'NOT_AVAILABLE',
  RATE_LIMITED: 'RATE_LIMITED',
  RESOLVER_DOWN: 'RESOLVER_DOWN',
  TIMEOUT: 'TIMEOUT',
  NO_NETWORK: 'NO_NETWORK',
  NO_SPACE: 'NO_SPACE',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  CANCELLED: 'CANCELLED',
  UNKNOWN: 'UNKNOWN',
});

const MESSAGES = {
  INVALID_URL: 'El enlace no es válido. Revisa que empiece con https://',
  UNSUPPORTED_PLATFORM:
    'Esta plataforma no está soportada. Usa YouTube, TikTok, Instagram o Facebook.',
  UNAUTHORIZED: 'No se pudo registrar este dispositivo con el servicio.',
  PLAN_REQUIRED: 'Esta plataforma o calidad está disponible en el plan Premium.',
  ACCOUNT_SUSPENDED: 'Esta cuenta está suspendida. Contacta con soporte.',
  PRIVATE_CONTENT:
    'Este contenido es privado o requiere iniciar sesión. Solo se pueden guardar videos públicos.',
  DRM_PROTECTED: 'Este video está protegido y no se puede descargar.',
  UNSUPPORTED_STREAM: 'Este video usa un formato de transmisión que no se puede guardar.',
  NOT_AVAILABLE: 'El video no está disponible o el enlace expiró. Inténtalo de nuevo.',
  RATE_LIMITED: 'Demasiadas solicitudes seguidas. Espera un momento e inténtalo otra vez.',
  RESOLVER_DOWN: 'El servicio de descarga no responde ahora. Inténtalo en unos minutos.',
  TIMEOUT: 'La solicitud tardó demasiado. Inténtalo de nuevo.',
  NO_NETWORK: 'Sin conexión a internet. Revisa tu red e inténtalo de nuevo.',
  NO_SPACE: 'No hay espacio suficiente en el teléfono. Libera espacio e inténtalo de nuevo.',
  FILE_TOO_LARGE: 'El archivo supera el tamaño máximo permitido. Elige una calidad menor.',
  PERMISSION_DENIED: 'Falta el permiso para guardar en la galería. Actívalo para continuar.',
  INVALID_RESPONSE: 'El servicio devolvió una respuesta inesperada. Inténtalo más tarde.',
  CANCELLED: 'Descarga cancelada.',
  UNKNOWN: 'Ocurrió un error inesperado. Inténtalo de nuevo.',
};

/** Errores transitorios: tiene sentido reintentarlos con backoff. */
export type AppErrorCode = keyof typeof ErrorCode;
const RETRYABLE: ReadonlySet<AppErrorCode> = new Set([
  ErrorCode.NO_NETWORK,
  ErrorCode.RESOLVER_DOWN,
  ErrorCode.TIMEOUT,
]);

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly retryable: boolean;
  readonly retryAfterMs?: number;

  constructor(
    code: AppErrorCode,
    message?: string,
    { cause, retryAfterMs }: { cause?: unknown; retryAfterMs?: number } = {},
  ) {
    super(message ?? MESSAGES[code] ?? MESSAGES.UNKNOWN);
    this.name = 'AppError';
    this.code = ErrorCode[code] ? code : ErrorCode.UNKNOWN;
    this.retryable = RETRYABLE.has(this.code);
    this.retryAfterMs = retryAfterMs;
    if (cause !== undefined) this.cause = cause;
  }
}

export const userMessage = (code) => MESSAGES[code] ?? MESSAGES.UNKNOWN;

/** Convierte cualquier error (axios, FileSystem, etc.) en un AppError con código tipificado. */
export function toAppError(error: unknown) {
  if (error instanceof AppError) return error;
  const message =
    error && typeof error === 'object' && 'message' in error ? error.message : error;
  const text = String(message ?? '');
  if (/ENOSPC|No space left|not enough space/i.test(text)) return new AppError('NO_SPACE', undefined, { cause: error });
  if (/Network request failed|ENOTFOUND|ECONNRESET|ECONNREFUSED|UnknownHost|offline|java\.net|SocketException/i.test(text))
    return new AppError('NO_NETWORK', undefined, { cause: error });
  if (/timeout|timed out/i.test(text)) return new AppError('TIMEOUT', undefined, { cause: error });
  return new AppError('UNKNOWN', undefined, { cause: error });
}
