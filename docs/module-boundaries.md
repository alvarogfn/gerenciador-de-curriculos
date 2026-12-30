# Fronteiras de Módulo (`libraries/`, `services/`, `features/`)

## Grafo de dependências (DAG unidirecional)

- `src/routes/` → `features/`, `components/`, `services/`, `libraries/`, `i18n/`, `hooks/`, `utils/`
- `src/features/` → `components/`, `services/`, `libraries/`, `hooks/`, `utils/`
- `src/services/` → `db/`, `stores/`, `libraries/`, `utils/`
- `src/libraries/` → **apenas** `utils/` e suas próprias dependências externas (zero acoplamento de domínio e zero imports entre bibliotecas irmãs)

## Bibliotecas internas (`src/libraries/<lib>/`)

Importe **somente** via fachada pública (`import { ... } from 'libraries/<lib>'`). Imports profundos (`libraries/<lib>/core/...`) são bloqueados pelo `oxlint`.

Cada biblioteca separa:

- `core/` — lógica pura, workers, parsers e tipos (sem React).
- `react/` — adaptadores finos (hooks e componentes com dados puros e callbacks).

| Biblioteca                     | Responsabilidade                                                                           | Dependências encapsuladas                |
| ------------------------------ | ------------------------------------------------------------------------------------------ | ---------------------------------------- |
| `libraries/typst`              | Motor WASM em Web Worker, linter de acessibilidade, `useTypstCompiler`, `TypstPreviewPane` | `@myriaddreamin/*`                       |
| `libraries/code-editor`        | `CodeEditor` e `InlineDiffEditor`                                                          | `@codemirror/*`, `codemirror-lang-typst` |
| `libraries/document-extractor` | Extratores `.pdf`/`.docx`/`.md`/`.txt`/`.typ`, escape Typst                                | `pdfjs-dist`, `mammoth`                  |
| `libraries/bipartite-graph`    | `BipartiteGraph` SVG interativo genérico                                                   | —                                        |

## Centralização de `DOMPurify`

Como tanto `libraries/typst` (SVG) quanto `libraries/document-extractor` (HTML) exigem sanitização, o wrapper de `DOMPurify` vive em **`src/utils/sanitize.ts`** (`sanitizeHtml` e `sanitizeSvg`). Imports diretos de `dompurify` fora de `src/utils/sanitize.ts` são bloqueados pelo `oxlint`.

## Bloqueios automáticos no `oxlint.config.ts`

1. Imports profundos em `libraries/*/*` ou `@/libraries/*`.
2. Imports de `db/`, `stores/`, `services/`, `features/` ou `routes/` a partir de `src/libraries/**`.
3. Imports diretos de `@myriaddreamin/*`, `@codemirror/*`, `codemirror-lang-typst`, `pdfjs-dist`, `mammoth` ou `dompurify` fora de seu módulo dono.
4. Imports de `@/db/*` em `src/routes/`, `src/features/` ou `src/components/` (use `src/services/storage/hooks.ts`).
5. Em `**/*.spec.{ts,tsx}`, todos os primitivos de teste vêm de `@/test/tools` (`vitest` permitido apenas para `vi`).
