import { escapeTypstText } from 'libraries/document-extractor';
import type { MasterResumeProfile } from '@/types/domain';

export interface ThemePlaceholderDef {
  readonly descriptionEn: string;
  readonly descriptionPt: string;
  readonly key: string;
  readonly kind: 'block' | 'scalar';
}

export const MASTER_RESUME_PLACEHOLDERS: readonly ThemePlaceholderDef[] = [
  {
    descriptionEn: 'Full name from Master Resume',
    descriptionPt: 'Nome completo do Currículo Mestre',
    key: 'fullName',
    kind: 'scalar',
  },
  {
    descriptionEn: 'Professional headline',
    descriptionPt: 'Título profissional',
    key: 'headline',
    kind: 'scalar',
  },
  {
    descriptionEn: 'Email address',
    descriptionPt: 'E-mail de contato',
    key: 'email',
    kind: 'scalar',
  },
  {
    descriptionEn: 'Phone number',
    descriptionPt: 'Telefone de contato',
    key: 'phone',
    kind: 'scalar',
  },
  {
    descriptionEn: 'LinkedIn URL',
    descriptionPt: 'Link do LinkedIn',
    key: 'linkedin',
    kind: 'scalar',
  },
  {
    descriptionEn: 'GitHub URL',
    descriptionPt: 'Link do GitHub',
    key: 'github',
    kind: 'scalar',
  },
  {
    descriptionEn: 'Personal website URL',
    descriptionPt: 'Site pessoal',
    key: 'website',
    kind: 'scalar',
  },
  {
    descriptionEn: 'Location / city',
    descriptionPt: 'Localização / cidade',
    key: 'location',
    kind: 'scalar',
  },
  {
    descriptionEn: 'Formatted Typst contact links line',
    descriptionPt: 'Linha de contatos formatada em Typst',
    key: 'contacts',
    kind: 'block',
  },
  {
    descriptionEn: 'Professional summary',
    descriptionPt: 'Resumo profissional',
    key: 'summary',
    kind: 'scalar',
  },
  {
    descriptionEn: 'All experiences formatted with #entry(...)',
    descriptionPt: 'Experiências formatadas com #entry(...)',
    key: 'experiences',
    kind: 'block',
  },
  {
    descriptionEn: 'Education history formatted with #entry(...)',
    descriptionPt: 'Formação acadêmica formatada com #entry(...)',
    key: 'education',
    kind: 'block',
  },
  {
    descriptionEn: 'Projects formatted with #entry(...)',
    descriptionPt: 'Projetos formatados com #entry(...)',
    key: 'projects',
    kind: 'block',
  },
  {
    descriptionEn: 'Selected articles formatted in a Typst grid',
    descriptionPt: 'Artigos selecionados formatados em grid Typst',
    key: 'articles',
    kind: 'block',
  },
  {
    descriptionEn: 'Skills formatted with #skill[...][...]',
    descriptionPt: 'Habilidades formatadas com #skill[...][...]',
    key: 'skills',
    kind: 'block',
  },
  {
    descriptionEn: 'Languages inline summary',
    descriptionPt: 'Idiomas em linha',
    key: 'languages',
    kind: 'block',
  },
  {
    descriptionEn: 'Additional information',
    descriptionPt: 'Informação adicional',
    key: 'additionalInfo',
    kind: 'scalar',
  },
  {
    descriptionEn: 'All populated sections rendered automatically',
    descriptionPt: 'Todas as seções preenchidas renderizadas automaticamente',
    key: 'sections',
    kind: 'block',
  },
];

export const DEFAULT_MUSTACHE_THEME_CODE = `// Tema padrão em Typst com placeholders {{ }} do Currículo Mestre
#set document(
  title: "Currículo - {{fullName}}",
  author: "{{fullName}}",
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

#set par(
  justify: false,
  leading: 0.68em,
  spacing: 0pt,
)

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
      #grid(
        columns: (1fr, auto),
        column-gutter: 8pt,
        text(weight: "bold", title),
        if date != none { align(right, emph(date)) },
      )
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
  #text(size: 26pt)[{{fullName}}]
  {{#contacts}}
  #v(14pt, weak: true)
  #text(size: 10pt)[
    {{contacts}}
  ]
  {{/contacts}}
  {{#location}}
  #v(6.5pt, weak: true)
  #text(size: 10pt)[{{location}}]
  {{/location}}
]

// --- Seções (reordene, renomeie títulos ou customize o estilo livremente) ---

{{#summary}}
#section[Resumo Profissional]

#block(below: 11.5pt)[
  {{summary}}
]
{{/summary}}

{{#experiences}}
#section[Experiência]

{{experiences}}
{{/experiences}}

{{#education}}
#section[Formação Acadêmica]

{{education}}
{{/education}}

{{#projects}}
#section[Projetos]

{{projects}}
{{/projects}}

{{#articles}}
#section[Artigos Selecionados]

{{articles}}
{{/articles}}

{{#skills}}
#section[Habilidades]

{{skills}}
{{/skills}}

{{#languages}}
#section[Idiomas]

#block(above: 0pt, below: 11.5pt)[
  {{languages}}
]
{{/languages}}

{{#additionalInfo}}
#section[Informação Adicional]

#block(above: 0pt, below: 0pt)[
  {{additionalInfo}}
]
{{/additionalInfo}}
`;

