import { create } from 'zustand';

import { toAppError, userMessage } from '@/core/api/errors';
import { fetchAccount, loginAccount, logoutAccount } from '@/core/api/deviceIdentity';
import type { AccountInfo, AccountRole } from '@/core/api/deviceIdentity';
import { env } from '@/core/config/env';

type AccountState = {
  userId: string | null;
  deviceId: string | null;
  role: AccountRole;
  whatsapp: boolean;
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
  load: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const accountFields = (account: AccountInfo) => ({
  userId: account.userId,
  deviceId: account.deviceId,
  role: account.role,
  whatsapp: account.entitlements.whatsapp,
  status: 'ready' as const,
  error: null,
});

export const useAccountStore = create<AccountState>((set) => ({
  userId: null,
  deviceId: null,
  role: 'FREE',
  whatsapp: false,
  status: 'idle',
  error: null,
  load: async () => {
    if (env.provider !== 'real' || !env.resolverUrl) {
      set({ userId: null, deviceId: null, role: 'FREE', whatsapp: false, status: 'ready', error: null });
      return;
    }

    set({ status: 'loading', error: null });
    try {
      const account = await fetchAccount();
      set(accountFields(account));
    } catch (error) {
      set({
        userId: null,
        deviceId: null,
        role: 'FREE',
        whatsapp: false,
        status: 'error',
        error: userMessage(toAppError(error).code),
      });
    }
  },
  login: async (email, password) => {
    set({ status: 'loading', error: null });
    try {
      const account = await loginAccount(email, password);
      set(accountFields(account));
    } catch (error) {
      const code = toAppError(error).code;
      set({
        status: 'ready',
        error: code === 'UNAUTHORIZED' ? 'Correo o contraseña incorrectos.' : userMessage(code),
      });
    }
  },
  logout: async () => {
    set({ status: 'loading', error: null });
    try {
      const account = await logoutAccount();
      set(accountFields(account));
    } catch (error) {
      const code = toAppError(error).code;
      set({ status: 'ready', error: userMessage(code) });
    }
  },
}));
