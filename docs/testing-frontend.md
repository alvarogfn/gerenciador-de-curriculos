# Testes

Estratégia focada no que realmente pode quebrar em um app Local-First com IA e
compilação Typst no navegador, seguindo os princípios da Testing Library.

## 1. Unitários (alta prioridade nos invariantes de domínio)

Testar isoladamente, sem DOM:

- **Schemas Zod e parsers (`src/services/opencode/`):** payloads válidos, campos
  faltantes, JSON malformado e fallbacks.
- **Regras de negócio de storage (`src/services/storage/`):** invalidação de
  cache de match por hash SHA-256, isolamento de `binaryAssets`, bloqueio de
  vagas congeladas (`appliedResumeId`) e criação automática de snapshot
  pré-edição/restauração.
- **Motor Typst e acessibilidade (`src/services/typst/`):** regras do
  `accessibilityLinter.ts` e descarte de compilações obsoletas por `compileId`.
- **Exportação e extração:** `masterResumeExport.ts` (`.md`/`.typ`) e
  `fileExtractors.ts`.

## 2. Componentes e acessibilidade

- Trabalhar com **nós do DOM**, nunca com instâncias internas de componente.
- Consultar elementos pelo que o usuário vê (`getByRole`, `getByLabelText`,
  `getByText`) e simular interações com `user-event`.
- Priorizar interações críticas: abertura, fechamento, teclado (`Escape`/`Tab`)
  e foco de `ModalRouteDialog`, `ConfirmDialog` (vincular/desvincular vaga) e
  `Popover`; alternância de tema (`ThemeToggle`); estados vazio, carregando e
  erro.
- **Não medir CSS individual (`getComputedStyle`) nem afirmar nomes internos de
  classes** em specs de componente.

## 3. Fronteiras mockadas

- **OpenCode API:** mockar exclusivamente na fronteira de `transport.ts` (nunca
  espalhar mocks de `fetch` pelos componentes).
- **Typst Engine:** injetar dublê que implemente `ITypstEngine` em testes de
  editor/preview para manter a suíte rápida e determinística.
- **Dexie:** usar banco isolado por teste com limpeza entre casos.

## Ordem de verificação e CI

1. Análise estática (formatação, lint e typecheck).
2. Testes unitários e de componente.
3. Acessibilidade.
4. Build de produção (incluindo SSR).
