import { useRouter } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';

import { env } from '@/core/config/env';
import { ActiveDownloadCard, DownloadFlowModals, useDownloadFlow, useQueueStore } from '@/features/downloads';
import { RecentCard, useHistoryStore } from '@/features/history';
import { Screen, SectionLabel, Text } from '@/shared/components';

import { AppHeader } from '../components/AppHeader';
import { CompatChips } from '../components/CompatChips';
import { EngineStatus } from '../components/EngineStatus';
import { LinkInputCard } from '../components/LinkInputCard';

/** Inicio: enlace manual, accesos al navegador, cola activa y descargas recientes. */
export function ExploreScreen() {
  const router = useRouter();
  const queue = useQueueStore((s) => s.items);
  const entries = useHistoryStore((s) => s.entries);
  const recent = entries.filter((e) => e.status === 'completed').slice(0, 10);
  const { begin, modalProps } = useDownloadFlow();

  return (
    <Screen scroll>
      <AppHeader />

      <View className="gap-5">
        <EngineStatus mock={env.provider === 'mock'} />
        <LinkInputCard onSubmit={({ url, platform }) => begin({ url, platform })} />
        <CompatChips />

        {queue.map((item, index) => (
          <ActiveDownloadCard key={item.id} item={item} position={index + 1} total={queue.length} />
        ))}

        {recent.length > 0 ? (
          <View className="gap-3">
            <SectionLabel
              label="Descargas recientes"
              right={
                <Pressable accessibilityRole="link" accessibilityLabel="Ver todo" onPress={() => router.push('/downloads')} className="min-h-[44px] justify-center">
                  <Text variant="label" className="text-xs text-primary-500 dark:text-primary-500">
                    Ver todo →
                  </Text>
                </Pressable>
              }
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3">
              {recent.map((entry) => (
                <RecentCard key={entry.id} entry={entry} onPress={(e) => router.push(`/player/${e.id}`)} />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </View>

      <DownloadFlowModals {...modalProps} />
    </Screen>
  );
}
