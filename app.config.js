// Configuración de Expo. Los íconos y el splash se agregan en /assets cuando existan.
module.exports = ({ config }) => ({
  ...config,
  name: 'SaveClip',
  slug: 'saveclip',
  scheme: 'saveclip',
  version: '0.2.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  android: {
    package: 'com.saveclip.app',
    // Solo los permisos de galería que añade el plugin de expo-media-library. Nada más.
    permissions: [],
  },
  ios: {
    bundleIdentifier: 'com.saveclip.app',
    supportsTablet: false,
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  plugins: [
    'expo-router',
    './plugins/withShortCmakePath',
    [
      'expo-media-library',
      {
        photosPermission:
          'SaveClip necesita acceso a tu galería para encontrar sus videos guardados.',
        savePhotosPermission: 'SaveClip guarda en tu galería los videos que descargas.',
        isAccessMediaLocationEnabled: false,
        granularPermissions: ['video'],
      },
    ],
  ],
  experiments: { typedRoutes: false },
  extra: {
    // Variables públicas (todo EXPO_PUBLIC_* queda visible en el bundle: nunca poner secretos).
    provider: process.env.EXPO_PUBLIC_PROVIDER ?? 'mock',
    eas: { projectId: 'f74edfa3-e5bb-433a-8c36-0085a8cd7f39' },
  },
});
