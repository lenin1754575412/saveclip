import { Pressable, View } from 'react-native';

import { platformLabel } from '@/core/config/platforms';
import { DownloadThumb } from '@/features/downloads/components/DownloadThumb';
import { Icon, Text, VideoFrameThumbnail } from '@/shared/components';
import { formatBytes, formatDuration } from '@/shared/utils/format';

/** Elemento de descargas recientes en modo cuadrícula o lista. */
export function RecentCard({ entry, onPress, view = 'grid' }) {
  const isGrid = view === 'grid';
  const duration = formatDuration(entry.duration);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${entry.title}, ${platformLabel(entry.platform)}`}
      onPress={() => onPress(entry)}
      className={isGrid ? 'w-full gap-2 active:opacity-80' : 'w-full flex-row items-center gap-3 active:opacity-80'}
    >
      <View
        className="overflow-hidden rounded-2xl"
        style={{ width: isGrid ? '100%' : 84, height: isGrid ? 124 : 72 }}
      >
        <DownloadThumb
          uri={entry.thumbnail}
          platform={entry.platform}
          icon={entry.mediaType === 'audio' ? 'audiotrack' : 'movie'}
          size={isGrid ? 176 : 84}
          radius={16}
          style={{ width: '100%', height: '100%' }}
        />
        {entry.mediaType !== 'audio' && !entry.thumbnail && entry.filePath ? (
          <VideoFrameThumbnail
            uri={entry.filePath}
            style={{ position: 'absolute', width: '100%', height: '100%' }}
          />
        ) : null}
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
      <View className={isGrid ? 'gap-1' : 'flex-1 gap-1'}>
        <Text variant="heading" className="text-[13px]" numberOfLines={isGrid ? 2 : 1}>
          {entry.title}
        </Text>
        <View className="flex-row items-center justify-between">
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {platformLabel(entry.platform)}
          </Text>
          <Text variant="caption" tone="muted" className="font-label text-[11px]">
            {formatBytes(entry.sizeBytes)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
