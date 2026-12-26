# AGENTS.md
## Comandos Executáveis (rode nesta ordem antes de concluir qualquer tarefa)
- Instalar dependências: `pnpm install --frozen-lockfile`
- Servidor local (inclui proxy anti-CORS OpenCode): `pnpm dev`
- Type-check rápido: `pnpm exec tsc --noEmit`
- Lint no arquivo alterado: `pnpm exec eslint --fix <caminho-do-arquivo>`
- Teste unitário focado: `pnpm vitest run <caminho-do-teste>`
- Testes de navegador (Playwright/Vitest): `pnpm test:browser`
- Build de produção: `pnpm build`

## Stack e Restrições Inegociáveis
- 100% client-side no navegador (sem backend de negócio; proxy existe apenas em `vite.config.ts` dev/preview para contornar CORS da OpenCode API).
- React 19 + TypeScript strict + Vite + UnoCSS (`presetWind4` em `uno.config.ts`). Nunca instale Tailwind CSS nem CSS-in-JS.
- Roteamento: `react-router` v7 (pacote unificado `react-router`, nunca `react-router-dom`). Modais de currículo e vaga usam padrão `backgroundLocation`.
- Painéis redimensionáveis: `react-resizable-panels` v4 — importe `Group`, `Panel`, `Separator` (NUNCA `PanelGroup` ou `PanelResizeHandle`).
- Floating UI: encapsule exclusivamente em `src/components/ui/ModalRouteDialog.tsx` e `src/components/ui/Popover.tsx`.
- Persistência: Dexie v4 (`EntityTable` + `useLiveQuery`) em `src/db/`. Assets binários (PDFs/uploads) vão sempre na tabela `binaryAssets`.
- Editor e Diff: CodeMirror 6 + `@codemirror/merge` (`unifiedMergeView` com `mergeControls`).
- Compilação Typst: SEMPRE dentro de Web Worker via interface `ITypstEngine` (`src/services/typst/engine.ts`). Nunca importe WASM na thread principal.
- PDF.js: importe o worker com `import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'`. Nunca aponte o worker para CDN.

## Padrões de Código Obrigatórios
- Valide toda resposta JSON do OpenCode com schemas Zod antes de atualizar estado ou gravar no Dexie.
- Todo template ou saída Typst gerada por IA deve conter `#set document(title: ..., author: ...)`, `#set text(lang: ...)`, headings sequenciais (`=`, `==`), listas nativas e `alt:` em imagens.
- Em testes de navegador (`*.browser.test.tsx`), intercepte chamadas de rede com `page.route(...)` do Playwright; NÃO misture MSW com Vitest Browser Mode.

## Fronteiras de Permissão (Always / Ask First / Never)
- **ALWAYS:** rode `tsc --noEmit`, `eslint` nos arquivos tocados e o teste Vitest correspondente; mantenha diffs pequenos; adicione testes para novos serviços ou correções.
- **ASK FIRST:** adicionar dependências ao `package.json`, alterar versões de schema do Dexie (`db.version(...)`) ou modificar `vite.config.ts`.
- **NEVER:** commitar chaves `oc_sk_*` ou `.env`; apagar ou pular testes que falham; chamar `fetch('https://opencode.ai/...')` fora de `src/services/opencode/transport.ts`; injetar SVG/HTML no DOM sem `DOMPurify.sanitize`.
