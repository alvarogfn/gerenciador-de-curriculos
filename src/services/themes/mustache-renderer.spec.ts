import { createEmptyMasterProfile } from '@/services/storage/master-resume-export';
import { describe, expect, it } from '@/test/tools';
import {
  DEFAULT_MUSTACHE_THEME_CODE,
  extractThemePlaceholders,
  renderTypstTheme,
} from './mustache-renderer';

describe('mustache-renderer', () => {
  it('extracts unique placeholder keys from a template', () => {
    const keys = extractThemePlaceholders(
      '{{fullName}} - {{ location }} - {{fullName}} - {{unknown}}',
    );
    expect(keys).toEqual(['fullName', 'location', 'unknown']);
  });

  it('renders scalar fields with Typst escaping and preserves unknown tokens', () => {
    const profile = {
      ...createEmptyMasterProfile(),
      fullName: 'Ana #1',
      location: 'São Paulo - SP',
      summary: 'Engenheira de software com 50% de foco em UX.',
    };

    const output = renderTypstTheme(
      'Nome: {{fullName}}\nLocal: {{location}}\nResumo: {{summary}}\nExtra: {{customField}}',
      profile,
    );

    expect(output).toContain('Nome: Ana \\#1');
    expect(output).toContain('Local: São Paulo - SP');
    expect(output).toContain('50%');
    expect(output).toContain('Extra: {{customField}}');
  });

  it('renders default mustache theme with Master Resume experiences and skills', () => {
    const profile = {
      ...createEmptyMasterProfile(),
      email: 'ana@example.com',
      experiences: [
        {
          bullets: ['Reduziu latência em 40%'],
          company: 'Acme',
          id: 'exp-1',
          period: '2024 - Atual',
          role: 'Dev Sênior',
          technologies: 'React, TypeScript',
        },
      ],
      fullName: 'Ana Silva',
      skills: [{ category: 'Frontend', id: 'sk-1', items: 'React, UnoCSS' }],
    };

    const rendered = renderTypstTheme(DEFAULT_MUSTACHE_THEME_CODE, profile);
    expect(rendered).toContain('Ana Silva');
    expect(rendered).toContain('Dev Sênior, Acme');
    expect(rendered).toContain('Reduziu latência em 40%');
    expect(rendered).toContain('#skill[Frontend][React, UnoCSS]');
    expect(rendered).toContain('#section[Experiência]');
    expect(rendered).toContain('#section[Habilidades]');
    expect(rendered).not.toContain('#section[Formação Acadêmica]');
    expect(rendered).not.toContain('#section[Projetos]');
    expect(rendered).not.toContain('#section[Artigos Selecionados]');
    expect(rendered).not.toContain('{{#experiences}}');
    expect(rendered).not.toContain('{{/experiences}}');
    expect(rendered).not.toContain('{{fullName}}');
    expect(rendered).not.toContain('{{sections}}');
  });
});
