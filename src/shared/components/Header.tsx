import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { IconButton } from '@/shared/components/IconButton';
import { Text } from '@/shared/components/Text';
import { t } from '@/shared/strings';
import { cn } from '@/shared/utils/cn';

/** Encabezado de pantalla. `showBack` agrega el botón volver; `right` admite cualquier nodo. */
type HeaderProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  showBack?: boolean;
  right?: ReactNode;
  className?: string;
};

export function Header({ title, subtitle, showBack = false, right, className }: HeaderProps) {
  const router = useRouter();

  return (
    <View className={cn('flex-row items-center gap-3 py-4', className)}>
      {showBack ? (
        <IconButton
          icon="arrow-back"
          tone="ghost"
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
        />
      ) : null}
      <View className="flex-1">
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="body" tone="muted" className="mt-0.5">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}
