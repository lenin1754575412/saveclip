import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, Icon, Screen, Text } from '@/shared/components';
import { useTheme } from '@/shared/theme';
import { t } from '@/shared/strings';

import { useOnboardingStore } from '../store/onboarding.store';

/** Fase 1: pantalla mínima que valida el guard de primera vez. Los 3 slides llegan en la fase 3. */
export function OnboardingScreen() {
  const router = useRouter();
  const complete = useOnboardingStore((s) => s.complete);
  const { colors } = useTheme();

  const start = () => {
    complete();
    router.replace('/explore');
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View className="flex-1 items-center justify-center gap-4">
        <View className="h-24 w-24 items-center justify-center rounded-full bg-primary-500 dark:bg-primary-200">
          <Icon name="download" size={44} color={colors.onPrimary} />
        </View>
        <Text variant="title" className="text-center">
          {t('onboarding.title')}
        </Text>
        <Text tone="muted" className="text-center">
          {t('onboarding.subtitle')}
        </Text>
        <Card className="mt-4">
          <Text variant="caption" tone="muted" className="text-center">
            {t('onboarding.legal')}
          </Text>
        </Card>
      </View>
      <Button label={t('onboarding.start')} onPress={start} fullWidth className="mb-4" />
    </Screen>
  );
}
