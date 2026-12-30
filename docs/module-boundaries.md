# Fronteiras de Módulos e Bibliotecas Internas

O repositório separa capacidades técnicas portáveis das regras de negócio e
fluxos de tela por meio de três camadas principais e um grafo de dependências
unidirecional (DAG), verificado automaticamente pelo `oxlint`.

## 1. Camadas

| Camada                    | Papel                                                                                                                  | Pode conhecer domínio?                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `src/libraries/<lib>/`    | Capacidades técnicas autocontidas e potencialmente portáveis (motores, editores, extratores, visualizações genéricas). | **Não.** Zero imports de `db/`, `stores/`, `services/`, `features/` ou `routes/`. |
| `src/services/<domínio>/` | Repositórios Dexie, prompts, validações Zod e regras de negócio específicas do produto.                                | Sim.                                                                              |
| `src/features/<domínio>/` | Fluxos de UI do produto conectando `services/`, `libraries/` e `components/ui/`.                                       | Sim.                                                                              |

## 2. Contrato de toda biblioteca em `src/libraries/<lib>/`

1. **Fachada única (`index.ts`):** consumidores externos importam
   exclusivamente de `'libraries/<lib>'`. Imports profundos
   (`libraries/<lib>/core/...`, `@/libraries/...`) são bloqueados pelo lint.
2. **Separação `core/` vs. `react/`:**
   - `core/`: lógica pura, tipos, parsers, Web Workers e wrappers sem React.
   - `react/`: adaptadores finos (hooks e componentes) com props explícitas e
     retorno tipado.
3. **Encapsulamento de dependências terceiras:** pacotes especializados
   pertencem exclusivamente à biblioteca dona e não podem ser importados fora
   dela:
   - `libraries/typst`: `@myriaddreamin/*`
   - `libraries/code-editor`: `@codemirror/*`, `codemirror-lang-typst/*`
   - `libraries/document-extractor`: `pdfjs-dist`, `mammoth`
   - `libraries/bipartite-graph`: SVG puro sem dependências externas
4. **Testes colocalizados:** cada biblioteca mantém sua própria spec de
   contrato (`*.spec.ts(x)`) usando `@/test/tools`.

## 3. Grafo de dependências (DAG unidirecional)

```text
routes/   → features/, components/, services/, libraries/, i18n/, hooks/, utils/
features/ → components/, services/, libraries/, hooks/, utils/
services/ → db/, stores/, libraries/, utils/
libraries/ → apenas utils/ e suas próprias dependências externas
```

## 4. Bloqueio automático (`oxlint.config.ts`)

As regras `no-restricted-imports` impedem automaticamente:

- Imports profundos em `libraries/<lib>/*` ou `@/libraries/*`.
- Imports de `db/`, `stores/`, `services/`, `features/` ou `routes/` a partir
  de `src/libraries/**`.
- Imports diretos de pacotes encapsulados fora da biblioteca dona.
- Imports diretos de `@/db/*` a partir de `src/routes/`, `src/features/` ou
  `src/components/` (use `src/services/storage/hooks.ts` e os repositórios).
- Imports de teste fora de `@/test/tools` em arquivos `*.spec.{ts,tsx}`.
