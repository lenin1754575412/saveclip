import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { Icon } from '@/shared/components/Icon';
import type { IconName } from '@/shared/components/Icon';
import { Text } from '@/shared/components/Text';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

/** Estado vacío o de error: ícono + texto + acción opcional. */
type EmptyStateProps = {
  icon?: IconName;
  title: string;
  description?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'muted' | 'error';
  className?: string;
};

export function EmptyState({ icon = 'inbox', title, description, actionLabel, onAction, tone = 'muted', className }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View className={cn('items-center gap-3 px-6 py-10', className)}>
      <View className="h-16 w-16 items-center justify-center rounded-full bg-surface-alt dark:bg-surface-alt-dark">
        <Icon name={icon} size={30} color={tone === 'error' ? '#FF6B6B' : colors.contentMuted} />
      </View>
      <Text variant="heading" className="text-center">
        {title}
      </Text>
      {description ? (
        <Text tone="muted" className="text-center">
          {description}
        </Text>
      ) : null}
      {actionLabel ? <Button label={actionLabel} onPress={onAction} variant="secondary" className="mt-2" /> : null}
    </View>
  );
}
