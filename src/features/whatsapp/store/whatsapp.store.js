import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from '@/core/storage';

/** Recuerda la carpeta .Statuses que el usuario autorizó (URI de Storage Access Framework). */
export const useWhatsappStore = create(
  persist(
    (set) => ({
      dirUri: null,
      variant: 'whatsapp', // 'whatsapp' | 'business'
      setAccess: (dirUri, variant) => set({ dirUri, variant }),
      clearAccess: () => set({ dirUri: null }),
    }),
    { name: 'saveclip.whatsapp', version: 1, storage: persistStorage },
  ),
);
