import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, Text as RNText, View } from 'react-native';

import { Icon } from '@/shared/components';
import { brandGradient } from '@/shared/theme';
import { t } from '@/shared/strings';

/** Cabecera de marca: logo + nombre, acceso rápido y avatar. */
export function AppHeader() {
  return (
    <View className="flex-row items-center justify-between py-4">
      <View className="flex-row items-center gap-3">
        <View className="h-11 w-11 items-center justify-center rounded-xl border border-outline bg-surface dark:border-outline-dark dark:bg-surface-dark">
          <Icon name="file-download" size={22} color="#FF4757" />
        </View>
        <View>
          <RNText className="font-headline text-xl text-content dark:text-content-dark">
            Save<RNText className="text-primary-500">Clip</RNText>
          </RNText>
          <RNText className="font-label text-[10px] uppercase tracking-widest text-content-muted dark:text-content-muted-dark">
            {t('explore.headerSub')}
          </RNText>
        </View>
      </View>

      <View className="flex-row items-center gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('explore.quickAction')}
          className="h-11 w-11 items-center justify-center rounded-xl border border-outline bg-surface active:opacity-80 dark:border-outline-dark dark:bg-surface-dark"
        >
          <Icon name="bolt" size={22} color="#FFA502" />
        </Pressable>
        <LinearGradient
          colors={brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="person" size={22} color="#1A0508" />
        </LinearGradient>
      </View>
    </View>
  );
}
