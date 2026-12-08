# Backend de SaveClip

La app funciona sola con el **motor simulado** (`EXPO_PUBLIC_PROVIDER=mock`). Para descargar de verdad
YouTube, TikTok, Instagram y Facebook en **360p, 480p, 720p, 1080p y 4K** hace falta este backend.

## Por qué hace falta un servidor

- En YouTube, desde 720p el **audio y el video vienen separados**. Unirlos requiere `ffmpeg`, que no corre en el teléfono.
- Las plataformas cambian sus sistemas seguido. `yt-dlp` se actualiza a diario; actualizarlo en el servidor
  arregla a todos los usuarios sin publicar una nueva versión de la app.
- Algunos CDN exigen cabeceras o cookies que solo el servidor puede enviar.

## Cómo funciona

```
App ──POST /resolve {url}──▶ Backend ──yt-dlp -J──▶ plataforma
 ◀── { title, thumbnail, formats:[360p..4K] } ──┘
App ──GET /download?t=<token firmado>──▶ Backend ──ffmpeg (video/audio)──▶ MP4, MP3 o M4A
```

- `mode: "direct"`: el teléfono descarga del CDN (solo archivos con audio en CDN de `DIRECT_HOSTS`).
- `mode: "proxy"`: el backend une y entrega en streaming. **No guarda nada en disco.** Es lo normal en YouTube.
  Consume ancho de banda del servidor: ver `docs` de hosting en la Parte 3.

## Contrato

### `GET /health` → `200 { "ok": true, "uptime": 123 }`

### `POST /resolve`
Cuerpo `application/json` (máx. 4 KB): `{ "url": "https://www.youtube.com/watch?v=..." }`

Respuesta `200`:
```json
{
  "id": "abc123",
  "platform": "youtube",
  "title": "Título",
  "thumbnail": "https://...",
  "duration": 212,
  "formats": [
    { "id": "h2160", "mediaType": "video", "height": 2160, "quality": "4K", "sizeBytes": 250000000, "mime": "video/mp4", "ext": "mp4",
      "hasAudio": true, "mode": "proxy", "url": "https://tu-backend/download?t=<token>" },
    { "id": "h360", "mediaType": "video", "height": 360, "quality": "360p", "..." : "..." },
    { "id": "audio-mp3-320", "mediaType": "audio", "height": null, "bitrate": 320, "quality": "MP3 · 320 kbps",
      "mime": "audio/mpeg", "ext": "mp3", "hasAudio": true, "mode": "proxy", "url": "https://tu-backend/download?t=<token>" }
  ]
}
```
Solo se listan las resoluciones de video que el contenido **realmente tiene**. Si no hay una pista de audio disponible, no se ofrecen formatos de audio. Cuando sí la hay, se ofrecen MP3 y M4A en 128, 192 y 320 kbps.

### `GET /download?t=<token>`
Token firmado (HMAC-SHA256), válido 15 min. Responde video MP4 o audio MP3/M4A en streaming.
No hay `Content-Length`: se envía `X-Estimated-Size` y la app calcula el progreso con el tamaño estimado.
**No admite reanudación**: si se corta, la app reinicia esa descarga.

### Errores
`{ "error": { "code": "...", "message": "..." } }`

| Código | HTTP | Significado |
|---|---|---|
| `INVALID_URL` | 400 | Enlace mal formado, no https, con credenciales, IP o puerto raro |
| `UNSUPPORTED_PLATFORM` | 400 | Dominio fuera de la allowlist |
| `INVALID_TOKEN` | 401 | Token inválido o vencido |
| `PRIVATE_CONTENT` | 403 | Privado / requiere iniciar sesión |
| `NOT_AVAILABLE` | 404 | Eliminado o no existe |
| `PAYLOAD_TOO_LARGE` | 413 | Cuerpo demasiado grande |
| `DRM_PROTECTED` | 422 | Contenido con DRM (no se procesa) |
| `RATE_LIMITED` | 429 | Límite por IP o servidor ocupado |
| `RESOLVER_DOWN` | 502 | El extractor falló (la plataforma cambió o bloqueó al servidor) |
| `TIMEOUT` | 504 | El extractor tardó demasiado |

## Correr en local (para probar)

### Variables de entorno

Hay dos archivos `.env` distintos y ambos se ignoran en Git:

