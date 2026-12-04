import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, Text as RNText, View } from 'react-native';

import { Icon } from '@/shared/components';
import { brandGradient } from '@/shared/theme';

/**
 * Botón flotante de descarga. Estados:
 *  - 'idle'      sin video en la página (gris)
 *  - 'ready'     hay un video: degradado, pulso y marca de listo
 *  - 'detecting' analizando (spinner)
 */
export function DetectButton({ state, badge, onPress }) {
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (state !== 'ready') {
      pulse.setValue(1);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [state, pulse]);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  return (
    <Animated.View style={{ transform: [{ scale: pulse }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          state === 'ready'
            ? 'Descargar video detectado'
            : state === 'detecting'
              ? 'Analizando video'
              : 'Sin video detectado'
        }
        onPress={handlePress}
        disabled={state === 'detecting'}
        style={{ width: 60, height: 60, borderRadius: 30, overflow: 'hidden', elevation: 6 }}
      >
        {state === 'idle' ? (
          <View className="flex-1 items-center justify-center bg-neutral-600">
            <Icon name="file-download" size={26} color="#C8C8CF" />
          </View>
        ) : (
          <LinearGradient
            colors={brandGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
          >
            {state === 'detecting' ? (
              <ActivityIndicator color="#1A0508" />
            ) : (
              <Icon name="file-download" size={28} color="#1A0508" />
            )}
          </LinearGradient>
        )}
      </Pressable>
      {state === 'ready' && badge ? (
        <View className="absolute -right-1 -top-1 h-6 min-w-[24px] items-center justify-center rounded-full bg-success px-1">
          <RNText className="font-label-bold text-[11px] text-neutral-950">{badge}</RNText>
        </View>
      ) : null}
    </Animated.View>
  );
}
