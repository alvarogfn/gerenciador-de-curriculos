# React e Compatibilidade com SSR

## Fronteira SSR vs. Navegador (`ClientOnly`)

O app renderiza inicialmente no servidor Node.js (React Router v7 SSR), mas
depende fortemente de APIs exclusivas do navegador (Dexie/IndexedDB, CodeMirror
6, Web Workers, File System Access API, `sessionStorage`/`localStorage`,
`DOMPurify`, medição de painéis redimensionáveis).

- Nunca acessar `window`, `document`, `navigator`, `indexedDB`, `Worker`,
  `localStorage` ou `sessionStorage` no corpo de renderização ou na
  inicialização desprotegida de stores.
- Qualquer subárvore dependente de navegador (editor Typst, diff inline, preview
  SVG, grafo bipartido, leituras de Dexie no mount) deve ficar envolvida por
  `src/components/ui/client-only/client-only.tsx` ou inicializada apenas em
  `useEffect`, event handlers ou `clientLoader`/`clientAction`.

## Encapsulamento de bibliotecas de UI

Não reimplemente manualmente comportamentos já cobertos pelas bibliotecas da
stack:

- **Overlays, modais e popovers (`@floating-ui/react`):** usar exclusivamente
  `modal-route-dialog/`, `confirm-dialog/` e `popover/` em
  `src/components/ui/`. Proibido usar Floating UI cru em rotas ou features e
  proibido criar modais com listeners globais manuais.
- **Painéis redimensionáveis:** usar `react-resizable-panels` v4 (como no
  dashboard `/` e no estúdio `/jobs/:jobId/tailor`).
- **Editor, diff e preview:** encapsulados em `libraries/code-editor` e
  `libraries/typst` (importar somente pela fachada pública `'libraries/<lib>'`);
  adaptadores de domínio ficam em `src/features/typst-editor/`.

## Declaração, props e composição

- **Funções fora do componente:** se a função não depende de estado, props,
  contexto ou hooks, fica fora do componente (ou em `src/utils/` se
  generalizável).
- **Declaração padrão:** `function Nome({ ... }: NomeProps): ReactNode`, com
  `interface NomeProps` exportada (`readonly`, campos ordenados alfabeticamente)
  e `export { Nome };` no final do arquivo. Quando envolver um elemento HTML
  nativo, estenda `ComponentPropsWithRef<"...">` (usando `Omit` se sobrescrever
  a assinatura de uma prop nativa).
- **Polimorfismo:** quando um primitivo precisar alternar o elemento base (ex.:
  `<button>` vs `<Link>`), prefira um slot de renderização (`render`) resolvido
  por um helper puro que mescla `className`, `style`, refs e handlers sem vazar
  props exclusivas do elemento padrão.
- **Ordenação e estabilidade:** mantenha props JSX, interfaces, union types e
  exports em ordem alfabética; extraia constantes e use `useCallback`/`useMemo`
  para estabilizar handlers e cálculos derivados pesados.

## Hooks, listas e isolamento de falhas

- **Contrato Fail-Safe:** hooks de leitura/IA nunca lançam exceção no render;
  devolvem sempre `{ data, error, loading }` (com cancelamento no unmount e
  descarte de respostas fora de ordem).
- **Componentes apresentacionais:** recebem dados prontos e callbacks por props;
  variações vêm de composição e variantes semânticas tipadas, não de múltiplas
  flags booleanas.
- **Listas:** usar sempre chaves estáveis de domínio (`resume.id`, `job.id`,
  `review.id`, `snapshot.id`), nunca o índice do array.
- **Estado local:** restrito a UI isolada; fluxos de página vivem em hooks
  próprios. Isole falhas críticas de renderização com `ErrorBoundary`.
- **Helpers em `src/utils/`:** funções puras, sem React, sem hooks e sem
  mutação de estado global.
