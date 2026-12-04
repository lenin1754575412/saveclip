import { Pressable, View } from 'react-native';

import { platformLabel } from '@/core/config/platforms';
import { DownloadThumb } from '@/features/downloads/components/DownloadThumb';
import { Icon, Text } from '@/shared/components';
import { formatBytes, formatDuration } from '@/shared/utils/format';

/** Tarjeta compacta para el carrusel de "Descargas recientes". */
export function RecentCard({ entry, onPress }) {
  const duration = formatDuration(entry.duration);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${entry.title}, ${platformLabel(entry.platform)}`}
      onPress={() => onPress(entry)}
      className="w-44 gap-2 active:opacity-80"
    >
      <View>
        <DownloadThumb uri={entry.thumbnail} platform={entry.platform} size={176} radius={16} style={{ width: '100%', height: 112 }} />
        <View className="absolute right-2 top-2 h-7 w-7 items-center justify-center rounded-full bg-primary-500">
          <Icon name="play-arrow" size={18} color="#FFFFFF" />
        </View>
        {duration ? (
          <View className="absolute bottom-2 left-2 rounded-md bg-black/60 px-1.5 py-0.5">
            <Text variant="caption" className="text-[10px] text-white dark:text-white">
              {duration}
            </Text>
          </View>
        ) : null}
      </View>
      <Text variant="heading" className="text-[13px]" numberOfLines={1}>
        {entry.title}
      </Text>
      <View className="flex-row items-center justify-between">
        <Text variant="caption" tone="muted">
          {platformLabel(entry.platform)}
        </Text>
        <Text variant="caption" tone="muted" className="font-label text-[11px]">
          {formatBytes(entry.sizeBytes)}
        </Text>
      </View>
    </Pressable>
  );
}
