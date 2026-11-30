import { Redirect } from 'expo-router';

import { features } from '@/core/config';
import { DesignSystemScreen } from '@/features/settings';

/** Ruta solo para desarrollo: en producción redirige al inicio. */
export default function DesignSystemRoute() {
  if (!features.devTools) return <Redirect href="/" />;
  return <DesignSystemScreen />;
}
