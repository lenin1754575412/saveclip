import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Icon } from '@/shared/components';

/** Casilla de la grilla: imagen real o ficha de video con ícono de reproducción. */
export function StatusTile({ item, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.type === 'video' ? 'Ver video' : 'Ver imagen'}
      onPress={() => onPress(item)}
      className="aspect-[3/4] w-[32%] overflow-hidden rounded-2xl bg-surface-alt active:opacity-80 dark:bg-surface-alt-dark"
    >
      {item.type === 'image' ? (
        <Image source={{ uri: item.uri }} style={{ flex: 1 }} contentFit="cover" recyclingKey={item.id} />
      ) : (
        <View className="flex-1 items-center justify-center bg-neutral-800">
          <Icon name="play-circle-filled" size={40} color="rgba(255,255,255,0.85)" />
        </View>
      )}
      {item.type === 'video' ? (
        <View className="absolute bottom-1.5 left-1.5 rounded-md bg-black/60 px-1.5 py-0.5">
          <Icon name="videocam" size={14} color="#FFFFFF" />
        </View>
      ) : null}
    </Pressable>
  );
}
