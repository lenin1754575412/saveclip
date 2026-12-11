import { router, useLocalSearchParams } from 'expo-router';

import { Button, Card, Screen, Text } from '@/shared/components';

export default function TikTokCallbackScreen() {
  const { status } = useLocalSearchParams<{ status?: string }>();
  const connected = status === 'connected';

  return (
    <Screen>
      <Card className="my-auto gap-4">
        <Text variant="heading">
          {connected ? 'TikTok conectado' : 'No se pudo conectar TikTok'}
        </Text>
        <Text tone="muted">
          {connected
            ? 'La autorización se completó. Ya puedes solicitar la exportación de tus publicaciones.'
            : 'Vuelve a Cuenta e inténtalo otra vez. Si el problema continúa, revisa la configuración del backend.'}
        </Text>
        <Button label="Volver a Cuenta" onPress={() => router.replace('/account')} />
      </Card>
    </Screen>
  );
}
