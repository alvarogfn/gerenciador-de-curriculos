import { describe, expect, it } from 'vitest';
import { buildTypstFromPlainText, escapeTypstText } from '@/services/storage/fileExtractors';
import { lintTypstAccessibility } from '@/services/typst/accessibilityLinter';

describe('buildTypstFromPlainText', () => {
  it('escapes Typst special characters cleanly', () => {
    expect(escapeTypstText('email@example.com #1 $100 *bold*')).toBe(
      'email\\@example.com \\#1 \\$100 \\*bold\\*',
    );
  });

  it('preserves extracted content and produces accessible Typst', () => {
    const typst = buildTypstFromPlainText(
      'Currículo João',
      'Engenheiro de Software\ncontato@joao.dev\n• Desenvolveu API em Node.js\n• Reduziu latência em 40%',
    );

    expect(typst).toContain('= Currículo João');
    expect(typst).toContain('Engenheiro de Software');
    expect(typst).toContain('contato\\@joao.dev');
    expect(typst).toContain('- Desenvolveu API em Node.js');
    expect(typst).not.toContain('Empresa Exemplo');
    expect(lintTypstAccessibility(typst)).toEqual([]);
  });
});
