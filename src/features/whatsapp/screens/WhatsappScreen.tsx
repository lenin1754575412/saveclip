import { useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { features } from '@/core/config/features';
import { Chip, EmptyState, Header, IconButton, Screen } from '@/shared/components';

import { StatusExplainer } from '../components/StatusExplainer';
import { StatusPreview } from '../components/StatusPreview';
import { StatusTile } from '../components/StatusTile';
import { useStatuses } from '../hooks/useStatuses';
import type { StatusItem } from '../services/statusService';

/** Estados de WhatsApp: explicación + acceso a carpeta, pestañas Imágenes/Videos y vista previa. */
export function WhatsappScreen() {
  if (!features.whatsappEnabled) {
    return (
      <Screen>
        <Header title="Estados de WhatsApp" />
        <EmptyState icon="phonelink-erase" title="Solo disponible en Android" description="iOS no permite acceder a los estados guardados." />
      </Screen>
    );
  }
  return <StatusesContent />;
}

function StatusesContent() {
  const { phase, files, revoked, busyId, reload, grant, save, share } = useStatuses();
  const [tab, setTab] = useState<'image' | 'video'>('image');
  const [preview, setPreview] = useState<StatusItem | null>(null);
  const visible = useMemo(() => files.filter((f) => f.type === tab), [files, tab]);

  return (
    <Screen scroll>
      <Header
        title="Estados de WhatsApp"
        subtitle="Guarda los que ya viste"
        right={phase === 'ready' ? <IconButton icon="refresh" tone="ghost" accessibilityLabel="Actualizar" onPress={reload} /> : null}
      />

      {phase === 'needs-access' ? <StatusExplainer revoked={revoked} onGrant={grant} /> : null}
      {phase === 'loading' ? <ActivityIndicator className="mt-10" color="#FF4757" /> : null}

      {phase === 'ready' ? (
        <View className="gap-4">
          <View className="flex-row gap-2">
            <Chip label="Imágenes" selected={tab === 'image'} onPress={() => setTab('image')} />
            <Chip label="Videos" selected={tab === 'video'} onPress={() => setTab('video')} />
          </View>
          {visible.length === 0 ? (
            <EmptyState icon="hourglass-empty" title="Aún no hay estados vistos" description="Mira un estado en WhatsApp y vuelve aquí: aparecerá en esta lista." />
          ) : (
            <View className="flex-row flex-wrap gap-[2%]">
              {visible.map((item) => (
                <View key={item.id} className="mb-[2%] w-[32%]">
                  <StatusTile item={item} onPress={setPreview} />
                </View>
              ))}
            </View>
          )}
        </View>
      ) : null}

      <StatusPreview
        item={preview}
        busy={Boolean(preview) && busyId === preview?.id}
        onClose={() => setPreview(null)}
        onSave={save}
        onShare={share}
      />
    </Screen>
  );
}
