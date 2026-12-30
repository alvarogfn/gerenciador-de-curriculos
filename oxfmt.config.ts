import { defineConfig } from 'oxfmt';

export default defineConfig({
  ignorePatterns: ['build/**', 'dist/**', '.react-router/**', 'coverage/**', 'pnpm-lock.yaml'],
  printWidth: 100,
  semi: true,
  singleQuote: true,
  trailingComma: 'all',
});
