export const DEFAULT_RESUME_TEMPLATE = `// Currículo em Typst — tema padrão
// Compatível com Typst 0.12+ (Web App ou CLI)

#set document(
  title: "Currículo - Seu Nome",
  author: "Seu Nome",
)

#set page(
  paper: "a4",
  margin: (x: 19mm, y: 17.5mm),
)

#set text(
  font: ("Times New Roman", "Liberation Serif", "Libertinus Serif"),
  size: 11pt,
  fill: black,
  lang: "pt",
  region: "BR",
)

// Zera o espaçamento implícito entre parágrafos para evitar acúmulo
// de espaços entre blocos, listas e títulos.
#set par(
  justify: false,
  leading: 0.68em,
  spacing: 0pt,
)

// --- Helpers de Layout ---

#let section(title) = block(
  above: 11.5pt,
  below: 6.5pt,
  sticky: true,
  breakable: false,
  width: 100%,
)[
  #stack(
    dir: ttb,
    spacing: 2.2pt,
    text(size: 13pt, weight: "bold", title),
    line(length: 100%, stroke: 0.6pt + black),
  )
]

#let entry(
  title,
  date: none,
  subtitle: none,
  subtitle-right: none,
  subtitle-italic: false,
  bullets: (),
) = block(
  above: 0pt,
  below: 10pt,
  width: 100%,
)[
  #grid(
    columns: (12.1pt, 1fr),
    column-gutter: 0pt,
    [•],
    [
      // Linha 1: Título + Data
      #grid(
        columns: (1fr, auto),
        column-gutter: 8pt,
        text(weight: "bold", title),
        if date != none { align(right, emph(date)) },
      )
      // Linha 2: Tecnologias / Curso + Link / Localização
      #if subtitle != none or subtitle-right != none {
        v(2.3pt, weak: true)
        grid(
          columns: (1fr, auto),
          column-gutter: 8pt,
          if subtitle != none {
            if subtitle-italic { emph(subtitle) } else { subtitle }
          },
          if subtitle-right != none {
            align(
              right,
              if subtitle-italic { emph(subtitle-right) } else { subtitle-right },
            )
          },
        )
      }
      // Sub-bullets com recuo (4.4pt + 11pt)
      #if bullets.len() > 0 {
        v(7.3pt, weak: true)
        pad(left: 4.4pt)[
          #grid(
            columns: (11pt, 1fr),
            row-gutter: 2.5pt,
            ..bullets.map(b => ([•], b)).flatten()
          )
        ]
      }
    ],
  )
]

#let skill(label, items) = block(
  above: 0pt,
  below: 2pt,
  width: 100%,
)[*#label:* #items]

// --- Cabeçalho ---

#align(center)[
  #text(size: 26pt)[Seu Nome]
  #v(14pt, weak: true)
  #text(size: 10pt)[
    #link("mailto:seu-email@exemplo.com")[seu-email\\@exemplo.com] | +55 (00) 00000-0000 | #link("https://linkedin.com/in/seu-perfil")[linkedin.com/in/seu-perfil] | #link("https://github.com/seu-usuario")[github.com/seu-usuario] | #link("https://seusite.com")[seusite.com]
  ]
  #v(6.5pt, weak: true)
  #text(size: 10pt)[Cidade - UF, País | Remoto]
]

// --- Resumo Profissional ---

#section[Resumo Profissional]

#block(below: 11.5pt)[
  Escreva um resumo conciso sobre sua formação, experiência e principais áreas de atuação.
]

// --- Experiência ---

#section[Experiência]

#entry(
  [Cargo, Empresa],
  date: [Mês Ano - Atual],
  subtitle: [Tecnologia 1, Tecnologia 2, Tecnologia 3],
  bullets: (
    [Descreva uma entrega ou impacto relevante de forma objetiva.],
    [Adicione resultados mensuráveis sempre que possível.],
  ),
)

// --- Formação Acadêmica ---

#section[Formação Acadêmica]

#entry(
  [Nome da Instituição],
  date: [Mês Ano - Mês Ano],
  subtitle: [Nome do Curso],
  subtitle-right: [Cidade - UF],
  subtitle-italic: true,
)

// --- Projetos ---

#section[Projetos]

#entry(
  [Nome do Projeto],
  subtitle: [Stack principal],
  subtitle-right: link("https://github.com/seu-usuario/projeto")[GitHub],
  bullets: (
    [Resumo curto do problema resolvido e da sua contribuição.],
  ),
)

// --- Artigos Selecionados ---

#section[Artigos Selecionados]

#block(above: 0pt, below: 11.5pt)[
  #grid(
    columns: (12.1pt, 1fr),
    row-gutter: 4.5pt,
    [•], link("https://seusite.com/artigo")[Título do artigo],
  )
]

// --- Habilidades ---

#section[Habilidades]

#skill[Categoria][Item 1, Item 2, Item 3]

// --- Informação Adicional ---

#section[Informação Adicional]

#block(above: 0pt, below: 0pt)[
  Idiomas: Idioma (Nível)
]
`;

export const STARTER_TEMPLATES = [
  {
    id: 'default-theme',
    name: 'Clássico Serif (Padrão)',
    description: 'Layout A4 em serif com helpers section, entry e skill.',
    code: DEFAULT_RESUME_TEMPLATE,
  },
] as const;
