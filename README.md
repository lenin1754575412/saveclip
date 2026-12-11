# SaveClip — Parte 2 · Funcionalidades

Descargador con navegador interno (YouTube, Facebook, TikTok, Instagram), selector de calidad
**360p · 480p · 720p · 1080p · 2K · 4K**, cola de descargas, historial y Estados de WhatsApp (Android).

## Instalación (PowerShell)

```powershell
echo node-linker=hoisted> .npmrc          # node_modules plano (necesario con pnpm + Metro)
pnpm install
pnpm add react-native-css-interop         # lo necesita NativeWind
pnpm expo install --fix                   # alinea TODAS las librerías con tu SDK (obligatorio)
pnpm expo start -c --go                   # escanea el QR con Expo Go
```

Si ya tienes el proyecto funcionando, **no sobrescribas `package.json`**. Solo instala lo nuevo y copia `app/`, `src/`, `docs/`, `backend/` y `app.config.js`:

```powershell
pnpm expo install axios zod expo-file-system expo-media-library expo-sharing expo-video expo-clipboard expo-linear-gradient
pnpm expo start -c --go
```

## Dos modos

| Modo                       | Cómo                                                         | Qué hace                                                                                                                        |
| -------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| **Simulado** (por defecto) | `EXPO_PUBLIC_PROVIDER=mock`                                  | Ofrece 360p a 4K y descarga un video de prueba real. Sirve para probar cola, progreso, pausa, galería e historial sin servidor. |
| **Real**                   | `EXPO_PUBLIC_PROVIDER=real` + `EXPO_PUBLIC_RESOLVER_URL=...` | Usa tu backend (`/backend`, yt-dlp + ffmpeg). Ver `docs/BACKEND.md`.                                                            |

## Limitaciones de Expo Go

- En Android, Expo Go no permite solicitar acceso completo a fotos/videos con `expo-media-library`; no es posible validar el permiso ni el guardado en galería desde Expo Go. La app muestra este límite en pantalla.
- Para probar permisos, guardado y el acceso a Ajustes, usa un **development build** de SaveClip. Como este repo ya incluye `android/`, sincroniza primero la configuración del plugin y luego configura EAS y crea el APK:

```powershell
pnpm exec expo prebuild --platform android
pnpm dlx eas-cli login
pnpm dlx eas-cli build:configure
pnpm dlx eas-cli build --profile development --platform android
```

Instala el APK generado y ejecuta `pnpm expo start --dev-client` para conectarte. Expo CLI/EAS no requieren instalar ni abrir Android Studio. El perfil está definido en `eas.json`; el plugin declara solo el permiso de video y la pantalla de Ajustes de SaveClip permite administrarlo.

- Las descargas viven mientras la app está abierta. Si se cierra, quedan **pausadas** y se reanudan al abrirla.

## Estructura

```
app/                         # rutas expo-router (delgadas): cada carpeta = una ruta con index.ts(x)
src/
  core/
    api/         errors, retry (backoff), rateLimiter, httpClient (axios)
    config/      env, límites, plataformas (allowlist), feature flags
    permissions/ permiso de galería (concedido/denegado/bloqueado)
    resolvers/   ResolverChain, ApiResolver, SnifferResolver, MockResolver, calidades
    security/    validateUrl, sanitizeFilename, schemas (zod), webviewGuards
    storage/     archivos temporales, galería (álbum propio), AsyncStorage
  features/
    browser/     WebView + script detector + botón flotante
    downloads/   motor de descargas, cola, selector de calidad, permiso
    history/     historial persistente, acciones, reproductor
    whatsapp/    Estados vía Storage Access Framework
    explore/ settings/ onboarding/
  shared/        componentes UI, tema, utilidades
backend/         servidor de referencia (Node sin dependencias) + Dockerfile
docs/BACKEND.md  contrato, seguridad y tablas futuras
```

## Convenciones

- Las rutas de `app/` delegan en pantallas de `src/features/`; la lógica de una función vive junto a esa feature.
- Usa `core/` para servicios transversales y `shared/` solo para UI y utilidades reutilizadas.
- Componentes React van en `.tsx`; lógica y servicios sin JSX, en `.ts`.
- Centraliza límites y configuración en `src/core/config/`; usa `AppError` para errores de aplicación.
- Coloca pruebas junto al módulo, en `__tests__/`, con nombres `*.test.ts`.

## Pruebas

- App: `pnpm test` (jest). Cubre allowlist, sanitizado de nombres, calidades, cadena de resolvers, reintentos, límite de peticiones, política de cola y reglas del historial.
- Backend: `cd backend && npm install && npm test` (usa yt-dlp y ffmpeg simulados).

## Checklist de pruebas manuales (en el teléfono)

1. **Permiso**: primera descarga → aparece la pantalla explicativa → permitir. Probar denegar y "no volver a preguntar" (debe ofrecer abrir Ajustes).
2. **Calidades**: pegar un enlace de YouTube → ver 360p…4K → elegir una → ver progreso real y que quede en el álbum "SaveClip".
3. **Cola**: lanzar 4 descargas → solo 2 corren a la vez; pausar, reanudar, cancelar.
4. **Reanudar**: pausar, cerrar la app, abrirla → queda pausada → reanudar.
5. **Historial**: buscar, filtrar por plataforma, reproducir, compartir, borrar. Borrar el video desde la galería → al volver aparece "Archivo no encontrado".
6. **Errores**: modo avión (sin conexión), enlace privado, enlace no soportado → mensajes claros.
7. **Navegador**: abrir TikTok/Instagram → el botón se activa en una página de video; probar un enlace `intent://` (debe bloquearse).
8. **WhatsApp** (Android 10, 11 y 13+): ver un estado en WhatsApp → elegir carpeta `.Statuses` → guardar.
9. **TikTok propio**: configura las credenciales aprobadas de Login Kit/Data Portability y el callback HTTPS en `backend/.env`; conecta la cuenta desde Cuenta, solicita la exportación, actualiza el estado hasta que TikTok la prepare y descarga una publicación listada. Solo se ofrecen publicaciones de la cuenta autorizada; no se resuelven enlaces de otras cuentas ni se quita la marca de agua.
