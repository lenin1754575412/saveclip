import { View } from 'react-native';

import { Button, Card, Icon, Text } from '@/shared/components';

const STEPS = [
  'Abre WhatsApp y mira los estados que quieras guardar. WhatsApp los guarda solos en tu teléfono por 24 horas.',
  'Elige WhatsApp o WhatsApp Business arriba y toca "Elegir carpeta". Se abre el selector de archivos de Android.',
  'Selecciona la carpeta donde están los estados y pulsa "Usar esta carpeta". No tiene que llamarse ".Statuses".',
  'Listo: verás los estados que ya viste y podrás guardarlos en tu galería.',
];

/** Pantalla inicial: explica el proceso y lanza el selector de carpeta. */
export function StatusExplainer({ revoked, onGrant }) {
  return (
    <View className="gap-4">
      <Card className="items-center gap-3 py-6">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-success/15">
          <Icon name="chat" size={30} color="#2ED573" />
        </View>
        <Text variant="heading" className="text-center">
          Guarda los estados que ya viste
        </Text>
        <Text tone="muted" className="text-center">
          No usamos internet ni tu cuenta: solo copiamos los archivos que WhatsApp ya guardó en tu teléfono.
        </Text>
        {revoked ? (
          <Text variant="caption" tone="error" className="text-center">
            Se perdió el acceso a la carpeta. Vuelve a elegirla.
          </Text>
        ) : null}
      </Card>

      <Card className="gap-3">
        {STEPS.map((step, i) => (
          <View key={step} className="flex-row gap-3">
            <View className="h-7 w-7 items-center justify-center rounded-full bg-primary-500">
              <Text variant="label" className="text-xs text-white dark:text-white">
                {i + 1}
              </Text>
            </View>
            <Text className="flex-1 text-sm">{step}</Text>
          </View>
        ))}
      </Card>

      <Button label="Elegir carpeta" icon="folder-open" onPress={onGrant} fullWidth />
    </View>
  );
}
