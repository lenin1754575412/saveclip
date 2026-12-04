import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { GestureResponderEvent } from 'react-native';
import { ActivityIndicator, Pressable } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import type { IconName } from '@/shared/components/Icon';
import { Text } from '@/shared/components/Text';
import { brandGradient } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

const INK = '#1A0508';

/** Botón principal con degradado de marca (rojo -> naranja). */
type GradientButtonProps = {
  label: string;
  icon?: IconName;
  onPress?: (event: GestureResponderEvent) => void;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
};

export function GradientButton({ label, icon, onPress, loading = false, disabled = false, className }: GradientButtonProps) {
  const inactive = disabled || loading;

  const handlePress = (event) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress?.(event);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={handlePress}
      className={cn('overflow-hidden rounded-2xl active:opacity-90', inactive && 'opacity-60', className)}
    >
      <LinearGradient
        colors={brandGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{
          height: 56,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        {loading ? (
          <ActivityIndicator size="small" color={INK} />
        ) : icon ? (
          <Icon name={icon} size={22} color={INK} />
        ) : null}
        <Text variant="label" className="text-base text-neutral-950 dark:text-neutral-950">
          {label}
        </Text>
      </LinearGradient>
    </Pressable>
  );
}
