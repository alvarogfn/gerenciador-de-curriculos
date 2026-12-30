# Gerenciador de Currículos

Gestor _local-first_ de currículos em **Typst** e acompanhamento de vagas com análise de aderência via **OpenCode**, rodando em **React Router v7 (SSR em Node.js)** com persistência no navegador (IndexedDB / Dexie v4).

🔗 **Produção (Railway):** https://gerenciador-de-curriculos-production.up.railway.app

## Principais Funcionalidades

- **Biblioteca local de currículos:** upload múltiplo de `.typ`, `.pdf`, `.docx`, `.md` e `.txt` com extração client-side (`pdfjs-dist` e `mammoth`).
- **Currículo Mestre:** formulário estruturado usado como fonte factual para aterrar a IA e exportar em `.md`, `.pdf` e `.typ`.
- **Gestão de vagas e congelamento:** cadastro, filtro por status, vinculação de currículo enviado (estado congelado com confirmação) e histórico de avaliações estruturadas.
- **Classificador de aderência e revisão:** score %, palavras-chave presentes/ausentes e sugestões acionáveis via OpenCode (validado com Zod e cache SHA-256).
- **Editor Typst + Preview:** CodeMirror 6 (`codemirror-lang-typst/lezer`), compilação Typst WASM isolada em Web Worker, linter de acessibilidade, preview SVG sanitizado (`@/utils/sanitize`), impressão e exportação de PDF.
- **Edição pontual com IA e snapshots:** transferência de esboços para o layout escolhido, revisão inline com `@codemirror/merge` e histórico leve de versões reversíveis.
- **Pesquisa sobre a empresa:** dossiê estruturado (Glassdoor, LinkedIn e entrevista) via OpenCode Web Search.
- **Estúdio sob medida em 3 colunas:** vaga | editor Typst + prompt IA | preview + reavaliação de match e ação **Compilar e Salvar**.
- **Grafo de aderência (`/matches`):** visualização bipartida SVG interativa currículo ↔ vaga.
- **Internacionalização (`pt`/`en`):** detecção automática no SSR (`Cookie` → `Accept-Language` → `"pt"`) sem prefixo de rota, com troca instantânea no header.
- **Backup portátil:** exportação e importação JSON de toda a biblioteca local.

## Stack Tecnológica

- **UI & Roteamento:** React 19, TypeScript strict, React Router v7 (SSR em Node.js), Vite, UnoCSS (`presetWind4`, `dark: 'class'`, `@iconify-json/material-symbols`), `cva`/`cx` (`cva@1.0.0-beta.12`), `react-resizable-panels` v4, Floating UI.
- **Persistência:** Dexie v4 (IndexedDB) + File System Access API (com fallback para download de Blob).
- **Editor & Compilação:** CodeMirror 6, `@codemirror/merge`, `@myriaddreamin/typst.ts@0.8.0-rc4` em Web Worker.
- **Qualidade & Testes:** `oxlint` (`eslint-plugin-perfectionist`, `react-perf`, `jsx-a11y`, `unicorn`), `oxfmt`, `commitlint`, `lefthook`, Vitest Browser Mode (Chromium real).
- **Deploy:** Docker multi-stage no Railway (`sleepApplication: true`, healthcheck em `/health`, proxy anti-CORS em `/api/opencode/*`).

## Rodando Localmente

```bash
pnpm install --frozen-lockfile
pnpm dev
```

### Verificação

```bash
pnpm fmt:check      # Verifica formatação (oxfmt)
pnpm lint           # Lint e regras de arquitetura (oxlint)
pnpm typecheck      # react-router typegen + tsc multi-alvo
pnpm test:run       # Testes unitários e de componentes (Chromium real)
pnpm test:visual    # Snapshots visuais isolados (toMatchScreenshot)
pnpm build          # Build de produção (client + SSR)
pnpm check          # Executa fmt:check, lint, typecheck, test:run e build
```

## Documentação

Consulte [AGENTS.md](AGENTS.md) e o índice técnico em `docs/` para regras de arquitetura, fronteiras de módulo (`src/libraries/`), estilização, i18n, SSR e testes.
