import { describe, expect, it } from 'vitest';
import { lintTypstAccessibility } from '@/services/typst/accessibilityLinter';
import {
  ACCESSIBLE_MINIMAL_EN,
  ACCESSIBLE_STARTER_PT,
} from '@/services/typst/templates/accessibleStarter';

describe('lintTypstAccessibility', () => {
  it('passes starter templates with zero issues', () => {
    expect(lintTypstAccessibility(ACCESSIBLE_STARTER_PT)).toEqual([]);
    expect(lintTypstAccessibility(ACCESSIBLE_MINIMAL_EN)).toEqual([]);
  });

  it('detects missing #set document metadata and lang', () => {
    const issues = lintTypstAccessibility('= Nome\nOlá mundo');
    expect(issues.some((i) => i.ruleId === 'document-metadata')).toBe(true);
    expect(issues.some((i) => i.ruleId === 'document-lang')).toBe(true);
  });

  it('detects heading hierarchy jumps', () => {
    const code = `#set document(title: "CV", author: "Ana")
#set text(lang: "pt")
= Nome
=== Salto inválido`;
    const issues = lintTypstAccessibility(code);
    const jump = issues.find((i) => i.ruleId === 'heading-hierarchy');
    expect(jump).toBeDefined();
    expect(jump?.line).toBe(4);
  });

  it('detects manual Unicode bullets', () => {
    const code = `#set document(title: "CV", author: "Ana")
#set text(lang: "pt")
= Nome
• Item manual`;
    const issues = lintTypstAccessibility(code);
    expect(issues.some((i) => i.ruleId === 'semantic-lists' && i.line === 4)).toBe(true);
  });

  it('detects #image without alt text', () => {
    const code = `#set document(title: "CV", author: "Ana")
#set text(lang: "pt")
= Nome
#image("foto.png", width: 2cm)`;
    const issues = lintTypstAccessibility(code);
    expect(issues.some((i) => i.ruleId === 'image-alt-text' && i.line === 4)).toBe(true);
  });

  it('detects unwrapped decorative #line', () => {
    const code = `#set document(title: "CV", author: "Ana")
#set text(lang: "pt")
= Nome
#line(length: 100%)`;
    const issues = lintTypstAccessibility(code);
    expect(issues.some((i) => i.ruleId === 'decorative-artifact' && i.line === 4)).toBe(true);
  });

  it('detects Private Use Area (PUA) icons', () => {
    const code = `#set document(title: "CV", author: "Ana")
#set text(lang: "pt")
= Nome
\uE001 github.com/ana`;
    const issues = lintTypstAccessibility(code);
    expect(issues.some((i) => i.ruleId === 'pua-icons' && i.line === 4)).toBe(true);
  });
});
