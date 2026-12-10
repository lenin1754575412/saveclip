import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card } from '@/shared/components/Card';
import { Header } from '@/shared/components/Header';
import { Icon } from '@/shared/components/Icon';
import type { IconName } from '@/shared/components/Icon';
import { Screen } from '@/shared/components/Screen';
import { Text } from '@/shared/components/Text';
import { useTheme } from '@/shared/theme';
import { t } from '@/shared/strings';

/** Pantalla provisional de la Fase 1. Se sustituye por la UI real en las siguientes fases. */
type ScreenPlaceholderProps = {
  title: string;
  description: string;
  icon?: IconName;
  showBack?: boolean;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  children?: ReactNode;
};

export function ScreenPlaceholder({
  title,
  description,
  icon = 'construction',
  showBack = false,
  edges = ['top'],
  children,
}: ScreenPlaceholderProps) {
  const { colors } = useTheme();

  return (
    <Screen edges={edges}>
      <Header title={title} subtitle={description} showBack={showBack} />
      <Card className="items-center gap-3 py-10">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-900">
          <Icon name={icon} size={30} color={colors.accent} />
        </View>
        <Text variant="heading">{title}</Text>
        <Text tone="muted" className="text-center">
          {t('common.comingSoon')}
        </Text>
      </Card>
      {children}
    </Screen>
  );
}
