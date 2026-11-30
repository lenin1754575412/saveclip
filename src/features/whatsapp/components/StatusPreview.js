import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Modal, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/shared/components';

function StatusVideo({ uri }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.play();
  });
  return <VideoView player={player} style={{ flex: 1 }} nativeControls contentFit="contain" />;
}

/** Vista previa a pantalla completa con acciones Guardar y Compartir. */
export function StatusPreview({ item, busy, onClose, onSave, onShare }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={Boolean(item)} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 bg-black" style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 12) }}>
        <View className="flex-row justify-end px-2">
          <IconButton icon="close" tone="ghost" accessibilityLabel="Cerrar vista previa" onPress={onClose} />
        </View>
        <View className="flex-1">
          {item?.type === 'image' ? (
            <Image source={{ uri: item.uri }} style={{ flex: 1 }} contentFit="contain" />
          ) : item ? (
            <StatusVideo uri={item.uri} />
          ) : null}
        </View>
        <View className="flex-row gap-3 px-5 pt-3">
          <Button label="Guardar" icon="file-download" loading={busy} onPress={() => onSave(item)} className="flex-1" />
          <Button label="Compartir" icon="share" variant="secondary" onPress={() => onShare(item)} className="flex-1" />
        </View>
      </View>
    </Modal>
  );
}
