import { describe, expect, it } from '@/test/tools';
import {
  buildMarkdownFromMasterResume,
  buildTypstFromMasterResume,
  createEmptyMasterProfile,
  formatMasterResumeForAI,
  hasMasterProfileContent,
} from '@/services/storage/master-resume-export';
import type { MasterResumeProfile } from '@/types/domain';

const sampleProfile: MasterResumeProfile = {
  id: 'default',
  fullName: 'Ana Costa',
  headline: 'Engenheira Frontend Sênior',
  email: 'ana@exemplo.com',
  phone: '+55 (11) 99999-0000',
  location: 'São Paulo - SP | Remoto',
  linkedin: 'https://linkedin.com/in/anacosta',
  github: 'https://github.com/anacosta',
  website: 'https://anacosta.dev',
  summary: 'Experiência com React, TypeScript e arquitetura frontend.',
  experiences: [
    {
      id: 'e1',
      role: 'Tech Lead Frontend',
      company: 'Acme Tech',
      period: '2023 - Atual',
      technologies: 'React, TypeScript, Vite',
      bullets: ['Reduzi o tempo de build em 40%.', 'Liderei migração para design system.'],
    },
  ],
  education: [
    {
      id: 'ed1',
      institution: 'USP',
      degree: 'Bacharelado em Ciência da Computação',
      period: '2017 - 2021',
      location: 'São Paulo - SP',
      highlights: ['Monitoria de Estruturas de Dados'],
    },
  ],
  projects: [
    {
      id: 'p1',
      name: 'OpenUI',
      stack: 'TypeScript, React',
      link: 'https://github.com/anacosta/openui',
      period: '2024',
      bullets: ['Biblioteca acessível com testes automatizados.'],
    },
  ],
  articles: [
    {
      id: 'a1',
      title: 'Acessibilidade na Web',
      url: 'https://anacosta.dev/a11y',
    },
  ],
  skills: [
    {
      id: 's1',
      category: 'Frontend',
      items: 'React, TypeScript, UnoCSS',
    },
  ],
  languages: [
    {
      id: 'l1',
      name: 'Inglês',
      level: 'Avançado (C1)',
    },
  ],
  additionalInfo: 'Disponibilidade imediata.',
  updatedAt: Date.now(),
};

describe('masterResumeExport', () => {
  it('detects empty vs populated master profile', () => {
    expect(hasMasterProfileContent(createEmptyMasterProfile())).toBe(false);
    expect(hasMasterProfileContent(sampleProfile)).toBe(true);
  });

  it('formats structured anti-hallucination context for AI prompts', () => {
    const ctx = formatMasterResumeForAI(sampleProfile);
    expect(ctx).toContain('Nome: Ana Costa');
    expect(ctx).toContain('### Experiências Comprovadas');
    expect(ctx).toContain('Tech Lead Frontend @ Acme Tech (2023 - Atual)');
    expect(ctx).toContain('Reduzi o tempo de build em 40%.');
    expect(ctx).toContain('### Formação Acadêmica');
    expect(ctx).toContain('### Habilidades');
    expect(ctx).toContain('Frontend: React, TypeScript, UnoCSS');
  });

  it('builds clean ATS-friendly Markdown', () => {
    const md = buildMarkdownFromMasterResume(sampleProfile);
    expect(md).toContain('# Ana Costa');
    expect(md).toContain('## Resumo Profissional');
    expect(md).toContain('### Tech Lead Frontend, Acme Tech');
    expect(md).toContain('- Reduzi o tempo de build em 40%.');
    expect(md).toContain('## Artigos Selecionados');
    expect(md).toContain('[Acessibilidade na Web](https://anacosta.dev/a11y)');
    expect(md).toContain('Idiomas: Inglês (Avançado (C1))');
  });

  it('builds Typst code using the default serif theme with required metadata', () => {
    const typ = buildTypstFromMasterResume(sampleProfile);
    expect(typ).toContain('#set document(');
    expect(typ).toContain('title: "Currículo - Ana Costa"');
    expect(typ).toContain('author: "Ana Costa"');
    expect(typ).toContain('lang: "pt"');
    expect(typ).toContain('#let section(title)');
    expect(typ).toContain('#let entry(');
    expect(typ).toContain('#let skill(label, items)');
    expect(typ).toContain('Ana Costa');
    expect(typ).toContain('Tech Lead Frontend, Acme Tech');
  });
});
