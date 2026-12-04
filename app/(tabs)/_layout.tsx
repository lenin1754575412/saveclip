import { Tabs } from 'expo-router';

import { AppTabBar, ENABLED_TABS } from '@/core/navigation';

/**
 * Tabs inferiores. Las pantallas se declaran a partir de core/navigation/tabs.config.tsx
 * (expo-router solo muestra las pantallas declaradas en el layout).
 * Cada carpeta app/(tabs)/<key>/index.ts(x) se llama `<key>/index`.
 */
export default function TabsLayout() {
  return (
    <Tabs id="saveclip-tabs" tabBar={() => <AppTabBar />} screenOptions={{ headerShown: false }}>
      {ENABLED_TABS.map((tab) => (
        <Tabs.Screen key={tab.key} name={`${tab.key}/index`} />
      ))}
    </Tabs>
  );
}
