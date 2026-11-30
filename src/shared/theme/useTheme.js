import { useColorScheme } from 'nativewind';

import { darkTheme, lightTheme } from './tokens';

/** Devuelve el esquema activo y los colores crudos para usar fuera de className. */
export function useTheme() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  return { isDark, colors: isDark ? darkTheme : lightTheme };
}
