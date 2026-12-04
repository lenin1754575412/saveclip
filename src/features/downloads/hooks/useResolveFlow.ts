import { useCallback, useRef, useState } from 'react';

import { toAppError } from '@/core/api/errors';
import type { AppError } from '@/core/api/errors';
import { resolverChain } from '@/core/resolvers';
import type {
  ResolverChain,
  ResolverContext,
  ResolverResult,
} from '@/core/resolvers/ResolverChain';

type ResolveStatus = 'idle' | 'loading' | 'ready' | 'error';
type ResolveState = {
  status: ResolveStatus;
  info: ResolverResult | null;
  error: AppError | null;
};

/**
 * Resuelve un enlace/página a un video con sus calidades.
 * status: 'idle' | 'loading' | 'ready' | 'error'. Ignora respuestas de solicitudes antiguas.
 */
export function useResolveFlow() {
  const [state, setState] = useState<ResolveState>({ status: 'idle', info: null, error: null });
  const requestId = useRef(0);

  const resolve = useCallback(
    async (ctx: ResolverContext, chain: ResolverChain = resolverChain) => {
      const id = ++requestId.current;
      setState({ status: 'loading', info: null, error: null });
      try {
        const info = await chain.resolve(ctx);
        if (id === requestId.current) setState({ status: 'ready', info, error: null });
      } catch (error) {
        if (id === requestId.current)
          setState({ status: 'error', info: null, error: toAppError(error) });
      }
    },
    [],
  );

  const reset = useCallback(() => {
    requestId.current += 1;
    setState({ status: 'idle', info: null, error: null });
  }, []);

  return { ...state, resolve, reset };
}
