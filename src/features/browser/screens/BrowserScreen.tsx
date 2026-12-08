import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, Text as RNText, View } from 'react-native';
import type { PlatformConfig } from '@/core/config/platforms';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewProps } from 'react-native-webview';

import { env } from '@/core/config/env';
import { getPlatformById } from '@/core/config/platforms';
import { devMockChain } from '@/core/resolvers';
import { isNavigationAllowed } from '@/core/security/webviewGuards';
import { DownloadFlowModals, useDownloadFlow } from '@/features/downloads';
import { useSettingsStore } from '@/features/settings/store/settings.store';
import { showToast } from '@/shared/components';

import { BrowserToolbar } from '../components/BrowserToolbar';
import { DetectButton } from '../components/DetectButton';
import { useMediaDetection } from '../hooks/useMediaDetection';
import { SNIFFER_SCRIPT } from '../injected/sniffer.script';

/** Navegador interno: WebView restringido a la plataforma + detección de video + descarga. */
export function BrowserScreen() {
  const { platform: platformId } = useLocalSearchParams();
  const platform = getPlatformById(String(platformId));
  if (!platform) return <Redirect href="/explore" />;
  return <Browser platform={platform} />;
}

function Browser({ platform }: { platform: PlatformConfig }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const incognito = useSettingsStore((s) => s.incognito);
  const webRef = useRef<WebView<WebViewProps> | null>(null);
  const [nav, setNav] = useState({ canGoBack: false, canGoForward: false, url: platform.url });
  const [loading, setLoading] = useState({ active: true, progress: 0 });
  const detection = useMediaDetection(platform);
  const { begin, modalProps } = useDownloadFlow();

  // Botón físico "atrás" de Android: retrocede en el navegador antes de cerrarlo.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (nav.canGoBack) {
        webRef.current?.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [nav.canGoBack]);

  // En modo incógnito se limpia la caché al salir.
  useEffect(
    () => () => {
      if (incognito) webRef.current?.clearCache?.(true);
    },
    [incognito],
  );

  // Con el servicio real solo se descarga desde la página de UN video concreto: en el inicio o en un
  // feed no hay enlace al video que se ve, y los archivos "olfateados" suelen ser de otro video.
  const detected = detection.isVideoPage || (env.provider !== 'real' && detection.sniffedCount > 0);
  const modalActive = modalProps.sheet.visible && modalProps.sheet.status === 'loading';

  const onDetectPress = useCallback(() => {
    if (!detected) {
      showToast('Abre un video concreto (no el inicio ni el feed) para descargarlo', 'info');
      return;
    }
    begin(detection.snapshot());
  }, [detected, begin, detection]);

  // Guardia de navegación: solo https y dominios de la plataforma (bloquea intent://, file://, etc.).
  const onShouldStart = useCallback(
    (request) => {
      const allowed = isNavigationAllowed(request.url, platform, {
        isTopFrame: request.isTopFrame !== false,
      });
      if (!allowed) showToast('Enlace bloqueado por seguridad', 'error');
      return allowed;
    },
    [platform],
  );

  return (
    <View
      className="flex-1 bg-background dark:bg-background-dark"
      style={{ paddingTop: insets.top }}
    >
      <BrowserToolbar
        url={nav.url}
        loading={loading.active}
        progress={loading.progress}
        canGoBack={nav.canGoBack}
        canGoForward={nav.canGoForward}
        onBack={() => webRef.current?.goBack()}
        onForward={() => webRef.current?.goForward()}
        onReload={() => webRef.current?.reload()}
        onHome={() => router.replace('/explore')}
        onClose={() => router.back()}
      />

      <WebView<WebViewProps>
        ref={webRef}
        source={{ uri: platform.url }}
        style={{ flex: 1, backgroundColor: '#0C0E12' }}
        // Seguridad
        originWhitelist={['https://*']}
        onShouldStartLoadWithRequest={onShouldStart}
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        allowsLinkPreview={false}
        mixedContentMode="never"
        setSupportMultipleWindows={false}
        javaScriptCanOpenWindowsAutomatically={false}
        geolocationEnabled={false}
        incognito={incognito}
        cacheEnabled={!incognito}
        // Detección
        injectedJavaScriptBeforeContentLoaded={SNIFFER_SCRIPT}
        onMessage={detection.handleMessage}
        // Estado de navegación
        onNavigationStateChange={(s) => {
          setNav({ canGoBack: s.canGoBack, canGoForward: s.canGoForward, url: s.url });
          detection.handleNavigation(s);
        }}
        onLoadStart={() => setLoading((l) => ({ ...l, active: true }))}
        onLoadProgress={({ nativeEvent }) =>
          setLoading({ active: nativeEvent.progress < 1, progress: nativeEvent.progress })
        }
        onLoadEnd={() => setLoading((l) => ({ ...l, active: false }))}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction
        domStorageEnabled
        javaScriptEnabled
      />

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          right: 16,
          bottom: insets.bottom + 24,
          gap: 12,
          alignItems: 'flex-end',
        }}
      >
        {__DEV__ ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Simular detección"
            onPress={() => begin({ url: platform.url, platform: platform.id }, devMockChain)}
            className="rounded-full border border-secondary-500 bg-surface px-3 py-2 dark:bg-surface-dark"
          >
            <RNText className="font-label text-[11px] text-secondary-500">
              Simular detección (dev)
            </RNText>
          </Pressable>
        ) : null}
        <DetectButton
          state={modalActive ? 'detecting' : detected ? 'ready' : 'idle'}
          badge={detected ? '✓' : null}
          onPress={onDetectPress}
        />
      </View>

      <DownloadFlowModals {...modalProps} />
    </View>
  );
}
