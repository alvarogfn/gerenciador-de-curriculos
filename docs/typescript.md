# TypeScript

`strict: true` e `typecheck` limpo são o piso. **Zero `any`** — inclusive em
arquivos de teste.

## Dado externo é `unknown` + validação com Zod

Tudo que vem de fora do domínio tipado — respostas da OpenCode API, arquivos
importados (`.pdf`, `.docx`, `.md`, `.txt`, `.typ`), `localStorage` /
`sessionStorage`, mensagens de Web Worker e `params`/`searchParams` — entra como
`unknown` e passa por validação antes de virar tipo de domínio.

- **Payloads estruturados (IA, dossiês, reviews, configurações):** validar com
  **Zod** e derivar o tipo via `z.infer<typeof Schema>` para manter schema e
  tipo sempre sincronizados.
- **Checks simples de primitivo:** usar type guards puros (`typeof`,
  `Number.isFinite`) sem inventar valores quando o dado for inválido.
- **Proibido cast cego (`as`):** `as` só após estreitamento comprovado.

## Imports e módulos

Com `verbatimModuleSyntax: true`, tipos sempre usam `import type` /
`export type`:

```ts
// ✗ mistura tipo com import de valor
import { Resume, saveResume } from '@/services/storage/resume-repository';

// ✓
import type { Resume } from '@/db/database';
import { saveResume } from '@/services/storage/resume-repository';
```

Import relativo fica dentro da própria pasta; ao atravessar diretórios, prefira
os aliases `@/*` e `libraries/*` configurados no `tsconfig.app.json` /
`tsconfig.test.json`. Bibliotecas internas em `src/libraries/<lib>/` são sempre
importadas pela fachada única `'libraries/<lib>'`.

## Constantes de módulo e contratos explícitos

- Valores estáveis viram constantes no topo do módulo em `UPPER_SNAKE_CASE`.
- Props de componente: `export interface <ComponentName>Props` com campos
  `readonly` em ordem alfabética.
- Hooks: `<Hook>Params` e `<Hook>Return` (ou retorno explicitamente tipado).
- Contratos de engine/repositório: interfaces explícitas (como `ITypstEngine`)
  desacoplando a UI de Web Workers e Dexie.
- Toda função exportada anota o tipo de retorno (`ReactNode` em componentes,
  `Promise<...>` em repositórios e serviços assíncronos).
- Mantenha código de produção isolado de utilitários exclusivos de teste.
