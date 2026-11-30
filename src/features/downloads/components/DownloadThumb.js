import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { Text } from '@/shared/components/Text';

const GRADIENTS = {
  youtube: ['#1B1F3A', '#E03447'],
  tiktok: ['#FF7A45', '#7B2FF7'],
  instagram: ['#3A2A20', '#C2571F'],
  facebook: ['#16284F', '#1877F2'],
  whatsapp: ['#0B3B2E', '#25D366'],
};

/** Miniatura: imagen real si existe; si no, un degradado por plataforma con ícono. */
export function DownloadThumb({ uri, platform, colors, badge, size = 72, radius = 12, icon = 'movie', style }) {
  const gradient = colors ?? GRADIENTS[platform] ?? ['#2B2C31', '#555C70'];
  return (
    <View style={[{ width: size, height: size, borderRadius: radius, overflow: 'hidden' }, style]}>
      {uri ? (
        <Image source={{ uri }} style={{ flex: 1 }} contentFit="cover" transition={150} />
      ) : (
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name={icon} size={Math.max(20, size * 0.3)} color="rgba(255,255,255,0.7)" />
        </LinearGradient>
      )}
      {badge ? (
        <View className="absolute left-1 top-1 rounded-md bg-primary-500 px-1.5 py-0.5">
          <Text variant="caption" className="font-label-bold text-[10px] text-white dark:text-white">
            {badge}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
