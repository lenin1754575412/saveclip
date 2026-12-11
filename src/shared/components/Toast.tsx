import { useEffect, useState } from 'react';
import { Animated, Text as RNText, View } from 'react-native';
import { create } from 'zustand';

import { Icon } from '@/shared/components/Icon';

type ToastTone = 'info' | 'success' | 'error';
type Toast = { id: number; message: string; tone: ToastTone };
interface ToastStore {
  toast: Toast | null;
  show: (toast: Toast) => void;
  hide: () => void;
}

const useToastStore = create<ToastStore>()((set) => ({
  toast: null,
  show: (toast) => set({ toast }),
  hide: () => set({ toast: null }),
}));

let counter = 0;

/** Muestra un aviso breve desde cualquier lugar: showToast('Listo', 'success'). */
export function showToast(message: string, tone: ToastTone = 'info') {
  counter += 1;
  useToastStore.getState().show({ id: counter, message, tone });
}

const TONES = {
  info: { icon: 'info', color: '#4DA3FF' },
  success: { icon: 'check-circle', color: '#2ED573' },
  error: { icon: 'error', color: '#FF6B6B' },
} as const;

/** Se monta una sola vez en el layout raíz. */
export function ToastHost() {
  const toast = useToastStore((s) => s.toast);
  const hide = useToastStore((s) => s.hide);
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!toast) return undefined;
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }).start(() =>
        hide(),
      );
    }, 3200);
    return () => clearTimeout(timer);
  }, [toast, opacity, hide]);

  if (!toast) return null;
  const tone = TONES[toast.tone] ?? TONES.info;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={{
        opacity,
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
        paddingHorizontal: 16,
      }}
    >
      <View className="flex-row items-center gap-3 rounded-2xl border border-outline bg-surface px-4 py-3 dark:border-outline-dark dark:bg-surface-dark">
        <Icon name={tone.icon} size={20} color={tone.color} />
        <RNText className="flex-1 font-body text-sm text-content dark:text-content-dark">
          {toast.message}
        </RNText>
      </View>
    </Animated.View>
  );
}
