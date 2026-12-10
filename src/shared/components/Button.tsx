import * as Haptics from 'expo-haptics';
import type { GestureResponderEvent } from 'react-native';
import { ActivityIndicator, Pressable } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import type { IconName } from '@/shared/components/Icon';
import { Text } from '@/shared/components/Text';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

/** Variantes del moodboard: Primary, Secondary, Inverted y Outlined. */
const VARIANTS = {
  primary: {
    container: 'bg-primary-500 dark:bg-primary-200',
    text: 'text-white dark:text-primary-900',
    icon: { light: '#FFFFFF', dark: '#5C0B19' },
  },
  secondary: {
    container: 'bg-surface-alt dark:bg-surface-alt-dark',
    text: 'text-primary-700 dark:text-primary-200',
    icon: { light: '#C21F36', dark: '#FFB3B8' },
  },
  inverted: {
    container: 'bg-neutral-950 dark:bg-neutral-100',
    text: 'text-neutral-50 dark:text-neutral-900',
    icon: { light: '#F4F4F6', dark: '#15161A' },
  },
  outlined: {
    container: 'border border-primary-500 dark:border-primary-200 bg-transparent',
    text: 'text-primary-600 dark:text-primary-200',
    icon: { light: '#E03447', dark: '#FFB3B8' },
  },
};

const SIZES = {
  sm: { container: 'h-10 px-4', icon: 18 },
  md: { container: 'h-12 px-5', icon: 20 },
  lg: { container: 'h-14 px-6', icon: 22 },
};

type ButtonProps = {
  label: string;
  onPress?: (event: GestureResponderEvent) => void;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
  accessibilityLabel?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  className,
  accessibilityLabel,
}: ButtonProps) {
  const { isDark } = useTheme();
  const v = VARIANTS[variant];
  const s = SIZES[size];
  const inactive = disabled || loading;

  const handlePress = (event) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.(event);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={handlePress}
      className={cn(
        'min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl active:opacity-80',
        s.container,
        v.container,
        fullWidth && 'w-full',
        inactive && 'opacity-50',
        className,
      )}
    >
      {loading ? (
        <ActivityIndicator size="small" color={isDark ? v.icon.dark : v.icon.light} />
      ) : icon ? (
        <Icon name={icon} size={s.icon} color={isDark ? v.icon.dark : v.icon.light} />
      ) : null}
      <Text variant="label" className={cn('text-base', v.text)}>
        {label}
      </Text>
    </Pressable>
  );
}
