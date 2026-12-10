import { useCallback, useSyncExternalStore } from 'react';

/** Indica cuándo un store de zustand con `persist` terminó de leer AsyncStorage. */
export function useStoreHydrated(store) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => store.persist.onFinishHydration(onStoreChange),
    [store],
  );
  const getSnapshot = useCallback(() => store.persist.hasHydrated(), [store]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
