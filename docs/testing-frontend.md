# Testes Frontend (Vitest Browser Mode)

A suíte roda em **Chromium real** via Vitest Browser Mode (`@vitest/browser-playwright`), sem `jsdom` e sem `fake-indexeddb`.

## Hub central (`src/test/`)

- `src/test/setup.ts` — carrega `virtual:uno.css` e limpa todas as tabelas do Dexie, `localStorage` e `sessionStorage` no `afterEach`.
- `src/test/tools.tsx` — única origem de primitivos de teste em specs (imposto via `no-restricted-imports` no `oxlint.config.ts`):
  - Re-exporta de `vitest`: `afterAll`, `afterEach`, `beforeAll`, `beforeEach`, `describe`, `expect`, `it`, `test`.
  - Re-exporta de `vitest/browser`: `page`, `userEvent`.
  - Exporta `render` envolvido em `I18nextProvider` em memória com suporte à opção `{ locale }`.
  - O import direto de `vitest` é permitido **apenas** para `vi`.
- `src/test/stubs/typst-engine-stub.ts` — dublê determinístico de `ITypstEngine` para evitar compilar WASM em testes de UI.

## Isolamento e fronteiras

- **Dexie v4:** roda sobre IndexedDB real do Chromium e é limpo automaticamente a cada teste.
- **OpenCode API:** mockar exclusivamente na fronteira de `src/services/opencode/transport.ts` com `vi.mock`.
- **Bibliotecas internas (`src/libraries/`):** specs devem exercitar também os componentes React (`TypstPreviewPane`, `CodeEditor`, `InlineDiffEditor`, `BipartiteGraph`) através da fachada `index.ts`.
- **Specs de componente:** validar comportamento e acessibilidade via `page.getByRole` / `userEvent` — **não** afirmar estilos computados (`getComputedStyle`) nem classes CSS visuais.

## Testes visuais (`toMatchScreenshot`)

Os testes visuais ficam isolados em `src/test/visual/pages.spec.tsx` e rodam com configuração própria (`vitest.visual.config.ts`), **fora** do `pnpm test:run`:

- `pnpm test:visual` — executa snapshots contra baselines em `src/test/visual/__screenshots__/`.
- `pnpm test:visual:update` — atualiza os baselines intencionalmente.
- Sempre semear dados determinísticos no Dexie e desabilitar transições/animações CSS para evitar flake.

## Comandos

```bash
pnpm test              # watch mode
pnpm test:run          # suíte unitária e de componentes (exclui src/test/visual/**)
pnpm test:cov          # cobertura v8
pnpm test:visual       # snapshots visuais (Chromium real)
pnpm test:visual:update
```
