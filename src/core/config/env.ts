import Constants from 'expo-constants';

// Expo reemplaza process.env.EXPO_PUBLIC_* en el bundle. TODO lo de aquí es PÚBLICO:
// nunca pongas claves secretas en estas variables.
const rawProvider = process.env.EXPO_PUBLIC_PROVIDER ?? Constants.expoConfig?.extra?.provider;

export const env = {
  provider: rawProvider === 'real' ? 'real' : 'mock', // 'mock' | 'real'
  resolverUrl: (process.env.EXPO_PUBLIC_RESOLVER_URL ?? '').trim().replace(/\/+$/, ''),
  appVersion: Constants.expoConfig?.version ?? '0.0.0',
};
