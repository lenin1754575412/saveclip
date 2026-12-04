import { useCallback, useRef, useState } from 'react';

import { useResolveFlow } from './useResolveFlow';
import { useStartDownload } from './useStartDownload';
import type { ResolverChain, ResolverContext } from '@/core/resolvers/ResolverChain';

/**
 * Flujo completo: resolver enlace -> elegir calidad -> (permiso) -> encolar descarga.
 * Lo usan Explorar, el navegador interno y Descargas (volver a descargar).
 *   begin(ctx[, chain]) abre la hoja de calidades y empieza a resolver.
 *   <DownloadFlowModals {...modalProps} /> se renderiza una vez en la pantalla.
 */
export function useDownloadFlow() {
  const flow = useResolveFlow();
  const { start, gateProps } = useStartDownload();
  const [visible, setVisible] = useState(false);
  const last = useRef<{ ctx: ResolverContext | null; chain: ResolverChain | undefined }>({
    ctx: null,
    chain: undefined,
  });

  const begin = useCallback(
    (ctx: ResolverContext, chain?: ResolverChain) => {
      last.current = { ctx, chain };
      setVisible(true);
      flow.resolve(ctx, chain);
    },
    [flow.resolve], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const close = useCallback(() => {
    setVisible(false);
    flow.reset();
  }, [flow.reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const retry = useCallback(() => {
    if (last.current.ctx) flow.resolve(last.current.ctx, last.current.chain);
  }, [flow.resolve]); // eslint-disable-line react-hooks/exhaustive-deps

  const download = useCallback(
    (format) => {
      const result = start({ pageUrl: last.current.ctx?.url ?? null, info: flow.info, format });
      if (result !== 'error') close();
    },
    [start, flow.info, close],
  );

  return {
    begin,
    modalProps: {
      sheet: {
        visible,
        status: flow.status,
        info: flow.info,
        error: flow.error,
        onClose: close,
        onRetry: retry,
        onDownload: download,
      },
      gate: gateProps,
    },
  };
}
