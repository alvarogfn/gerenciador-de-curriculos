# AGENTS.md

## Comandos de verificação

```bash
pnpm install --frozen-lockfile
pnpm dev
pnpm fmt:check
pnpm lint
pnpm typecheck
pnpm test:run
pnpm test:visual
pnpm build
pnpm check
```

## Arquitetura e camadas

**React 19 + TypeScript strict + React Router v7 (SSR em Node.js) + Vite + UnoCSS (`presetWind4`, `dark: 'class'`, `@iconify-json/material-symbols`) + `cva`/`cx` (`cva@1.0.0-beta.12`) + Dexie v4 + `remix-i18next` v8 (`pt`/`en` sem prefixo de rota).** Deploy via Docker no Railway (`sleepApplication: true`, healthcheck em `/health`, proxy anti-CORS em `/api/opencode/*`).

DAG unidirecional obrigatório:

- `src/routes/` → entrypoints finos → `features/`, `components/`, `services/`, `libraries/`, `i18n/`, `hooks/`, `utils/`
- `src/features/` → `components/`, `services/`, `libraries/`, `hooks/`, `utils/` (inclui `job-detail`, `resume-detail` e `tailor-workspace`)
- `src/services/` → `db/`, `stores/`, `libraries/`, `utils/`
- `src/libraries/` → **apenas** `utils/` e suas dependências externas (zero domínio, zero imports entre bibliotecas irmãs)

Bibliotecas internas (`src/libraries/<lib>/`, importar **somente** via `'libraries/<lib>'`):

- `libraries/typst` — motor WASM em Web Worker, linter de acessibilidade, `useTypstCompiler`, `TypstPreviewPane`.
- `libraries/code-editor` — `CodeEditor` (CodeMirror 6) e `InlineDiffEditor` (`@codemirror/merge`).
- `libraries/document-extractor` — extratores `.pdf`/`.docx`/`.md`/`.txt`/`.typ` e escape Typst.
- `libraries/bipartite-graph` — `BipartiteGraph` SVG interativo genérico.

## Regras inegociáveis

- **Nomenclatura e componentes:** 100% `kebab-case` em `src/` (`unicorn/filename-case`). Uma subpasta por componente (`<nome>/<nome>.tsx`, `<nome>.spec.tsx` obrigatória, `styles.ts` com `cva`/`cx` quando houver variantes visuais). O `uno.config.ts` inclui `src/**/styles.ts` em `content.pipeline.include`.
- **TypeScript e lint:** `strict: true`, **zero `any`**, `import type` obrigatório, ordenação alfabética (`perfectionist/*`) como erro. `react-perf/jsx-no-new-function-as-prop` é desligada globalmente para botões/formulários e imposta como `'error'` em `src/libraries/*/react/**`. Dados externos entram como `unknown` e são validados com **Zod** (ou type guards como `isSupportedLocale`).
- **SSR:** APIs exclusivas do navegador (`window`, `document`, `indexedDB`, `Worker`, `localStorage`, `sessionStorage`) só dentro de `ClientOnly`, `useEffect` ou handlers.
- **Encapsulamento:** não importe `@myriaddreamin/*`, `@codemirror/*`, `codemirror-lang-typst/*`, `pdfjs-dist` ou `mammoth` fora de sua biblioteca dona. Não importe `dompurify` fora de `src/utils/sanitize.ts`. Não importe `@/db/*` em `routes/`, `features/` ou `components/` (use `src/services/storage/hooks.ts`). Floating UI fica restrito a `src/components/ui/{modal-route-dialog,confirm-dialog,popover}/`.
- **Segurança:** sanitize SVG/HTML via `sanitizeSvg`/`sanitizeHtml` (`@/utils/sanitize`) antes de injetar no DOM. Nunca commite chaves `oc_sk_*` ou `.env`.
- **Testes:** Vitest Browser Mode (Chromium real). Importe primitivos exclusivamente de `@/test/tools` (e `vi` de `vitest`). Snapshots visuais ficam isolados em `src/test/visual/` (`pnpm test:visual`).
- **i18n:** sem prefixo em `src/routes.ts`; `pt` é a referência e `en` deve satisfazer `TranslationShape<typeof ...>`.
- **Comentários:** proibido comentário narrativo. JSDoc apenas para contrato/invariantes de APIs públicas.

## Permissões

- **ALWAYS:** rode `fmt:check`, `lint`, `typecheck` e os testes afetados; mantenha diffs mínimos e adicione specs para novas regras/bibliotecas/componentes.
- **ASK FIRST:** adicionar dependências no `package.json`, alterar versões de schema Dexie (`db.version(...)`) ou mexer no `Dockerfile`/config de deploy.
- **NEVER:** pular/apagar testes que falham, fazer imports profundos em `libraries/*/*`, chamar `fetch('https://opencode.ai/...')` fora de `src/services/opencode/transport.ts`, ou usar `--no-verify`.

## Git

- Commits no formato `type: description` **sem scope** (validado por `commitlint` + `lefthook`).
- Atualização com `main` via `git rebase` (sem merge).

## Índice de `docs/`

- [docs/architecture.md](docs/architecture.md) — execução SSR/Local-First e mapa de rotas
- [docs/module-boundaries.md](docs/module-boundaries.md) — `libraries/`, `src/utils/sanitize.ts`, DAG e bloqueios de lint
- [docs/data-and-ai.md](docs/data-and-ai.md) — Dexie v4, snapshots, congelamento e OpenCode
- [docs/naming-conventions.md](docs/naming-conventions.md) — `kebab-case`, pastas e 1 subpasta por componente
- [docs/typescript.md](docs/typescript.md) — strict, `unknown` + Zod, `import type`
- [docs/react-and-ssr.md](docs/react-and-ssr.md) — fronteira `ClientOnly` e encapsulamento de UI
- [docs/componentization.md](docs/componentization.md) — decomposição e inventário de UI
- [docs/styling.md](docs/styling.md) — UnoCSS `presetWind4`, `cva`/`cx`, ícones `material-symbols` e modo escuro
- [docs/i18n.md](docs/i18n.md) — `remix-i18next` v8 sem prefixo de rota e `LanguageSwitcher`
- [docs/comments.md](docs/comments.md) — política de comentários e JSDoc
- [docs/testing-frontend.md](docs/testing-frontend.md) — Vitest Browser Mode, `src/test/tools.tsx` e testes visuais
- [docs/git.md](docs/git.md) — fluxo de rebase, commits e PRs empilhadas
