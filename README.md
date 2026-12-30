# CurriculoTypst

Gestor _local-first_ de currículos em **Typst** e acompanhamento de vagas com análise de aderência via **OpenCode**, rodando 100% no navegador.

🔗 **Website (GitHub Pages):** https://alvarogfn.github.io/gerenciador-de-curriculos/

## Principais Funcionalidades

- **Biblioteca local de currículos (RF-1):** upload múltiplo de `.typ`, `.pdf`, `.docx`, `.md` e `.txt` com extração de texto client-side (`pdfjs-dist` com worker local e `mammoth`).
- **Gestão de vagas (RF-2):** cadastro, filtros por status de candidatura (popover Floating UI) e notas.
- **Classificador de aderência (RF-3, RF-10, RF-12):** percentual de match, palavras-chave presentes/ausentes e sugestões acionáveis via OpenCode (Decision Models + Chat Completions validado com Zod e cache SHA-256).
- **Editor Typst + Preview PDF/UA-1 (RF-4, RF-8):** CodeMirror 6 (`codemirror-lang-typst/lezer`), compilação Typst WASM isolada em Web Worker, linter estático de acessibilidade (7 regras PDF/UA-1), preview SVG sanitizado com `DOMPurify`, impressão e exportação de PDF.
- **Clonagem de esboço e edição pontual com IA (RF-5, RF-6):** transferência de conteúdo para um modelo Typst preservando o layout e revisão de alterações inline com `@codemirror/merge` (`unifiedMergeView`).
- **Pesquisa sobre a empresa (RF-9):** dossiê estruturado (Glassdoor, LinkedIn, cultura e entrevista) com fontes clicáveis via OpenCode Web Search.
- **Estúdio sob medida em 3 colunas (RF-11, RF-13):** vaga | editor Typst + prompt IA | preview + reavaliação de match e ação **Compilar e Salvar** (Dexie + pasta local via File System Access API quando suportada + download `curriculo-<vaga>.pdf`).
- **Backup portátil:** exportação e importação JSON de toda a biblioteca local.

## Stack Tecnológica

- **UI & Roteamento:** React 19, TypeScript strict, Vite, UnoCSS (`presetWind4`), `react-router` v7 (`HashRouter` + `backgroundLocation`), `react-resizable-panels` v4, Floating UI.
- **Persistência:** Dexie v4 (IndexedDB) + File System Access API (com fallback para download de Blob).
- **Editor & Compilação:** CodeMirror 6, `@codemirror/merge`, `@myriaddreamin/typst.ts@0.8.0-rc4` em Web Worker.
- **Extração & Segurança:** `pdfjs-dist`, `mammoth`, `DOMPurify`, `Zod`.

## Rodando Localmente

```bash
pnpm install --frozen-lockfile
pnpm dev
```

O servidor local do Vite inclui o proxy anti-CORS `/__opencode` → `https://opencode.ai`.

### Outros Comandos

```bash
pnpm exec tsc --noEmit   # Type-check
pnpm test                # Testes unitários (Vitest)
pnpm lint                # ESLint
pnpm build               # Build de produção
```

> **Nota sobre IA no GitHub Pages:** como o GitHub Pages é hospedagem estática pura e a API pública da OpenCode omite cabeçalhos CORS nas respostas efetivas, os recursos locais (editor Typst, compilação WASM, PDF, upload, IndexedDB e backup) funcionam diretamente no site. Para usar IA/pesquisa web no GitHub Pages, configure o modo `custom-proxy` nas Configurações apontando para um micro-proxy _stateless_ próprio.
