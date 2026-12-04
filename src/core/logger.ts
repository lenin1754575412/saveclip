/**
 * Logger con niveles. En producción solo `warn` y `error`, y NUNCA se debe pasar URLs ni datos
 * del usuario (registrar códigos de error y contadores, no contenido).
 */
const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const MIN_LEVEL = __DEV__ ? LEVELS.debug : LEVELS.warn;

const emit = (level) => (...args) => {
  if (LEVELS[level] >= MIN_LEVEL) console[level === 'debug' ? 'log' : level](`[${level}]`, ...args);
};

export const logger = {
  debug: emit('debug'),
  info: emit('info'),
  warn: emit('warn'),
  error: emit('error'),
};