function formatLinkTypst(url: string, label?: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  const href = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const display = escapeTypstText(
    label || trimmed.replace(/^https?:\/\//i, '').replace(/\/+$/, ''),
  );
  return `#link("${href.replace(/"/g, '')}")[${display}]`;
}

function buildContactsBlock(profile: MasterResumeProfile): string {
  const items: string[] = [];
  if (profile.email.trim()) {
    const email = profile.email.trim();
    items.push(`#link("mailto:${email.replace(/"/g, '')}")[${escapeTypstText(email)}]`);
  }
  if (profile.phone.trim()) items.push(escapeTypstText(profile.phone.trim()));
  if (profile.linkedin.trim()) items.push(formatLinkTypst(profile.linkedin));
  if (profile.github.trim()) items.push(formatLinkTypst(profile.github));
  if (profile.website.trim()) items.push(formatLinkTypst(profile.website));
  return items.join(' | ');
}

function buildExperiencesBlock(profile: MasterResumeProfile): string {
  return profile.experiences
    .map((exp) => {
      const args: string[] = [
        `  [${escapeTypstText(exp.role)}${exp.company.trim() ? `, ${escapeTypstText(exp.company.trim())}` : ''}],`,
      ];
      if (exp.period.trim()) args.push(`  date: [${escapeTypstText(exp.period.trim())}],`);
      if (exp.technologies.trim()) {
        args.push(`  subtitle: [${escapeTypstText(exp.technologies.trim())}],`);
      }
      const bullets = exp.bullets.filter((b) => b.trim());
      if (bullets.length > 0) {
        args.push(
          `  bullets: (\n${bullets.map((b) => `    [${escapeTypstText(b.trim())}],`).join('\n')}\n  ),`,
        );
      }
      return `#entry(\n${args.join('\n')}\n)`;
    })
    .join('\n\n');
}

function buildEducationBlock(profile: MasterResumeProfile): string {
  return profile.education
    .map((edu) => {
      const args: string[] = [`  [${escapeTypstText(edu.institution.trim() || 'Instituição')}],`];
      if (edu.period.trim()) args.push(`  date: [${escapeTypstText(edu.period.trim())}],`);
      if (edu.degree.trim()) args.push(`  subtitle: [${escapeTypstText(edu.degree.trim())}],`);
      if (edu.location.trim()) {
        args.push(`  subtitle-right: [${escapeTypstText(edu.location.trim())}],`);
      }
      args.push('  subtitle-italic: true,');
      const highlights = edu.highlights.filter((h) => h.trim());
      if (highlights.length > 0) {
        args.push(
          `  bullets: (\n${highlights.map((h) => `    [${escapeTypstText(h.trim())}],`).join('\n')}\n  ),`,
        );
      }
      return `#entry(\n${args.join('\n')}\n)`;
    })
    .join('\n\n');
}

function buildProjectsBlock(profile: MasterResumeProfile): string {
  return profile.projects
    .map((proj) => {
      const args: string[] = [`  [${escapeTypstText(proj.name.trim() || 'Projeto')}],`];
      if (proj.period.trim()) args.push(`  date: [${escapeTypstText(proj.period.trim())}],`);
      if (proj.stack.trim()) args.push(`  subtitle: [${escapeTypstText(proj.stack.trim())}],`);
      if (proj.link.trim()) {
        args.push(`  subtitle-right: ${formatLinkTypst(proj.link, 'GitHub').replace(/^#/, '')},`);
      }
      const bullets = proj.bullets.filter((b) => b.trim());
      if (bullets.length > 0) {
        args.push(
          `  bullets: (\n${bullets.map((b) => `    [${escapeTypstText(b.trim())}],`).join('\n')}\n  ),`,
        );
      }
      return `#entry(\n${args.join('\n')}\n)`;
    })
    .join('\n\n');
}

function buildArticlesBlock(profile: MasterResumeProfile): string {
  const rows = profile.articles
    .filter((a) => a.title.trim())
    .map((a) =>
      a.url.trim()
        ? `    [•], ${formatLinkTypst(a.url, a.title.trim()).replace(/^#/, '')},`
        : `    [•], [${escapeTypstText(a.title.trim())}],`,
    );
  if (rows.length === 0) return '';
  return `#block(above: 0pt, below: 11.5pt)[\n  #grid(\n    columns: (12.1pt, 1fr),\n    row-gutter: 4.5pt,\n${rows.join('\n')}\n  )\n]`;
}

function buildSkillsBlock(profile: MasterResumeProfile): string {
  return profile.skills
    .filter((s) => s.category.trim() || s.items.trim())
    .map((s) => `#skill[${escapeTypstText(s.category.trim())}][${escapeTypstText(s.items.trim())}]`)
    .join('\n');
}

function buildLanguagesBlock(profile: MasterResumeProfile): string {
  return profile.languages
    .filter((l) => l.name.trim())
    .map(
      (l) =>
        `${escapeTypstText(l.name.trim())}${l.level.trim() ? ` (${escapeTypstText(l.level.trim())})` : ''}`,
    )
    .join(', ');
}

function buildAllSectionsBlock(profile: MasterResumeProfile): string {
  const sections: string[] = [];

  if (profile.summary.trim()) {
    sections.push(
      `#section[Resumo Profissional]\n\n#block(below: 11.5pt)[\n  ${escapeTypstText(profile.summary.trim())}\n]`,
    );
  }

  const experiences = buildExperiencesBlock(profile);
  if (experiences) sections.push(`#section[Experiência]\n\n${experiences}`);

  const education = buildEducationBlock(profile);
  if (education) sections.push(`#section[Formação Acadêmica]\n\n${education}`);

  const projects = buildProjectsBlock(profile);
  if (projects) sections.push(`#section[Projetos]\n\n${projects}`);

  const articles = buildArticlesBlock(profile);
  if (articles) sections.push(`#section[Artigos Selecionados]\n\n${articles}`);

  const skills = buildSkillsBlock(profile);
  if (skills) sections.push(`#section[Habilidades]\n\n${skills}`);

  const extras: string[] = [];
  const languages = buildLanguagesBlock(profile);
  if (languages) extras.push(`Idiomas: ${languages}`);
  if (profile.additionalInfo.trim()) extras.push(escapeTypstText(profile.additionalInfo.trim()));
  if (extras.length > 0) {
    sections.push(
      `#section[Informação Adicional]\n\n#block(above: 0pt, below: 0pt)[\n  ${extras.join(' \\\\\n  ')}\n]`,
    );
  }

  return sections.join('\n\n');
}

function buildPlaceholderMap(profile: MasterResumeProfile): Record<string, string> {
  return {
    additionalInfo: escapeTypstText(profile.additionalInfo.trim()),
    articles: buildArticlesBlock(profile),
    contacts: buildContactsBlock(profile),
    education: buildEducationBlock(profile),
    email: escapeTypstText(profile.email.trim()),
    experiences: buildExperiencesBlock(profile),
    fullName: escapeTypstText(profile.fullName.trim() || 'Seu Nome'),
    github: escapeTypstText(profile.github.trim()),
    headline: escapeTypstText(profile.headline.trim()),
    languages: buildLanguagesBlock(profile),
    linkedin: escapeTypstText(profile.linkedin.trim()),
    location: escapeTypstText(profile.location.trim()),
    phone: escapeTypstText(profile.phone.trim()),
    projects: buildProjectsBlock(profile),
    sections: buildAllSectionsBlock(profile),
    skills: buildSkillsBlock(profile),
    summary: escapeTypstText(profile.summary.trim()),
    website: escapeTypstText(profile.website.trim()),
  };
}

const MUSTACHE_REGEX = /\{\{\s*[#/]?\s*([a-zA-Z0-9_]+)\s*\}\}/g;
const SECTION_BLOCK_REGEX =
  /\{\{\s*#([a-zA-Z0-9_]+)\s*\}\}\r?\n?([\s\S]*?)\{\{\s*\/\1\s*\}\}\r?\n?/g;

/**
 * Extracts unique double-mustache placeholder keys used inside a Typst theme template.
 */
export function extractThemePlaceholders(template: string): string[] {
  const keys = new Set<string>();
  for (const match of template.matchAll(MUSTACHE_REGEX)) {
    if (match[1]) {
      keys.add(match[1]);
    }
  }
  return [...keys];
}

/**
 * Renders a Typst theme containing `{{placeholder}}` tokens and optional
 * `{{#key}}...{{/key}}` conditional blocks using data from the Master Resume.
 * Unknown tokens are preserved verbatim so users can spot typos while editing.
 */
export function renderTypstTheme(template: string, profile: MasterResumeProfile): string {
  const values = buildPlaceholderMap(profile);

  let rendered = template;
  let previous = '';
  while (rendered !== previous) {
    previous = rendered;
    rendered = rendered.replace(SECTION_BLOCK_REGEX, (fullMatch, key: string, inner: string) => {
      if (!Object.hasOwn(values, key)) {
        return fullMatch;
      }
      return values[key].trim() ? inner : '';
    });
  }

  rendered = rendered.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (fullMatch, key: string) =>
    Object.hasOwn(values, key) ? values[key] : fullMatch,
  );

  return rendered.replace(/\n{3,}/g, '\n\n');
}
