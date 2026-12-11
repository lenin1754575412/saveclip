import { useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { features } from '@/core/config/features';
import { useAccountStore } from '@/features/account/account.store';
import { Chip, EmptyState, Header, IconButton, Screen } from '@/shared/components';

import { StatusExplainer } from '../components/StatusExplainer';
import { StatusPreview } from '../components/StatusPreview';
import { StatusTile } from '../components/StatusTile';
import { useStatuses } from '../hooks/useStatuses';
import type { StatusItem } from '../services/statusService';

/** Estados de WhatsApp: explicación + acceso a carpeta, pestañas Imágenes/Videos y vista previa. */
export function WhatsappScreen() {
  const account = useAccountStore();

  if (!features.whatsappEnabled) {
    return (
      <Screen>
        <Header title="Estados de WhatsApp" />
        <EmptyState icon="phonelink-erase" title="Solo disponible en Android" description="iOS no permite acceder a los estados guardados." />
      </Screen>
    );
  }
  if (account.status === 'loading' || account.status === 'idle') {
    return (
      <Screen>
        <Header title="Estados de WhatsApp" />
        <ActivityIndicator className="mt-10" color="#FF4757" />
      </Screen>
    );
  }
  if (account.status === 'error') {
    return (
      <Screen>
        <Header title="Estados de WhatsApp" />
        <EmptyState
          icon="error-outline"
          tone="error"
          title="No se pudo verificar el plan"
          description={account.error ?? 'Revisa la conexión y vuelve a intentarlo.'}
          actionLabel="Reintentar"
          onAction={() => void account.load()}
        />
      </Screen>
    );
  }
  if (!account.whatsapp) {
    return (
      <Screen>
        <Header title="Estados de WhatsApp" />
        <EmptyState
          icon="lock"
          title="Disponible en Premium"
          description="Las descargas de estados de WhatsApp están reservadas para los planes Premium y Admin."
        />
      </Screen>
    );
  }
  return <StatusesContent />;
}

function StatusesContent() {
  const { phase, files, revoked, variant, busyId, reload, grant, save, share } = useStatuses();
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

      <View className="mb-4 flex-row gap-2">
        <Chip
          label="WhatsApp"
          selected={variant === 'whatsapp'}
          onPress={() => grant('whatsapp')}
          className="flex-1"
        />
        <Chip
          label="WhatsApp Business"
          selected={variant === 'business'}
          onPress={() => grant('business')}
          className="flex-1"
        />
      </View>

      {phase === 'needs-access' ? <StatusExplainer revoked={revoked} onGrant={() => grant(variant)} /> : null}
      {phase === 'loading' ? <ActivityIndicator className="mt-10" color="#FF4757" /> : null}

      {phase === 'ready' ? (
        <View className="gap-4">
          <View className="flex-row gap-2">
            <Chip label="Imágenes" selected={tab === 'image'} onPress={() => setTab('image')} />
            <Chip label="Videos" selected={tab === 'video'} onPress={() => setTab('video')} />
          </View>
          {visible.length === 0 ? (
            <EmptyState
              icon="hourglass-empty"
              title="Aún no hay estados vistos"
              description="Al volver de WhatsApp, la lista se actualiza. Si no aparecen, toca actualizar y comprueba que elegiste la carpeta que contiene los archivos."
            />
          ) : (
            <View className="flex-row flex-wrap gap-[2%]">
              {visible.map((item) => (
                <View
                  key={item.id}
                  className={tab === 'video' ? 'mb-[2%] w-[49%]' : 'mb-[2%] w-[32%]'}
                >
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
