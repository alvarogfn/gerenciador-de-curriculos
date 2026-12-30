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
  additionalInfo: 'Disponibilidade imediata.',
  articles: [
    {
      id: 'a1',
      title: 'Acessibilidade na Web',
      url: 'https://anacosta.dev/a11y',
    },
  ],
  education: [
    {
      degree: 'Bacharelado em Ciência da Computação',
      highlights: ['Monitoria de Estruturas de Dados'],
      id: 'ed1',
      institution: 'USP',
      location: 'São Paulo - SP',
      period: '2017 - 2021',
    },
  ],
  email: 'ana@exemplo.com',
  experiences: [
    {
      bullets: ['Reduzi o tempo de build em 40%.', 'Liderei migração para design system.'],
      company: 'Acme Tech',
      id: 'e1',
      period: '2023 - Atual',
      role: 'Tech Lead Frontend',
      technologies: 'React, TypeScript, Vite',
    },
  ],
  fullName: 'Ana Costa',
  github: 'https://github.com/anacosta',
  headline: 'Engenheira Frontend Sênior',
  id: 'default',
  languages: [
    {
      id: 'l1',
      level: 'Avançado (C1)',
      name: 'Inglês',
    },
  ],
  linkedin: 'https://linkedin.com/in/anacosta',
  location: 'São Paulo - SP | Remoto',
  phone: '+55 (11) 99999-0000',
  projects: [
    {
      bullets: ['Biblioteca acessível com testes automatizados.'],
      id: 'p1',
      link: 'https://github.com/anacosta/openui',
      name: 'OpenUI',
      period: '2024',
      stack: 'TypeScript, React',
    },
  ],
  skills: [
    {
      category: 'Frontend',
      id: 's1',
      items: 'React, TypeScript, UnoCSS',
    },
  ],
  summary: 'Experiência com React, TypeScript e arquitetura frontend.',
  updatedAt: Date.now(),
  website: 'https://anacosta.dev',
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
