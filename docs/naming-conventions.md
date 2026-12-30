# Estrutura de Pastas e Nomenclatura

## Organização de diretórios

| Caminho                         | Conteúdo                                                                                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/routes/`                   | Módulos de rota do React Router v7 (layouts, páginas, modais de rota e resource routes).                                                                     |
| `src/libraries/<lib>/`          | Bibliotecas internas agnósticas de domínio (`index.ts`, `core/`, `react/`, `*.spec.ts(x)`): `typst`, `code-editor`, `document-extractor`, `bipartite-graph`. |
| `src/features/<feature>/`       | Módulos complexos de domínio com UI + estado + lógica própria (ex.: `src/features/typst-editor/`, `src/features/tailor/`).                                   |
| `src/components/ui/`            | Primitivos de UI agnósticos de domínio (`ModalRouteDialog`, `ConfirmDialog`, `Popover`, `ClientOnly`).                                                       |
| `src/components/layout/`        | Componentes estruturais globais (`ThemeToggle`, `LanguageSwitcher`, `AppHeader`).                                                                            |
| `src/services/storage/`         | Repositórios Dexie, exportação e sincronização de pasta local.                                                                                               |
| `src/services/opencode/`        | Transporte e casos de uso de IA validados com Zod.                                                                                                           |
| `src/services/typst/templates/` | Templates Typst de currículo (domínio).                                                                                                                      |
| `src/i18n/` & `src/locales/`    | Detecção SSR/cliente de idioma, middleware e dicionários tipados (`pt`/`en`).                                                                                |
| `src/db/`                       | Definição do banco Dexie (`database.ts`) e schemas de persistência.                                                                                          |
| `src/stores/`                   | Stores de cliente (`settingsStore.ts`).                                                                                                                      |
| `src/test/`                     | Setup global, stubs (`typstEngineStub.ts`) e hub `tools.tsx` para Vitest Browser Mode.                                                                       |
| `src/hooks/`                    | Hooks genéricos reutilizáveis.                                                                                                                               |
| `src/utils/`                    | Funções puras sem dependência de React ou Dexie.                                                                                                             |

## Convenção de nomes de arquivo

| Tipo                                         | Convenção                               | Exemplos                                                                                 |
| -------------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------- |
| Diretórios                                   | `kebab-case`                            | `src/features/typst-editor/`, `src/services/opencode/`                                   |
| Rotas (`src/routes/`)                        | `kebab-case` com ponto para aninhamento | `master-resume.tsx`, `resumes.list.tsx`, `jobs.review-detail.tsx`, `api.opencode.ts`     |
| Componentes React                            | `PascalCase.tsx`                        | `ModalRouteDialog.tsx`, `TypstCodeEditor.tsx`, `ThemeToggle.tsx`                         |
| Serviços, repositórios, stores e utilitários | `camelCase.ts`                          | `resumeRepository.ts`, `surgicalEditor.ts`, `accessibilityLinter.ts`, `settingsStore.ts` |
| Web Workers                                  | `kebab-case.worker.ts`                  | `typst.worker.ts`                                                                        |
| Testes                                       | `<mesmo-nome>.spec.ts(x)`               | `classifier.spec.ts`, `ConfirmDialog.spec.tsx`                                           |

Componentes exclusivos de uma rota ou feature nascem junto dela e só sobem para
`src/components/ui/` quando surgir um segundo consumidor real. Em `src/routes/`,
mantenha entrypoints leves em `kebab-case` e delegue views pesadas para
`src/features/<domínio>/` conforme crescerem.
