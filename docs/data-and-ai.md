# Persistência Local-First, Typst e Camada de IA

Componentes de UI não acessam `db` (Dexie) diretamente, não chamam `fetch` para
a OpenCode API e não manipulam o Worker Typst inline. Todo acesso passa pelas
camadas dedicadas em `src/services/`.

## 1. Persistência (Dexie v4 — `src/db/database.ts`)

O banco segue evolução **não destrutiva** (atualmente `version(3)`). Ao criar
uma nova versão de schema, nunca remova nem reescreva versões anteriores sem
função `upgrade()` explícita.

| Tabela            | Responsabilidade e invariante                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| `resumes`         | Documentos `.typ` e esboços importados (`.pdf`, `.docx`, `.md`, `.txt`).                           |
| `jobs`            | Vagas, status de candidatura e congelamento (`appliedResumeId`, `appliedAt`).                      |
| `matches`         | Cache de aderência (`${jobId}::${resumeId}`), invalidado por hash SHA-256 do conteúdo.             |
| `reviewRuns`      | Histórico **imutável** de relatórios estruturados por IA (nunca sobrescrever uma execução antiga). |
| `snapshots`       | Histórico leve de versões dos currículos (`manual`, `ai-prompt`, `restore`).                       |
| `masterProfile`   | Registro singleton (`id: 'default'`) do Currículo Mestre estruturado.                              |
| `researchReports` | Dossiês de pesquisa web (empresa, Glassdoor, LinkedIn, entrevista).                                |
| `binaryAssets`    | Blobs pesados (PDFs enviados/compilados), **sempre isolados das queries de listagem**.             |
| `handles`         | Handle de pasta local (File System Access API), com fallback obrigatório para download.            |

### Regras de repositório (`src/services/storage/`)

- Toda leitura/escrita passa pelos repositórios (`resume-repository.ts`,
  `job-repository.ts`, `snapshot-repository.ts`), hooks (`hooks.ts`) e
  utilitários dedicados (`local-folder-sync.ts`, `master-resume-export.ts`).
- **Listagens nunca carregam `binaryAssets`:** busque metadados em `resumes` e
  carregue blobs sob demanda apenas na visualização ou exportação.
- **Vagas congeladas:** quando `job.appliedResumeId` está definido, mutações de
  reclassificação e desvinculação são bloqueadas por padrão; qualquer alteração
  exige confirmação explícita via `ConfirmDialog`.
- **Snapshots de segurança:** toda edição por IA (`surgical-editor.ts`) e toda
  restauração de versão (`version-history-panel.tsx`) cria snapshot automático
  antes de gravar a nova versão.

## 2. Camada de IA (`src/services/opencode/`)

Toda chamada à OpenCode API passa obrigatoriamente por `transport.ts` →
`/api/opencode/*` (`src/routes/api.opencode.ts`):

- **Proxy sem estado:** `api.opencode.ts` apenas repassa a requisição no
  servidor Node.js para contornar CORS; nunca armazena API keys nem contém
  regras de negócio.
- **Validação estrita com Zod:** toda resposta JSON da IA entra como `unknown` e
  é validada por schema Zod antes de chegar à UI ou ao Dexie.
- **Aterramento no Currículo Mestre:** `classifier.ts` e `surgical-editor.ts`
  usam `masterProfile` (`id: 'default'`) como fonte factual de verdade para
  evitar invenção de experiências.
- **Separação por caso de uso:**
  - `classifier.ts` — aderência %, geração de `ReviewRun` estruturado, cache por
    SHA-256 e bloqueio automático para vagas congeladas (`appliedResumeId`).
  - `surgical-editor.ts` — edição pontual consciente da seleção + snapshot
    automático pré-edição.
  - `template-transfer.ts` — adaptação de esboços para o layout Typst escolhido.
  - `job-research.ts` — pesquisa web estruturada (empresa, Glassdoor, LinkedIn e
    entrevista).

## 3. Motor Typst, Editor e Acessibilidade (`libraries/typst` + `libraries/code-editor` + `src/features/typst-editor/`)

- Toda compilação passa pela fachada `libraries/typst` (`ITypstEngine` delegando
  para `core/typst.worker.ts`, nunca bloqueando a main thread).
- **Proteção contra race condition:** cada compilação recebe um `compileId`
  monotônico; resultados com `compileId` obsoleto são descartados.
- **Segurança de preview:** todo SVG retornado pelo compilador passa por
  `sanitizeSvg` (`src/utils/sanitize.ts`) dentro de `TypstPreviewPane` antes de
  ser injetado no DOM.
- **Acessibilidade de PDF:** manter compatibilidade com Tagged PDF (Typst >=
  0.14) e integrar o linter estático (`lintTypstAccessibility`) ao editor.
- **Editor e diff:** CodeMirror 6 e `@codemirror/merge` ficam encapsulados em
  `libraries/code-editor`; os adaptadores de domínio (`typst-code-editor/`,
  `inline-diff-controller/` e `version-history-panel/`) permanecem em
  `src/features/typst-editor/`.
- **Extração de documentos:** `.pdf`, `.docx`, `.md`, `.txt` e `.typ` ficam
  isolados em `libraries/document-extractor`.
