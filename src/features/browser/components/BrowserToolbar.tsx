import { View } from 'react-native';

import { Icon, IconButton, Text } from '@/shared/components';

const hostOf = (url) => /^https?:\/\/([^/?#]+)/i.exec(url ?? '')?.[1] ?? '';

/** Barra superior del navegador: atrás, adelante, inicio, recargar, cerrar, dominio y progreso. */
export function BrowserToolbar({
  url,
  loading,
  progress,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  onReload,
  onHome,
  onClose,
}) {
  const secure = /^https:/i.test(url ?? '');
  return (
    <View className="border-b border-outline bg-surface dark:border-outline-dark dark:bg-surface-dark">
      <View className="flex-row items-center gap-1 px-2 py-1">
        <IconButton icon="arrow-back" tone="ghost" size={44} accessibilityLabel="Atrás" onPress={canGoBack ? onBack : onClose} />
        <IconButton icon="arrow-forward" tone="ghost" size={44} accessibilityLabel="Adelante" onPress={canGoForward ? onForward : undefined} />
        <View className="mx-1 h-10 flex-1 flex-row items-center gap-2 rounded-full bg-background px-3 dark:bg-background-dark">
          <Icon name={secure ? 'lock' : 'lock-open'} size={14} color={secure ? '#2ED573' : '#FF6B6B'} />
          <Text variant="caption" numberOfLines={1} className="flex-1">
            {hostOf(url)}
          </Text>
        </View>
        <IconButton icon="refresh" tone="ghost" size={44} accessibilityLabel="Recargar" onPress={onReload} />
        <IconButton icon="home" tone="ghost" size={44} accessibilityLabel="Inicio" onPress={onHome} />
        <IconButton icon="close" tone="ghost" size={44} accessibilityLabel="Cerrar navegador" onPress={onClose} />
      </View>
      <View className="h-0.5 bg-transparent">
        {loading ? <View style={{ width: `${Math.max(5, progress * 100)}%` }} className="h-0.5 bg-primary-500" /> : null}
      </View>
    </View>
  );
}
