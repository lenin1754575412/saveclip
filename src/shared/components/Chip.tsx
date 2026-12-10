import * as Haptics from 'expo-haptics';
import type { GestureResponderEvent } from 'react-native';
import { Pressable } from 'react-native';

import { Text } from '@/shared/components/Text';
import { cn } from '@/shared/utils/cn';

/** Selector compacto (filtros, calidades, tema). */
type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
  className?: string;
};

export function Chip({ label, selected = false, onPress, className }: ChipProps) {
  const handlePress = (event) => {
    Haptics.selectionAsync();
    onPress?.(event);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={handlePress}
      className={cn(
        'min-h-[44px] items-center justify-center rounded-full border px-4',
        selected
          ? 'border-transparent bg-primary-500 dark:bg-primary-200'
          : 'border-outline bg-transparent dark:border-outline-dark',
        className,
      )}
    >
      <Text
        variant="label"
        tone={selected ? 'onPrimary' : 'default'}
      >
        {label}
      </Text>
    </Pressable>
  );
}
