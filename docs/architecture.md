# Arquitetura e Modelo de Execução

O **Gerenciador de Currículos** roda em **React 19 + TypeScript strict + React
Router v7 (Framework Mode com SSR em Node.js) + Vite + UnoCSS (`presetWind4`)**,
empacotado via Docker multi-stage e hospedado no **Railway**
(`sleepApplication: true`, healthcheck em `src/routes/health.ts` e
anti-indexação via `robots.txt` / `X-Robots-Tag`).

Apesar do SSR, **toda a persistência e lógica de negócio são Local-First no
navegador**:

| Camada                  | Onde roda                                               | Responsabilidade                                                                                                                                                       |
| ----------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SSR + Resource Routes   | Servidor Node.js                                        | Render inicial, `/health` (`src/routes/health.ts`) e proxy anti-CORS `/api/opencode/*` (`src/routes/api.opencode.ts`). **Sem banco nem regra de negócio no servidor.** |
| Persistência            | Navegador (IndexedDB via Dexie v4)                      | Banco local em `src/db/database.ts` (`version(3)`) acessado por repositórios em `src/services/storage/`.                                                               |
| Bibliotecas internas    | `src/libraries/*`                                       | Capacidades agnósticas e portáveis (`typst`, `code-editor`, `document-extractor`, `bipartite-graph`), importadas exclusivamente via `'libraries/<lib>'`.               |
| Compilação Typst        | Web Worker (`src/libraries/typst/core/typst.worker.ts`) | Compilação isolada (`@myriaddreamin/typst.ts`, Typst >= 0.14 com Tagged PDF) e sanitização SVG via `sanitizeSvg` (`src/utils/sanitize.ts`).                            |
| IA (OpenCode)           | Cliente → Proxy `/api/opencode/*`                       | Classificação, edição cirúrgica, transferência de template e pesquisa web em `src/services/opencode/`, com validação estrita via **Zod**.                              |
| i18n                    | SSR + Cliente (`src/i18n/`, `src/locales/`)             | Detecção `Cookie (lng)` → `Accept-Language` → `"pt"`, dicionários `pt`/`en` tipados e troca instantânea via `LanguageSwitcher`.                                        |
| Preferências e segredos | Cliente (`src/stores/settings-store.ts`)                | API key (`sessionStorage`/`localStorage`) e seleção de modelos.                                                                                                        |

## Mapa de rotas (`src/routes.ts`)

- `/` (`home.tsx`) — Dashboard em 2 colunas redimensionáveis (`30%` / `70%` com
  `react-resizable-panels` v4).
- `/master-resume` (`master-resume.tsx`) — Currículo Mestre estruturado (fonte
  da verdade para aterramento da IA; exportável em `.md`, `.pdf` e `.typ`).
- `/resumes` (`resumes.layout.tsx` + `<Outlet />`):
  - index (`resumes.list.tsx`) — card compacto à esquerda + grid responsivo
    (1/2/3 colunas).
  - `create` (`resumes.create.tsx`) — criação/importação de currículo.
  - `:resumeId` (`resume.tsx` → `src/features/resumes/resume-detail/`) — editor
    Typst, preview e histórico de versões.
- `/jobs` (`jobs.layout.tsx` + `<Outlet />`):
  - index (`jobs.list.tsx`) — listagem de vagas.
  - `create` (`jobs.create.tsx`) — cadastro de vaga.
  - `:jobId` (`job.tsx` → `src/features/jobs/job-detail/`) — ranking, pesquisa
    web e vinculação/congelamento de candidatura.
  - `:jobId/tailor` (`tailor.tsx` → `src/features/tailor/tailor-workspace/`) —
    estúdio de 3 colunas com prompt IA, reavaliação de match e snapshots.
  - `:jobId/resume/:resumeId/reviews` (`jobs.reviews.tsx`) — histórico de
    avaliações por IA.
  - `:jobId/resume/:resumeId/reviews/:reviewId` (`jobs.review-detail.tsx`) —
    relatório estruturado (score, 4 métricas, pontos fortes, melhorias e
    keywords).
- `/matches` (`matches.tsx`) — grafo bipartido SVG interativo currículo ↔ vaga.
- `/api/opencode/*` (`api.opencode.ts`) — proxy transparente anti-CORS para a
  OpenCode API.
- `/health` (`health.ts`) — endpoint de healthcheck do Railway.
