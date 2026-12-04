const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'backend/dist/**', '.expo/*', 'node_modules/*'],
  },
  {
    files: ['backend/**/*.ts', 'backend/**/*.mjs'],
    languageOptions: {
      globals: { Buffer: 'readonly' },
    },
  },
]);
