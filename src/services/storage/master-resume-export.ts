import { escapeTypstText } from 'libraries/document-extractor';
import type { MasterResumeProfile } from '@/types/domain';

export function createEmptyMasterProfile(): MasterResumeProfile {
  return {
    additionalInfo: '',
    articles: [],
    education: [],
    email: '',
    experiences: [],
    fullName: '',
    github: '',
    headline: '',
    id: 'default',
    languages: [],
    linkedin: '',
    location: '',
    phone: '',
    projects: [],
    skills: [],
    summary: '',
    updatedAt: Date.now(),
    website: '',
  };
}

export function hasMasterProfileContent(profile: MasterResumeProfile | null | undefined): boolean {
  if (!profile) return false;
  return Boolean(
    profile.fullName.trim() ||
    profile.summary.trim() ||
    profile.experiences.length > 0 ||
    profile.education.length > 0 ||
    profile.projects.length > 0 ||
    profile.skills.length > 0,
  );
}

function formatLinkTypst(url: string, label?: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  const href = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const display = escapeTypstText(
    label || trimmed.replace(/^https?:\/\//i, '').replace(/\/+$/, ''),
  );
  return `#link("${href.replace(/"/g, '')}")[${display}]`;
}

/**
 * Generates clean, structured, anti-hallucination context for AI prompts
 * from the Gupy-style Master Resume profile.
 */
export function formatMasterResumeForAI(profile: MasterResumeProfile): string {
  const parts: string[] = [];
  if (profile.fullName) parts.push(`Nome: ${profile.fullName}`);
  if (profile.headline) parts.push(`Título: ${profile.headline}`);
  if (profile.location) parts.push(`Localização: ${profile.location}`);
  if (profile.summary) parts.push(`\n### Resumo\n${profile.summary}`);

  if (profile.experiences.length > 0) {
    parts.push('\n### Experiências Comprovadas');
    for (const exp of profile.experiences) {
      parts.push(`- ${exp.role} @ ${exp.company} (${exp.period})`);
      if (exp.technologies) parts.push(`  Tecnologias: ${exp.technologies}`);
      for (const b of exp.bullets.filter((x) => x.trim())) {
        parts.push(`  • ${b.trim()}`);
      }
    }
  }

  if (profile.education.length > 0) {
    parts.push('\n### Formação Acadêmica');
    for (const edu of profile.education) {
      parts.push(
        `- ${edu.degree} — ${edu.institution} (${edu.period})${edu.location ? `, ${edu.location}` : ''}`,
      );
      for (const h of edu.highlights.filter((x) => x.trim())) {
        parts.push(`  • ${h.trim()}`);
      }
    }
  }

  if (profile.projects.length > 0) {
    parts.push('\n### Projetos');
    for (const proj of profile.projects) {
      parts.push(
        `- ${proj.name}${proj.stack ? ` [${proj.stack}]` : ''}${proj.link ? ` (${proj.link})` : ''}`,
      );
      for (const b of proj.bullets.filter((x) => x.trim())) {
        parts.push(`  • ${b.trim()}`);
      }
    }
  }

  if (profile.skills.length > 0) {
    parts.push('\n### Habilidades');
    for (const s of profile.skills) {
      if (s.category.trim() || s.items.trim()) {
        parts.push(`- ${s.category}: ${s.items}`);
      }
    }
  }

  if (profile.languages.length > 0) {
    parts.push(
      `\n### Idiomas\n${profile.languages.map((l) => `- ${l.name}: ${l.level}`).join('\n')}`,
    );
  }

  if (profile.additionalInfo.trim()) {
    parts.push(`\n### Informação Adicional\n${profile.additionalInfo.trim()}`);
  }

  return parts.join('\n').trim();
}

/**
 * Exports Master Resume to clean, ATS-friendly Markdown.
 */
export function buildMarkdownFromMasterResume(profile: MasterResumeProfile): string {
  const lines: string[] = [];
  const name = profile.fullName.trim() || 'Seu Nome';
  lines.push(`# ${name}`);
  if (profile.headline.trim()) lines.push(`**${profile.headline.trim()}**`);

  const contacts: string[] = [];
  if (profile.email.trim()) contacts.push(profile.email.trim());
  if (profile.phone.trim()) contacts.push(profile.phone.trim());
  if (profile.linkedin.trim()) contacts.push(`[LinkedIn](${profile.linkedin.trim()})`);
  if (profile.github.trim()) contacts.push(`[GitHub](${profile.github.trim()})`);
  if (profile.website.trim()) contacts.push(`[Site](${profile.website.trim()})`);
  if (contacts.length > 0) lines.push('', contacts.join(' | '));
  if (profile.location.trim()) lines.push(profile.location.trim());

  if (profile.summary.trim()) {
    lines.push('', '## Resumo Profissional', '', profile.summary.trim());
  }

  if (profile.experiences.length > 0) {
    lines.push('', '## Experiência');
    for (const exp of profile.experiences) {
      lines.push('', `### ${exp.role}${exp.company ? `, ${exp.company}` : ''}`);
      if (exp.period.trim()) lines.push(`*${exp.period.trim()}*`);
      if (exp.technologies.trim()) lines.push(`_${exp.technologies.trim()}_`);
      for (const b of exp.bullets.filter((x) => x.trim())) {
        lines.push(`- ${b.trim()}`);
      }
    }
  }

  if (profile.education.length > 0) {
    lines.push('', '## Formação Acadêmica');
    for (const edu of profile.education) {
      lines.push('', `### ${edu.institution}`);
      const meta = [edu.degree, edu.location, edu.period].filter((x) => x.trim()).join(' · ');
      if (meta) lines.push(`*${meta}*`);
      for (const h of edu.highlights.filter((x) => x.trim())) {
        lines.push(`- ${h.trim()}`);
      }
    }
  }

  if (profile.projects.length > 0) {
    lines.push('', '## Projetos');
    for (const proj of profile.projects) {
      const heading = proj.link.trim()
        ? `### [${proj.name}](${proj.link.trim()})`
        : `### ${proj.name}`;
      lines.push('', heading);
      if (proj.stack.trim()) lines.push(`_${proj.stack.trim()}_`);
      for (const b of proj.bullets.filter((x) => x.trim())) {
        lines.push(`- ${b.trim()}`);
      }
    }
  }

  if (profile.articles.length > 0) {
    lines.push('', '## Artigos Selecionados', '');
    for (const art of profile.articles) {
      if (!art.title.trim()) continue;
      lines.push(
        art.url.trim() ? `- [${art.title.trim()}](${art.url.trim()})` : `- ${art.title.trim()}`,
      );
    }
  }

  if (profile.skills.length > 0) {
    lines.push('', '## Habilidades', '');
    for (const s of profile.skills) {
      if (s.category.trim() || s.items.trim()) {
        lines.push(`- **${s.category.trim()}:** ${s.items.trim()}`);
      }
    }
  }

  const extras: string[] = [];
  if (profile.languages.length > 0) {
    extras.push(
      `Idiomas: ${profile.languages
        .filter((l) => l.name.trim())
        .map((l) => `${l.name.trim()}${l.level.trim() ? ` (${l.level.trim()})` : ''}`)
        .join(', ')}`,
    );
  }
  if (profile.additionalInfo.trim()) extras.push(profile.additionalInfo.trim());
  if (extras.length > 0) {
    lines.push('', '## Informação Adicional', '', ...extras);
  }

  return lines.join('\n').trim() + '\n';
}

/**
 * Generates Typst source code from Master Resume using the user's exact default theme.
 */
export function buildTypstFromMasterResume(profile: MasterResumeProfile): string {
  const name = profile.fullName.trim() || 'Seu Nome';
  const safeName = name.replace(/"/g, '\\"');

  const contactItems: string[] = [];
  if (profile.email.trim()) {
    const email = profile.email.trim();
    contactItems.push(`#link("mailto:${email.replace(/"/g, '')}")[${escapeTypstText(email)}]`);
  }
  if (profile.phone.trim()) contactItems.push(escapeTypstText(profile.phone.trim()));
  if (profile.linkedin.trim()) contactItems.push(formatLinkTypst(profile.linkedin));
  if (profile.github.trim()) contactItems.push(formatLinkTypst(profile.github));
  if (profile.website.trim()) contactItems.push(formatLinkTypst(profile.website));

  const sections: string[] = [];

  if (profile.summary.trim()) {
    sections.push(
      `#section[Resumo Profissional]\n\n#block(below: 11.5pt)[\n  ${escapeTypstText(profile.summary.trim())}\n]`,
    );
  }

  if (profile.experiences.length > 0) {
    const entries = profile.experiences.map((exp) => {
      const args: string[] = [
        `  [${escapeTypstText(exp.role)}${exp.company.trim() ? `, ${escapeTypstText(exp.company.trim())}` : ''}],`,
      ];
      if (exp.period.trim()) args.push(`  date: [${escapeTypstText(exp.period.trim())}],`);
      if (exp.technologies.trim())
        args.push(`  subtitle: [${escapeTypstText(exp.technologies.trim())}],`);
      const bullets = exp.bullets.filter((b) => b.trim());
      if (bullets.length > 0) {
        args.push(
          `  bullets: (\n${bullets.map((b) => `    [${escapeTypstText(b.trim())}],`).join('\n')}\n  ),`,
        );
      }
      return `#entry(\n${args.join('\n')}\n)`;
    });
    sections.push(`#section[Experiência]\n\n${entries.join('\n\n')}`);
  }

  if (profile.education.length > 0) {
    const entries = profile.education.map((edu) => {
      const args: string[] = [`  [${escapeTypstText(edu.institution.trim() || 'Instituição')}],`];
      if (edu.period.trim()) args.push(`  date: [${escapeTypstText(edu.period.trim())}],`);
      if (edu.degree.trim()) args.push(`  subtitle: [${escapeTypstText(edu.degree.trim())}],`);
      if (edu.location.trim())
        args.push(`  subtitle-right: [${escapeTypstText(edu.location.trim())}],`);
      args.push('  subtitle-italic: true,');
      const highlights = edu.highlights.filter((h) => h.trim());
      if (highlights.length > 0) {
        args.push(
          `  bullets: (\n${highlights.map((h) => `    [${escapeTypstText(h.trim())}],`).join('\n')}\n  ),`,
        );
      }
      return `#entry(\n${args.join('\n')}\n)`;
    });
    sections.push(`#section[Formação Acadêmica]\n\n${entries.join('\n\n')}`);
  }

  if (profile.projects.length > 0) {
    const entries = profile.projects.map((proj) => {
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
    });
    sections.push(`#section[Projetos]\n\n${entries.join('\n\n')}`);
  }

  if (profile.articles.length > 0) {
    const rows = profile.articles
      .filter((a) => a.title.trim())
      .map((a) =>
        a.url.trim()
          ? `    [•], ${formatLinkTypst(a.url, a.title.trim()).replace(/^#/, '')},`
          : `    [•], [${escapeTypstText(a.title.trim())}],`,
      );
    if (rows.length > 0) {
      sections.push(
        `#section[Artigos Selecionados]\n\n#block(above: 0pt, below: 11.5pt)[\n  #grid(\n    columns: (12.1pt, 1fr),\n    row-gutter: 4.5pt,\n${rows.join('\n')}\n  )\n]`,
      );
    }
  }

  if (profile.skills.length > 0) {
    const skillLines = profile.skills
      .filter((s) => s.category.trim() || s.items.trim())
      .map(
        (s) => `#skill[${escapeTypstText(s.category.trim())}][${escapeTypstText(s.items.trim())}]`,
      );
    if (skillLines.length > 0) {
      sections.push(`#section[Habilidades]\n\n${skillLines.join('\n')}`);
    }
  }

  const extras: string[] = [];
  if (profile.languages.length > 0) {
    const langText = profile.languages
      .filter((l) => l.name.trim())
      .map(
        (l) =>
          `${escapeTypstText(l.name.trim())}${l.level.trim() ? ` (${escapeTypstText(l.level.trim())})` : ''}`,
      )
      .join(', ');
    if (langText) extras.push(`Idiomas: ${langText}`);
  }
  if (profile.additionalInfo.trim()) extras.push(escapeTypstText(profile.additionalInfo.trim()));
  if (extras.length > 0) {
    sections.push(
      `#section[Informação Adicional]\n\n#block(above: 0pt, below: 0pt)[\n  ${extras.join(' \\\\\n  ')}\n]`,
    );
  }

  return `// Currículo gerado a partir do Currículo Mestre
#set document(
  title: "Currículo - ${safeName}",
  author: "${safeName}",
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
  #text(size: 26pt)[${escapeTypstText(name)}]
  ${contactItems.length > 0 ? `#v(14pt, weak: true)\n  #text(size: 10pt)[\n    ${contactItems.join(' | ')}\n  ]` : ''}
  ${profile.location.trim() ? `#v(6.5pt, weak: true)\n  #text(size: 10pt)[${escapeTypstText(profile.location.trim())}]` : ''}
]

${sections.join('\n\n')}
`;
}
