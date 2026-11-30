import { MaterialIcons } from '@expo/vector-icons';

import { useTheme } from '@/shared/theme';

/** Ícono Material. Si no se pasa `color`, usa el color de texto del tema. */
export function Icon({ name, size = 24, color, muted = false, ...props }) {
  const { colors } = useTheme();
  const resolved = color ?? (muted ? colors.contentMuted : colors.content);
  return <MaterialIcons name={name} size={size} color={resolved} {...props} />;
}
