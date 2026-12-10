import * as Haptics from 'expo-haptics';
import type { GestureResponderEvent } from 'react-native';
import { Pressable } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import type { IconName } from '@/shared/components/Icon';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

/** Botones circulares del moodboard (primario, secundario, terciario, error). */
const TONES = {
  primary: { bg: 'bg-primary-200', icon: '#5C0B19' },
  secondary: { bg: 'bg-secondary-200', icon: '#4A2E00' },
  tertiary: { bg: 'bg-tertiary-200', icon: '#222734' },
  danger: { bg: 'bg-primary-200', icon: '#8F1327' },
  ghost: { bg: 'bg-transparent', icon: null },
};

type IconButtonProps = {
  icon: IconName;
  onPress?: (event: GestureResponderEvent) => void;
  tone?: keyof typeof TONES;
  size?: number;
  accessibilityLabel: string;
  className?: string;
};

export function IconButton({
  icon,
  onPress,
  tone = 'primary',
  size = 44,
  accessibilityLabel,
  className,
}: IconButtonProps) {
  const { colors } = useTheme();
  const t = TONES[tone];

  const handlePress = (event) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.(event);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={handlePress}
      style={{ width: size, height: size, minWidth: 44, minHeight: 44 }}
      className={cn('items-center justify-center rounded-full active:opacity-80', t.bg, className)}
    >
      <Icon name={icon} size={size * 0.5} color={t.icon ?? colors.content} />
    </Pressable>
  );
}
