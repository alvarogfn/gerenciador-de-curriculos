import { fileURLToPath, URL } from 'node:url';
import { reactRouter } from '@react-router/dev/vite';
import UnoCSS from 'unocss/vite';
import { defineConfig } from 'vitest/config';
import wasm from 'vite-plugin-wasm';

const isVitest = Boolean(process.env.VITEST);

export default defineConfig({
  build: {
    target: 'esnext',
  },
  optimizeDeps: {
    exclude: [
      '@myriaddreamin/typst-ts-web-compiler',
      '@myriaddreamin/typst-ts-renderer',
      '@myriaddreamin/typst.ts',
      'onnxruntime-node',
      'sharp',
    ],
    include: ['@huggingface/transformers'],
  },
  plugins: [UnoCSS(), wasm(), !isVitest && reactRouter()].filter(Boolean),
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      libraries: fileURLToPath(new URL('./src/libraries', import.meta.url)),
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
  server: {
    port: 5173,
  },
  test: {
    environment: 'node',
    exclude: ['**/*.browser.test.tsx', 'node_modules', 'dist', 'build'],
    globals: true,
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
  },
  worker: {
    format: 'es',
    plugins: () => [wasm()],
  },
});
