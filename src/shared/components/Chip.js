import * as Haptics from 'expo-haptics';
import { Pressable } from 'react-native';

import { Text } from '@/shared/components/Text';
import { cn } from '@/shared/utils/cn';

/** Selector compacto (filtros, calidades, tema). */
export function Chip({ label, selected = false, onPress, className }) {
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
