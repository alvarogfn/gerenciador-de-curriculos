# AGENTS.md

## Comandos de verificação

```bash
pnpm install --frozen-lockfile
pnpm dev
pnpm fmt:check
pnpm lint
pnpm typecheck
pnpm test:run
pnpm build
pnpm check
```

## Arquitetura e camadas

**React 19 + TypeScript strict + React Router v7 (SSR em Node.js) + Vite + UnoCSS (`presetWind4`, `dark: 'class'`) + Dexie v4 + i18next (`pt`/`en`).** Deploy via Docker no Railway (`sleepApplication: true`, healthcheck em `/health`, proxy anti-CORS em `/api/opencode/*`).

DAG unidirecional obrigatório:

- `src/routes/` → `features/`, `components/`, `services/`, `libraries/`, `i18n/`, `hooks/`, `utils/`
- `src/features/` → `components/`, `services/`, `libraries/`, `hooks/`, `utils/`
- `src/services/` → `db/`, `stores/`, `libraries/`, `utils/`
- `src/libraries/` → **apenas** `utils/` e suas dependências externas (zero domínio)

Bibliotecas internas (`src/libraries/<lib>/`, importar **somente** via `'libraries/<lib>'`):

- `libraries/typst` — motor WASM em Web Worker, linter de acessibilidade, `useTypstCompiler`, `TypstPreviewPane`.
- `libraries/code-editor` — `CodeEditor` (CodeMirror 6) e `InlineDiffEditor` (`@codemirror/merge`).
- `libraries/document-extractor` — extratores `.pdf`/`.docx`/`.md`/`.txt`/`.typ`, escape Typst e `sanitizeHtml`.
- `libraries/bipartite-graph` — `BipartiteGraph` SVG interativo genérico.

## Regras inegociáveis

- **TypeScript:** `strict: true`, **zero `any`**, `import type` obrigatório. Dados externos entram como `unknown` e são validados com **Zod**.
- **SSR:** APIs exclusivas do navegador (`window`, `document`, `indexedDB`, `Worker`, `localStorage`, `sessionStorage`) só dentro de `ClientOnly`, `useEffect` ou handlers.
- **Encapsulamento:** não importe `@myriaddreamin/*`, `@codemirror/*`, `codemirror-lang-typst/*`, `pdfjs-dist` ou `mammoth` fora de sua biblioteca dona. Não importe `@/db/*` em `routes/`, `features/` ou `components/` (use `src/services/storage/hooks.ts`). Floating UI fica restrito a `src/components/ui/{ModalRouteDialog,ConfirmDialog,Popover}.tsx`.
- **Segurança:** sanitize SVG/HTML antes de injetar no DOM (`DOMPurify`). Nunca commite chaves `oc_sk_*` ou `.env`.
- **Testes:** Vitest Browser Mode (Chromium real). Importe primitivos de teste exclusivamente de `@/test/tools` (e `vi` de `vitest`).
- **i18n:** `pt` é a referência; `en` deve satisfazer `TranslationShape<typeof ...>`.
- **Comentários:** proibido comentário narrativo. JSDoc apenas para contrato/invariantes de APIs públicas.

## Permissões

- **ALWAYS:** rode `fmt:check`, `lint`, `typecheck` e os testes afetados; mantenha diffs mínimos e adicione specs para novas regras/bibliotecas.
- **ASK FIRST:** adicionar dependências no `package.json`, alterar versões de schema Dexie (`db.version(...)`) ou mexer no `Dockerfile`/config de deploy.
- **NEVER:** pular/apagar testes que falham, fazer imports profundos em `libraries/*/*`, ou chamar `fetch('https://opencode.ai/...')` fora de `src/services/opencode/transport.ts`.

## Git

- Commits no formato `type: description` **sem scope** (validado por `commitlint` + `lefthook`).
- Atualização com `main` via `git rebase` (sem merge).

## Índice de `docs/`

- [docs/architecture.md](docs/architecture.md) — execução SSR/Local-First e mapa de rotas
- [docs/module-boundaries.md](docs/module-boundaries.md) — `libraries/`, DAG e bloqueios de lint
- [docs/data-and-ai.md](docs/data-and-ai.md) — Dexie v4, snapshots, congelamento e OpenCode
- [docs/naming-and-structure.md](docs/naming-and-structure.md) — pastas e convenção de nomes
- [docs/typescript.md](docs/typescript.md) — strict, `unknown` + Zod, `import type`
- [docs/react-and-ssr.md](docs/react-and-ssr.md) — fronteira `ClientOnly` e encapsulamento de UI
- [docs/componentization.md](docs/componentization.md) — decomposição e inventário de UI
- [docs/styling.md](docs/styling.md) — UnoCSS `presetWind4` e modo escuro
- [docs/comments.md](docs/comments.md) — política de comentários e JSDoc
- [docs/testing-frontend.md](docs/testing-frontend.md) — Vitest Browser Mode e fronteiras mockadas
- [docs/git.md](docs/git.md) — fluxo de rebase, commits e PRs empilhadas
