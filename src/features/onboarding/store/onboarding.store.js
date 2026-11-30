import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from '@/core/storage';

/** Guarda si el usuario ya vio el onboarding y aceptó el aviso legal. */
export const useOnboardingStore = create(
  persist(
    (set) => ({
      completed: false,
      complete: () => set({ completed: true }),
      reset: () => set({ completed: false }),
    }),
    { name: 'saveclip.onboarding', version: 1, storage: persistStorage },
  ),
);
