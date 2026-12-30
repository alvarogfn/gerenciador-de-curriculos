import { describe, expect, it } from '@/test/tools';
import {
  buildTypstFromPlainText,
  detectFormat,
  escapeTypstText,
  groupPdfItemsIntoLines,
  sanitizeHtml,
  stripTypstDirectivesForText,
} from './index';

describe('document-extractor', () => {
  it('detects supported file formats by extension', () => {
    expect(detectFormat('cv.typ')).toBe('typst');
    expect(detectFormat('cv.pdf')).toBe('pdf');
    expect(detectFormat('cv.docx')).toBe('docx');
    expect(detectFormat('cv.md')).toBe('markdown');
    expect(detectFormat('cv.txt')).toBe('text');
  });

  it('strips stylistic Typst directives for plain-text indexing', () => {
    const out = stripTypstDirectivesForText('#set page(paper: "a4")\n= Resumo\nReact & TypeScript');
    expect(out).not.toContain('#set page');
    expect(out).toContain('Resumo');
    expect(out).toContain('React & TypeScript');
  });

  it('groups PDF items into top-to-bottom ordered lines', () => {
    const lines = groupPdfItemsIntoLines([
      { str: 'World', transform: [1, 0, 0, 1, 50, 100] },
      { str: 'Hello', transform: [1, 0, 0, 1, 10, 100] },
      { str: 'Header', transform: [1, 0, 0, 1, 10, 200] },
    ]);
    expect(lines).toBe('Header\nHello World');
  });

  it('escapes Typst markup characters and converts bullets', () => {
    expect(escapeTypstText('a@b.com #1 $50')).toBe('a\\@b.com \\#1 \\$50');
    const typ = buildTypstFromPlainText('Ana', '• Liderou squad');
    expect(typ).toContain('#set document(');
    expect(typ).toContain('- Liderou squad');
  });

  it('sanitizes dangerous HTML tags', () => {
    const clean = sanitizeHtml('<p>ok</p><script>alert(1)</script>');
    expect(clean).toContain('<p>ok</p>');
    expect(clean).not.toContain('<script>');
  });
});
