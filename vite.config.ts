import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import UnoCSS from 'unocss/vite';
import wasm from 'vite-plugin-wasm';

const opencodeProxy = {
  '/__opencode': {
    target: 'https://opencode.ai',
    changeOrigin: true,
    secure: true,
    rewrite: (path: string) => path.replace(/^\/__opencode/, ''),
  },
};

export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? '/gerenciador-de-curriculos/' : '/',
  plugins: [react(), UnoCSS(), wasm()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
    dedupe: [
      '@lezer/common',
      '@lezer/highlight',
      '@lezer/lr',
      '@codemirror/state',
      '@codemirror/view',
      '@codemirror/language',
    ],
  },
  worker: {
    format: 'es',
    plugins: () => [wasm()],
  },
  optimizeDeps: {
    exclude: [
      '@myriaddreamin/typst-ts-web-compiler',
      '@myriaddreamin/typst-ts-renderer',
      '@myriaddreamin/typst.ts',
    ],
  },
  server: {
    port: 5173,
    proxy: opencodeProxy,
  },
  preview: {
    port: 4173,
    proxy: opencodeProxy,
  },
  build: {
    target: 'esnext',
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    exclude: ['**/*.browser.test.tsx', 'node_modules', 'dist'],
  },
});
