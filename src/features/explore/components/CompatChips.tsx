import { useRouter } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';

import { SectionLabel, Text } from '@/shared/components';
import { t } from '@/shared/strings';

/** Accesos directos al navegador interno de cada plataforma. */
const ITEMS = [
  { label: 'TikTok', platform: 'tiktok', color: '#FF4757' },
  { label: 'Reels', platform: 'instagram', color: '#E1306C' },
  { label: 'Shorts', platform: 'youtube', color: '#FF0033' },
  { label: 'FB Video', platform: 'facebook', color: '#1877F2' },
];

export function CompatChips() {
  const router = useRouter();

  return (
    <View className="gap-3">
      <SectionLabel label={t('explore.compat')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
        {ITEMS.map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            accessibilityLabel={`${t('browser.title')} ${item.label}`}
            onPress={() => router.push(`/browser/${item.platform}`)}
            className="min-h-[44px] flex-row items-center gap-2 rounded-full border border-outline bg-surface px-4 active:opacity-80 dark:border-outline-dark dark:bg-surface-dark"
          >
            <View style={{ backgroundColor: item.color }} className="h-2 w-2 rounded-full" />
            <Text variant="label" className="text-xs">
              {item.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
