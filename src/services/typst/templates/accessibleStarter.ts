export const ACCESSIBLE_STARTER_PT = `#set document(
  title: "Currículo — Engenheiro de Software Sênior",
  author: "Nome Completo",
)
#set text(
  lang: "pt",
  size: 10pt,
)
#set page(
  paper: "a4",
  margin: (x: 1.8cm, y: 1.6cm),
)

#show heading.where(level: 1): set text(size: 18pt, weight: "bold")
#show heading.where(level: 2): it => [
  #v(8pt)
  #text(size: 11.5pt, weight: "bold", fill: rgb("#0f766e"))[#upper(it.body)]
  #v(-4pt)
  #pdf.artifact(line(length: 100%, stroke: 0.7pt + rgb("#0f766e")))
  #v(3pt)
]
#show heading.where(level: 3): set text(size: 10.5pt, weight: "bold")

= Nome Completo
*Engenheiro de Software Full-Stack | TypeScript, React & Node.js*

São Paulo, SP · Email: nome\\@exemplo.com · LinkedIn: linkedin.com/in/seuperfil · GitHub: github.com/seuperfil

== Resumo Profissional
Engenheiro de software com experiência em sistemas distribuídos, aplicações web local-first e arquitetura front-end de alta performance. Foco em entregas mensuráveis, qualidade de código e acessibilidade.

== Experiência Profissional

=== Engenheiro de Software Sênior — Empresa Exemplo
_Janeiro de 2023 – Atual · Remoto_
- Liderou a migração do produto principal para React 19 e TypeScript strict, reduzindo erros em produção em 38%.
- Projetou pipeline de compilação assíncrona em Web Workers, diminuindo o tempo de resposta da UI em 65%.
- Mentorou 4 desenvolvedores em boas práticas de testes automatizados e acessibilidade WCAG.

=== Desenvolvedor Full-Stack — Startup Alfa
_Março de 2020 – Dezembro de 2022 · São Paulo, SP_
- Construiu APIs REST e serviços de fila processando mais de 2 milhões de eventos por dia.
- Implementou design system acessível reutilizado por 3 times de produto.

== Formação Acadêmica
- *Bacharelado em Ciência da Computação* — Universidade Exemplo (2016 – 2020)

== Competências Técnicas
- *Linguagens:* TypeScript, JavaScript, Python, SQL, Rust
- *Front-end:* React, Vite, UnoCSS, CodeMirror, Acessibilidade (WCAG / PDF/UA)
- *Back-end & Dados:* Node.js, PostgreSQL, IndexedDB, Docker, CI/CD
`;

export const ACCESSIBLE_MINIMAL_EN = `#set document(
  title: "Resume — Software Engineer",
  author: "Your Name",
)
#set text(
  lang: "en",
  size: 10pt,
)
#set page(
  paper: "us-letter",
  margin: (x: 0.7in, y: 0.65in),
)

#show heading.where(level: 1): set text(size: 18pt, weight: "bold")
#show heading.where(level: 2): it => [
  #v(7pt)
  #text(size: 11pt, weight: "bold", fill: rgb("#1e293b"))[#upper(it.body)]
  #v(-4pt)
  #pdf.artifact(line(length: 100%, stroke: 0.6pt + rgb("#94a3b8")))
  #v(3pt)
]
#show heading.where(level: 3): set text(size: 10.5pt, weight: "bold")

= Your Name
Email: you\\@example.com · Location: Remote · GitHub: github.com/you · LinkedIn: linkedin.com/in/you

== Summary
Product-minded software engineer focused on reliable web applications, developer tooling, and accessible user experiences.

== Experience

=== Senior Software Engineer — Example Corp
_2022 – Present_
- Delivered a local-first document workspace used by 15k monthly active users with 99.9% uptime.
- Reduced bundle size by 42% through code splitting and Web Worker offloading.

== Education
- *B.S. in Computer Science* — State University (2015 – 2019)

== Skills
- TypeScript, React, Node.js, PostgreSQL, Testing, Accessibility
`;

export const STARTER_TEMPLATES = [
  {
    id: 'starter-pt',
    name: 'Profissional PT-BR (Acessível)',
    description: 'Layout limpo A4 em português com hierarquia PDF/UA-1 e seções ATS.',
    code: ACCESSIBLE_STARTER_PT,
  },
  {
    id: 'starter-en',
    name: 'Minimalist US Letter (EN)',
    description: 'Classic English resume optimized for ATS parsing and Tagged PDF.',
    code: ACCESSIBLE_MINIMAL_EN,
  },
] as const;
