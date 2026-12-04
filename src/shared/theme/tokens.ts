/**
 * Fuente única de verdad del sistema de diseño.
 * Está en CommonJS para que tailwind.config.js (Node) y la app (Metro) lo compartan.
 *
 * Paleta tomada del moodboard:
 *  Primary   #FF4757  | Secondary #FFA502  | Tertiary #222734  | Neutral #0C0E12
 *  Headline/Label: Space Grotesk  | Body: Inter
 */

const primary = {
  50: '#FFF0F1',
  100: '#FFDFE1',
  200: '#FFB3B8',
  300: '#FF8C95',
  400: '#FF6B77',
  500: '#FF4757',
  600: '#E03447',
  700: '#C21F36',
  800: '#8F1327',
  900: '#5C0B19',
  950: '#3A0510',
};

const secondary = {
  50: '#FFF8E6',
  100: '#FFEDC2',
  200: '#FFD88A',
  300: '#FFC25C',
  400: '#FFB32B',
  500: '#FFA502',
  600: '#D98A00',
  700: '#A86A00',
  800: '#774A00',
  900: '#4A2E00',
  950: '#2A1A00',
};

const tertiary = {
  50: '#EEF1FF',
  100: '#DDE1F5',
  200: '#C3C8DC',
  300: '#A5ABC0',
  400: '#7A8196',
  500: '#555C70',
  600: '#3E4456',
  700: '#2F3545',
  800: '#222734',
  900: '#171B26',
  950: '#0F121A',
};

const neutral = {
  50: '#F4F4F6',
  100: '#E6E6EA',
  200: '#C8C8CF',
  300: '#A3A4AB',
  400: '#7B7C83',
  500: '#5A5B61',
  600: '#3F4045',
  700: '#2B2C31',
  800: '#1E1F23',
  900: '#15161A',
  950: '#0C0E12',
};

/** Tokens semánticos: cada uno trae su variante `dark` (uso: `bg-surface dark:bg-surface-dark`). */
const semantic = {
  background: { DEFAULT: neutral[50], dark: neutral[950] },
  surface: { DEFAULT: '#FFFFFF', dark: neutral[800] },
  'surface-alt': { DEFAULT: neutral[100], dark: neutral[700] },
  outline: { DEFAULT: neutral[200], dark: '#2A2B31' },
  content: {
    DEFAULT: neutral[950],
    dark: neutral[100],
    muted: neutral[500],
    'muted-dark': neutral[400],
  },
  success: '#2ED573',
  warning: secondary[500],
  error: '#FF6B6B',
  info: '#4DA3FF',
};

const colors = { primary, secondary, tertiary, neutral, ...semantic };

/** Un archivo de fuente por peso: en React Native no se sintetizan los pesos. */
const fontFamily = {
  headline: ['SpaceGrotesk_700Bold'],
  'headline-medium': ['SpaceGrotesk_500Medium'],
  label: ['SpaceGrotesk_500Medium'],
  'label-bold': ['SpaceGrotesk_600SemiBold'],
  body: ['Inter_400Regular'],
  'body-medium': ['Inter_500Medium'],
  'body-semibold': ['Inter_600SemiBold'],
};

/** Valores crudos para lugares donde no se puede usar className (íconos, status bar, etc.). */
const lightTheme = {
  background: neutral[50],
  surface: '#FFFFFF',
  surfaceAlt: neutral[100],
  outline: neutral[200],
  content: neutral[950],
  contentMuted: neutral[500],
  primary: primary[500],
  onPrimary: '#FFFFFF',
  accent: primary[600],
};

const darkTheme = {
  background: neutral[950],
  surface: neutral[800],
  surfaceAlt: neutral[700],
  outline: '#2A2B31',
  content: neutral[100],
  contentMuted: neutral[400],
  primary: primary[200],
  onPrimary: primary[900],
  accent: primary[200],
};

/** Degradado de marca (botón principal y barras de progreso): primario -> secundario. */
const brandGradient: [string, string] = [primary[500], secondary[500]];

export { brandGradient, colors, fontFamily, lightTheme, darkTheme };
export const palettes = { primary, secondary, tertiary, neutral };
