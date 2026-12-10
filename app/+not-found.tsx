import { Redirect } from 'expo-router';

/** Cualquier ruta desconocida vuelve al inicio en lugar de mostrar una pantalla vacía. */
export default function NotFound() {
  return <Redirect href="/" />;
}
