import { es } from './es';

const dictionary = es;

/** t('tabs.explore') -> 'Explorar'. Devuelve la clave si no existe, para detectar faltantes. */
export function t(path) {
  const value = path.split('.').reduce((acc, key) => (acc ? acc[key] : undefined), dictionary);
  return typeof value === 'string' ? value : path;
}
