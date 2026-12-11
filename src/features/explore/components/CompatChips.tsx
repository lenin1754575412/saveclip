import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Alert, Pressable, View } from 'react-native';

import { env } from '@/core/config/env';
import { useAccountStore } from '@/features/account/account.store';
import { Icon, showToast } from '@/shared/components';

/** Accesos directos al navegador interno de cada plataforma. */
const ITEMS = [
  { label: 'TikTok', platform: 'tiktok', icon: 'tiktok', color: '#25F4EE' },
  { label: 'Instagram', platform: 'instagram', icon: 'instagram', color: '#E4405F' },
  { label: 'YouTube', platform: 'youtube', icon: 'youtube', color: '#FF0000' },
  { label: 'Facebook', platform: 'facebook', icon: 'facebook', color: '#1877F2' },
];

const ICON_SHADOW = {
  textShadowColor: 'rgba(0,0,0,0.7)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 3,
};

export function HomeActions() {
  const router = useRouter();
  const showPlan = () => {
    const engine = env.provider === 'mock' ? 'simulador de descargas' : 'servicio de descargas conectado';
    Alert.alert(
      'SaveClip · Versión gratuita',
      `Esta versión no tiene compras ni suscripciones configuradas.\n\nMotor actual: ${engine}.`,
    );
  };

  return (
    <View className="flex-row items-center gap-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Iniciar sesión"
        onPress={() => router.push('/account')}
        className="h-10 w-10 items-center justify-center active:opacity-70"
      >
        <Icon name="person" size={22} color="#FFFFFF" style={ICON_SHADOW} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Versión y motor de descargas"
        onPress={showPlan}
        className="h-10 w-10 items-center justify-center active:opacity-70"
      >
        <Icon name="bolt" size={20} color="#FFFFFF" style={ICON_SHADOW} />
      </Pressable>
    </View>
  );
}

export function CompatChips() {
  const router = useRouter();
  const role = useAccountStore((s) => s.role);
  const accountStatus = useAccountStore((s) => s.status);

  return (
    <View className="h-12 items-center justify-center">
      <View className="flex-row items-center gap-8">
        {ITEMS.map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            accessibilityLabel={`Abrir ${item.label}`}
            onPress={() => {
              if (item.platform === 'tiktok' && role === 'FREE' && accountStatus === 'ready') {
                showToast('TikTok está disponible en los planes Premium y Admin', 'info');
                return;
              }
              router.push(`/browser/${item.platform}`);
            }}
            className="items-center justify-center active:opacity-70"
            style={{ width: 42, height: 42 }}
          >
            <FontAwesome5 name={item.icon} size={32} color={item.color} brand style={ICON_SHADOW} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
