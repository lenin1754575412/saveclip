import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from '@/core/storage';

interface WhatsappStore {
  dirUri: string | null;
  variant: 'whatsapp' | 'business';
  setAccess: (dirUri: string, variant: 'whatsapp' | 'business') => void;
  clearAccess: () => void;
}

/** Recuerda la carpeta de estados que el usuario autorizó (URI de Storage Access Framework). */
export const useWhatsappStore = create<WhatsappStore>()(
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
