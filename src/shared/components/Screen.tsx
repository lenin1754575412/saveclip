import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/shared/utils/cn';

/**
 * Contenedor base de pantalla: fondo del tema + áreas seguras.
 * `edges` indica qué bordes respetar (las tabs ya gestionan el inferior).
 */
type ScreenProps = {
  children?: ReactNode;
  scroll?: boolean;
  nestedScrollEnabled?: boolean;
  padded?: boolean;
  transparent?: boolean;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  className?: string;
  contentClassName?: string;
};

export function Screen({
  children,
  scroll = false,
  nestedScrollEnabled = false,
  padded = true,
  transparent = false,
  edges = ['top'],
  className,
  contentClassName,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const safeStyle = {
    paddingTop: edges.includes('top') ? insets.top : 0,
    paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
  };

  const base = transparent ? 'flex-1' : 'flex-1 bg-background dark:bg-background-dark';

  if (scroll) {
    return (
      <View style={safeStyle} className={cn(base, className)}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          contentContainerClassName={cn(padded && 'px-5 pb-8', contentClassName)}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled={nestedScrollEnabled}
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
