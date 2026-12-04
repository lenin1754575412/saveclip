import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from '@/core/storage';

interface OnboardingStore {
  completed: boolean;
  complete: () => void;
  reset: () => void;
}

/** Guarda si el usuario ya vio el onboarding y aceptó el aviso legal. */
export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    (set) => ({
      completed: false,
      complete: () => set({ completed: true }),
      reset: () => set({ completed: false }),
    }),
    { name: 'saveclip.onboarding', version: 1, storage: persistStorage },
  ),
);
