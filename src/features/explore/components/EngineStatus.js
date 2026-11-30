import { Text as RNText, View } from 'react-native';

import { Card } from '@/shared/components';

/** Indica qué motor está activo: simulado (demo) o tu backend real. */
export function EngineStatus({ mock }) {
  return (
    <Card className="flex-row items-center justify-between rounded-2xl px-4 py-3">
      <View className="flex-row items-center gap-3">
        <View className={`h-2.5 w-2.5 rounded-full ${mock ? 'bg-secondary-500' : 'bg-success'}`} />
        <View>
          <RNText className="font-label text-[10px] uppercase tracking-widest text-content-muted dark:text-content-muted-dark">
            Motor de descarga
          </RNText>
          <RNText className="font-label-bold text-xs text-content dark:text-content-dark">
            {mock ? 'Simulado (sin servidor)' : 'Servicio conectado'}
          </RNText>
        </View>
      </View>
      <View className="rounded-lg bg-surface-alt px-2.5 py-1.5 dark:bg-surface-alt-dark">
        <RNText className="font-label-bold text-[10px] uppercase tracking-widest text-secondary-500">
          {mock ? 'Modo demo' : 'En línea'}
        </RNText>
      </View>
    </Card>
  );
}
