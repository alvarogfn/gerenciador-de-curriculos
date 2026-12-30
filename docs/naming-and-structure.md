# Estrutura de Pastas e Nomenclatura

## Organização de diretórios

| Caminho | Conteúdo |
| --- | --- |
| `src/routes/` | Módulos de rota do React Router v7 (layouts, páginas, modais de rota e resource routes). |
| `src/features/<feature>/` | Módulos complexos de domínio com UI + estado + lógica própria (ex.: `src/features/typst-editor/`). |
| `src/components/ui/` | Primitivos de UI agnósticos de domínio (`ModalRouteDialog`, `ConfirmDialog`, `Popover`, `ClientOnly`). |
| `src/components/layout/` | Componentes estruturais globais (`ThemeToggle`, cabeçalhos, navegação). |
| `src/services/storage/` | Repositórios Dexie, extratores de arquivo, exportação e sincronização de pasta local. |
| `src/services/opencode/` | Transporte e casos de uso de IA validados com Zod. |
| `src/services/typst/` | Interface do motor Typst e linter de acessibilidade. |
| `src/db/` | Definição do banco Dexie (`database.ts`) e schemas de persistência. |
| `src/stores/` | Stores de cliente (`settingsStore.ts`). |
| `src/workers/` | Web Workers (`typst.worker.ts`). |
| `src/hooks/` | Hooks genéricos reutilizáveis. |
| `src/utils/` | Funções puras sem dependência de React ou Dexie. |

## Convenção de nomes de arquivo

| Tipo | Convenção | Exemplos |
| --- | --- | --- |
| Diretórios | `kebab-case` | `src/features/typst-editor/`, `src/services/opencode/` |
| Rotas (`src/routes/`) | `kebab-case` com ponto para aninhamento | `master-resume.tsx`, `resumes.list.tsx`, `jobs.review-detail.tsx`, `api.opencode.ts` |
| Componentes React | `PascalCase.tsx` | `ModalRouteDialog.tsx`, `TypstCodeEditor.tsx`, `ThemeToggle.tsx` |
| Serviços, repositórios, stores e utilitários | `camelCase.ts` | `resumeRepository.ts`, `surgicalEditor.ts`, `accessibilityLinter.ts`, `settingsStore.ts` |
| Web Workers | `kebab-case.worker.ts` | `typst.worker.ts` |
| Testes | `<mesmo-nome>.spec.ts(x)` | `classifier.spec.ts`, `ConfirmDialog.spec.tsx` |

Componentes exclusivos de uma rota ou feature nascem junto dela e só sobem para
`src/components/ui/` quando surgir um segundo consumidor real. Em `src/routes/`,
mantenha entrypoints leves em `kebab-case` e delegue views pesadas para
`src/features/<domínio>/` conforme crescerem.
