import { defineConfig } from 'oxlint';

const ENCAPSULATED_EXTERNAL_PATTERNS = [
  {
    group: ['@myriaddreamin/*'],
    message: "Importe APIs Typst exclusivamente via 'libraries/typst'.",
  },
  {
    group: ['@codemirror/*', 'codemirror-lang-typst', 'codemirror-lang-typst/*'],
    message: "Importe o editor exclusivamente via 'libraries/code-editor'.",
  },
  {
    group: ['pdfjs-dist', 'pdfjs-dist/*', 'mammoth'],
    message: "Importe extratores de documento exclusivamente via 'libraries/document-extractor'.",
  },
  {
    group: ['@huggingface/transformers', '@huggingface/transformers*'],
    message: "Importe APIs Transformers.js exclusivamente via 'libraries/local-ai'.",
  },
  {
    group: ['dompurify'],
    message: "Importe sanitizeHtml/sanitizeSvg exclusivamente via '@/utils/sanitize'.",
  },
];

const DEEP_LIBRARY_IMPORT_PATTERNS = [
  {
    group: ['libraries/*/*', '@/libraries/*', '@/libraries/*/*'],
    message: "Use apenas a fachada pública 'libraries/<lib>' (imports profundos são proibidos).",
  },
];

export default defineConfig({
  categories: {
    correctness: 'error',
    perf: 'error',
    suspicious: 'warn',
  },
  ignorePatterns: ['build/**', 'dist/**', '.react-router/**', 'coverage/**', 'docs/**'],
  jsPlugins: ['eslint-plugin-perfectionist'],
  overrides: [
    {
      files: [
        'src/routes/**/*.{ts,tsx}',
        'src/features/**/*.{ts,tsx}',
        'src/components/**/*.{ts,tsx}',
      ],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              ...DEEP_LIBRARY_IMPORT_PATTERNS,
              ...ENCAPSULATED_EXTERNAL_PATTERNS,
              {
                group: ['@/db/*', '@/db'],
                message:
                  'Componentes e rotas não acessam Dexie diretamente. Use hooks/repositórios em src/services/storage/.',
              },
            ],
          },
        ],
      },
    },
    {
      excludeFiles: [
        'src/libraries/**',
        'src/routes/**',
        'src/features/**',
        'src/components/**',
        'src/utils/sanitize.ts',
      ],
      files: ['src/**/*.ts', 'src/**/*.tsx'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [...DEEP_LIBRARY_IMPORT_PATTERNS, ...ENCAPSULATED_EXTERNAL_PATTERNS],
          },
        ],
      },
    },
    {
      files: ['src/libraries/**'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              ...DEEP_LIBRARY_IMPORT_PATTERNS,
              {
                group: [
                  '@/db/*',
                  '@/stores/*',
                  '@/services/*',
                  '@/features/*',
                  '@/routes/*',
                  '**/db/*',
                  '**/stores/*',
                  '**/services/*',
                  '**/features/*',
                  '**/routes/*',
                ],
                message:
                  'Bibliotecas em src/libraries/ devem ser agnósticas de domínio (não importe db, stores, services, features ou routes).',
              },
            ],
          },
        ],
      },
    },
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
            ],
            patterns: [
              ...DEEP_LIBRARY_IMPORT_PATTERNS,
              ...ENCAPSULATED_EXTERNAL_PATTERNS,
              {
                allowImportNames: ['vi'],
                group: ['vitest'],
                message:
                  "Importe primitivos de teste de '@/test/tools'; use 'vitest' apenas para 'vi'.",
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
    'perfectionist/sort-exports': 'error',
    'perfectionist/sort-interfaces': 'error',
    'perfectionist/sort-jsx-props': 'error',
    'perfectionist/sort-named-exports': 'error',
    'perfectionist/sort-object-types': 'error',
    'perfectionist/sort-objects': 'error',
    'perfectionist/sort-union-types': 'error',
    'react-perf/jsx-no-jsx-as-prop': 'warn',
    'react-perf/jsx-no-new-array-as-prop': 'warn',
    'react-perf/jsx-no-new-function-as-prop': 'off',
    'react-perf/jsx-no-new-object-as-prop': 'warn',
    'react/react-in-jsx-scope': 'off',
    'typescript/no-explicit-any': 'error',
    'unicorn/filename-case': ['error', { case: 'kebabCase' }],
  },
});
