import * as Haptics from 'expo-haptics';
import { usePathname, useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/shared/components/Icon';
import { useTheme } from '@/shared/theme';
import { t } from '@/shared/strings';
import { cn } from '@/shared/utils/cn';

import { ENABLED_TABS } from './tabs.config';

/**
 * Barra inferior en forma de píldora (como el moodboard): el ítem activo lleva un círculo de color.
 * No depende de las props del navegador (cambian entre versiones de expo-router):
 * la tab activa sale de la ruta actual y se navega con el router.
 * El orden y la visibilidad vienen de tabs.config.tsx.
 */
export function AppTabBar() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      className="bg-background px-5 pt-2 dark:bg-background-dark"
    >
      <View
        accessibilityRole="tablist"
        className="flex-row items-center justify-around rounded-full border border-outline bg-surface p-2 dark:border-outline-dark dark:bg-surface-dark"
      >
        {ENABLED_TABS.map((tab) => {
          const href = `/${tab.key}`;
          const focused = pathname === href || pathname.startsWith(`${href}/`);

          const onPress = () => {
            Haptics.selectionAsync();
            if (!focused) router.navigate(href);
          };

          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityLabel={t(tab.labelKey)}
              accessibilityState={{ selected: focused }}
              onPress={onPress}
              className={cn(
                'h-12 w-12 items-center justify-center rounded-full',
                focused && 'bg-primary-500 dark:bg-primary-200',
              )}
            >
              <Icon
                name={tab.icon}
                size={24}
                color={focused ? colors.onPrimary : colors.contentMuted}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
