# Estrutura de Pastas e Convenções de Nomenclatura

## Organização de diretórios

| Caminho                         | Conteúdo                                                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes/`                   | Entrypoints finos do React Router v7 (layouts, páginas e resource routes).                                                            |
| `src/features/<feature>/`       | Fluxos complexos de domínio com UI, estado e lógica própria (incluindo `job-detail`, `resume-detail` e `tailor-workspace`).           |
| `src/components/ui/`            | Primitivos de UI agnósticos de domínio (`button`, `badge`, `card`, `client-only`, `confirm-dialog`, `modal-route-dialog`, `popover`). |
| `src/components/layout/`        | Componentes estruturais globais (`app-header`, `language-switcher`, `settings-dialog`, `theme-toggle`).                               |
| `src/libraries/<lib>/`          | Bibliotecas internas agnósticas de domínio com fachada única (`index.ts`), `core/` sem React e `react/` com adaptadores finos.        |
| `src/services/storage/`         | Repositórios Dexie, hooks `useLiveQuery`, exportação e sincronização de pasta local.                                                  |
| `src/services/opencode/`        | Transporte e casos de uso de IA validados com Zod.                                                                                    |
| `src/services/typst/templates/` | Templates Typst iniciais do domínio.                                                                                                  |
| `src/db/`                       | Definição do banco Dexie (`database.ts`).                                                                                             |
| `src/stores/`                   | Stores de cliente (`settings-store.ts`).                                                                                              |
| `src/i18n/` e `src/locales/`    | Detecção SSR, middleware `remix-i18next` e dicionários tipados `pt`/`en`.                                                             |
| `src/utils/`                    | Funções puras compartilhadas (ex.: `sanitize.ts` encapsulando `dompurify`).                                                           |
| `src/icons/`                    | Ícones SVG customizados (`<nome>-icon.tsx` usando `currentColor`).                                                                    |
| `src/test/`                     | Hub de testes (`setup.ts`, `tools.tsx`, `stubs/`, `visual/`).                                                                         |

## Regra `kebab-case` 100% em `src/`

Todos os arquivos e diretórios dentro de `src/` usam `kebab-case` (validado automaticamente por `unicorn/filename-case` no `oxlint`).

- **Sufixos válidos:** `.spec.ts(x)`, `.test.ts(x)`, `.worker.ts`, `.server.ts`, `.client.ts` e segmentos de rota com ponto (`*.layout.tsx`, `*.list.tsx`, `*.create.tsx`, `api.opencode.ts`).
- **Exceções:** `index.ts(x)`, `*.d.ts`, arquivos de configuração na raiz e `public/`.
- **Identificadores exportados:** componentes em `PascalCase`, funções/variáveis/hooks em `camelCase`, constantes de módulo em `UPPER_SNAKE_CASE`.

## Uma subpasta por componente + spec obrigatória

Todo componente vive na própria subpasta:

```text
<componente>/
  <componente>.tsx
  <componente>.spec.tsx
  styles.ts            # obrigatório quando houver variantes visuais (cva/cx)
```

Props são declaradas em `export interface <ComponentName>Props` com campos `readonly` em ordem alfabética, estendendo `ComponentPropsWithRef<"...">` quando houver elemento HTML nativo (`Omit` se sobrescrever assinatura nativa). Declare o componente com `function Nome(...): ReactNode` e exporte com `export { Nome };` no final do arquivo.
