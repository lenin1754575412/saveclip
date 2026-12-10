import { Platform } from 'react-native';

/** Feature flags locales. En la Parte 2 podrán sobrescribirse con configuración remota. */
export const features = {
  // Estados de WhatsApp: solo Android (en iOS no es posible).
  whatsappEnabled: Platform.OS === 'android',
  devTools: __DEV__,
};
