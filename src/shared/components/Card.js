import { View } from 'react-native';

import { cn } from '@/shared/utils/cn';

/** Superficie redondeada del sistema (las "tarjetas" del moodboard). */
export function Card({ className, children, ...props }) {
  return (
    <View
      className={cn('rounded-3xl border border-outline bg-surface p-4 dark:border-outline-dark dark:bg-surface-dark', className)}
      {...props}
    >
      {children}
    </View>
  );
}
