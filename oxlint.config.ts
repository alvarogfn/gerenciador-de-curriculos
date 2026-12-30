import { defineConfig } from 'oxlint';

export default defineConfig({
  categories: {
    correctness: 'error',
    perf: 'error',
    suspicious: 'warn',
  },
  ignorePatterns: ['build/**', 'dist/**', '.react-router/**', 'coverage/**', 'docs/**'],
  overrides: [
    {
      files: ['**/*.spec.{ts,tsx}', '**/*.test.{ts,tsx}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            paths: [
              {
                message: "Importe helpers de teste exclusivamente de '@/test/tools'.",
                name: '@testing-library/react',
              },
              {
                message: "Importe userEvent exclusivamente de '@/test/tools'.",
                name: '@testing-library/user-event',
              },
              {
                message: "Importe helpers de browser exclusivamente de '@/test/tools'.",
                name: 'vitest/browser',
              },
              {
                message: "Importe render exclusivamente de '@/test/tools'.",
                name: 'vitest-browser-react',
              },
              {
                importNames: ['describe', 'expect', 'it', 'test', 'beforeEach', 'afterEach'],
                message:
                  "Importe primitivos de teste de '@/test/tools'; use 'vitest' apenas para 'vi'.",
                name: 'vitest',
              },
            ],
          },
        ],
      },
    },
  ],
  plugins: ['typescript', 'react', 'react-perf', 'jsx-a11y', 'unicorn', 'import'],
  rules: {
    'import/no-unassigned-import': 'off',
    'react-perf/jsx-no-new-function-as-prop': 'warn',
    'react/react-in-jsx-scope': 'off',
    'typescript/no-explicit-any': 'error',
    'unicorn/filename-case': 'off',
  },
});
