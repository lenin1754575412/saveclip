import { Modal, View } from 'react-native';

import { Button, Icon, Text } from '@/shared/components';

const COPY = {
  undetermined: { title: 'Permiso para guardar medios', body: 'SaveClip necesita acceso a tu galería para guardar los videos y audios descargados en su propio álbum. No lee ni sube tus archivos.', action: 'Permitir acceso' },
  denied: { title: 'Permiso denegado', body: 'Sin este permiso no podemos guardar videos y audios en tu galería. Puedes volver a intentarlo.', action: 'Volver a intentar' },
  blocked: { title: 'Permiso bloqueado', body: 'Android ya no volverá a preguntar. Actívalo manualmente en Ajustes › Permisos de la app.', action: 'Abrir ajustes' },
  checking: { title: 'Permiso para guardar medios', body: 'Comprobando el estado del permiso…', action: 'Permitir acceso' },
  unavailable: {
    title: 'Hace falta una compilación de desarrollo',
    body: 'Expo Go no permite solicitar acceso a medios en Android. Crea una compilación de desarrollo con Expo EAS para probar el guardado en la galería.',
    action: 'Cerrar',
  },
};

/** Pantalla explicativa previa a la primera descarga. Muestra el estado real del permiso. */
export function PermissionGate({ visible, status, onAllow, onClose }) {
  const copy = COPY[status] ?? COPY.undetermined;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 items-center justify-center bg-black/70 px-6">
        <View className="w-full gap-4 rounded-3xl border border-outline bg-surface p-6 dark:border-outline-dark dark:bg-surface-dark">
          <View className="h-14 w-14 items-center justify-center self-center rounded-full bg-primary-500/15">
            <Icon name={status === 'blocked' ? 'lock' : 'photo-library'} size={28} color="#FF4757" />
          </View>
          <Text variant="title" className="text-center text-xl">
            {copy.title}
          </Text>
          <Text tone="muted" className="text-center">
            {copy.body}
          </Text>
          {status === 'unavailable' ? (
            <Button label={copy.action} variant="outlined" onPress={onClose} fullWidth />
          ) : (
            <>
              <Button label={copy.action} onPress={onAllow} fullWidth />
              <Button label="Ahora no" variant="outlined" onPress={onClose} fullWidth />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
