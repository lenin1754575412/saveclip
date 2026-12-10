import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import { useTheme } from '@/shared/theme';

/** Ícono Material. Si no se pasa `color`, usa el color de texto del tema. */
type IconProps = ComponentProps<typeof MaterialIcons> & { muted?: boolean };
export type IconName = IconProps['name'];

export function Icon({ name, size = 24, color, muted = false, ...props }: IconProps) {
  const { colors } = useTheme();
  const resolved = color ?? (muted ? colors.contentMuted : colors.content);
  return <MaterialIcons name={name} size={size} color={resolved} {...props} />;
}
