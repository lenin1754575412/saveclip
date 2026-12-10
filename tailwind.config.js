require('tsx/cjs');

const { colors, fontFamily } = require('./src/shared/theme/tokens');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  // El modo lo controla la app (claro/oscuro/sistema) desde useColorScheme de NativeWind.
  darkMode: 'class',
  theme: {
    extend: {
      colors,
      fontFamily,
      borderRadius: {
        '4xl': 32,
      },
    },
  },
  plugins: [],
};
