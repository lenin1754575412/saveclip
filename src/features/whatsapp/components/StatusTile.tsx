import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Icon, Text, VideoFrameThumbnail } from '@/shared/components';

/** Tarjeta de galería con miniatura, nombre del archivo y acceso a vista previa. */
export function StatusTile({ item, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.type === 'video' ? 'Ver video' : 'Ver imagen'} ${item.name}`}
      onPress={() => onPress(item)}
      className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-surface-alt active:opacity-80 dark:bg-surface-alt-dark"
    >
      {item.type === 'image' ? (
        <Image source={{ uri: item.uri }} style={{ flex: 1 }} contentFit="cover" recyclingKey={item.id} />
      ) : (
        <View className="flex-1 items-center justify-center bg-neutral-800">
          <Icon name="play-circle-filled" size={40} color="rgba(255,255,255,0.85)" />
          <VideoFrameThumbnail
            uri={item.uri}
            style={{ position: 'absolute', width: '100%', height: '100%' }}
          />
        </View>
      )}
      {item.type === 'video' ? (
        <View className="absolute inset-x-0 bottom-0 flex-row items-center gap-2 bg-black/70 px-2 py-2">
          <Icon name="videocam" size={16} color="#FFFFFF" />
          <Text className="flex-1 text-xs text-white dark:text-white" numberOfLines={1}>
            {item.name.replace(/\.[^.]+$/, '')}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