- En la raíz del proyecto, `.env` configura la app Expo. Solo debe contener `EXPO_PUBLIC_PROVIDER` (`mock` o `real`) y `EXPO_PUBLIC_RESOLVER_URL`. Las variables `EXPO_PUBLIC_*` se incluyen en el bundle y no deben contener secretos.
- En `backend/.env` se configura el servidor. `APP_SECRET` puede estar vacío en desarrollo (se genera uno temporal); en producción es obligatorio usar un secreto aleatorio de al menos 32 caracteres. `PUBLIC_URL` debe ser la dirección a la que el teléfono puede llegar, porque el backend la usa en los enlaces de descarga. El resto de variables tiene valores predeterminados.

Desde PowerShell, en la raíz del proyecto, crea ambos archivos solo si aún no existen:

```powershell
Copy-Item .env.example .env
Copy-Item backend\.env.example backend\.env
```

Para producción, genera un secreto con `openssl rand -hex 32` y coloca únicamente su salida en `APP_SECRET`. No escribas el comando dentro del valor.

```bash
cd backend
docker compose up --build   # incluye yt-dlp y ffmpeg
```
En Windows, también puedes ejecutar `Set-Location backend; docker compose up --build`.

Sin Docker: instala `yt-dlp` y `ffmpeg`, ejecuta `npm run build` y luego `node --env-file=.env dist/server.js` (Node 20.6+). `npm start` no carga archivos `.env` por sí solo.
Tests (no necesitan `yt-dlp` ni `ffmpeg`, usan simulados): `npm test`.

### Conectar la app
En el `.env` de la raíz, cambia los valores:
```
EXPO_PUBLIC_PROVIDER=real
EXPO_PUBLIC_RESOLVER_URL=http://192.168.1.20:8787
```
Reemplaza `192.168.1.20` por la IP LAN de la PC donde corre el backend y usa esa misma dirección en `PUBLIC_URL` dentro de `backend/.env`. No uses `localhost` desde un teléfono: apuntaría al propio teléfono. Con Expo Go se permite `http://` en desarrollo; para producción usa **HTTPS**.

## Seguridad ya incluida
- Allowlist estricta de dominios, solo https, sin IPs ni puertos (defensa SSRF).
- `yt-dlp` y `ffmpeg` se ejecutan **sin shell**, con argumentos en lista y `--` antes de la URL.
- `ffmpeg` con `-protocol_whitelist https,tls,tcp` y límite de tamaño (`-fs`).
- Tokens firmados y de corta vida; comparación en tiempo constante.
- Límite por IP, tope de descargas y extracciones simultáneas, tiempos máximos.
- Contenedor sin root, sistema de archivos de solo lectura, sin capacidades, con límites de CPU/RAM.
- Logs mínimos: método, ruta (sin token) y estado. **Nunca** enlaces ni IPs.

## Pendiente para la Parte 3 (no está resuelto aquí)
- Autenticación de la app (token de aplicación de corta vida) y Cloudflare/WAF delante.
- Protección DNS-rebinding con firewall de salida.
- Actualización automática de `yt-dlp` (reconstruir la imagen a diario o semanal).
- **YouTube bloquea con frecuencia las IP de servidores** ("confirma que no eres un bot"). El backend lo
  reporta como `RESOLVER_DOWN`. No se incluye evasión (rotación de IP, cuentas falsas): es la decisión de diseño
  de la Parte 3 y tiene riesgo de hosting y de políticas.
- Política de uso aceptable de cada hosting: algunos prohíben este tipo de servicio.

## Tablas futuras (no implementadas; solo diseño)
| Tabla | Campos clave |
|---|---|
| `users` | id, created_at, status |
| `devices` | id, user_id, app_version, platform, last_seen_at |
| `downloads` | id, user_id, platform, status, height, size_bytes, created_at (sin guardar la URL) |
| `jobs` | id, device_id, state, started_at, finished_at, error_code |
| `rate_limits` | key (device/ip), window_start, count |
| `provider_logs` | id, extractor_version, error_code, count, day (agregado, sin datos personales) |

## Migración del historial a SQLite
Hoy el historial vive en AsyncStorage (zustand persist). Si supera unos miles de registros, migrar a `expo-sqlite`
con una tabla `history(id TEXT PRIMARY KEY, page_url TEXT, platform TEXT, title TEXT, thumbnail TEXT, duration REAL,
quality TEXT, status TEXT, error TEXT, size_bytes INTEGER, created_at INTEGER, asset_id TEXT, file_path TEXT)`
e implementar `addEntry/filterEntries` (en `src/features/history/services/historyPolicy.ts`) como consultas SQL.
El resto de la app no cambia: solo usa el store.
