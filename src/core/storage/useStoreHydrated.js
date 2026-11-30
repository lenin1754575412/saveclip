import { useEffect, useState } from 'react';

/** Indica cuándo un store de zustand con `persist` terminó de leer AsyncStorage. */
export function useStoreHydrated(store) {
  const [hydrated, setHydrated] = useState(store.persist.hasHydrated());

  useEffect(() => {
    setHydrated(store.persist.hasHydrated());
    return store.persist.onFinishHydration(() => setHydrated(true));
  }, [store]);

  return hydrated;
}
