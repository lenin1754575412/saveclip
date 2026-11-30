import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/shared/utils/cn';

/**
 * Contenedor base de pantalla: fondo del tema + áreas seguras.
 * `edges` indica qué bordes respetar (las tabs ya gestionan el inferior).
 */
export function Screen({
  children,
  scroll = false,
  padded = true,
  edges = ['top'],
  className,
  contentClassName,
}) {
  const insets = useSafeAreaInsets();
  const safeStyle = {
    paddingTop: edges.includes('top') ? insets.top : 0,
    paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
  };

  const base = 'flex-1 bg-background dark:bg-background-dark';

  if (scroll) {
    return (
      <View style={safeStyle} className={cn(base, className)}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          contentContainerClassName={cn(padded && 'px-5 pb-8', contentClassName)}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={safeStyle} className={cn(base, padded && 'px-5', className)}>
      {children}
    </View>
  );
}
