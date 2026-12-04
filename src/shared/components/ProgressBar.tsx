import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';

import { brandGradient } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

const FILL = {
  primary: 'bg-primary-200',
  secondary: 'bg-secondary-200',
  tertiary: 'bg-tertiary-200',
};

type ProgressBarProps = {
  value?: number;
  tone?: keyof typeof FILL | 'brand';
  className?: string;
};

/** Barra de progreso. `value` entre 0 y 1. `tone="brand"` usa el degradado de marca. */
export function ProgressBar({ value = 0, tone = 'primary', className }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(1, value)) * 100;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      className={cn(
        'h-2 w-full overflow-hidden rounded-full bg-surface-alt dark:bg-surface-alt-dark',
        className,
      )}
    >
      {tone === 'brand' ? (
        <LinearGradient
          colors={brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ width: `${pct}%`, height: '100%', borderRadius: 999 }}
        />
      ) : (
        <View style={{ width: `${pct}%` }} className={cn('h-full rounded-full', FILL[tone])} />
      )}
    </View>
  );
}
