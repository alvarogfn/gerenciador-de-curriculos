import { describe, expect, it } from '@/test/tools';
import { detectTaggedPdf, lintTypstAccessibility, splitTypstSvgPages } from './index';

describe('libraries/typst', () => {
  it('flags missing document title and text lang', () => {
    const issues = lintTypstAccessibility('= Hello World');
    expect(issues.length).toBeGreaterThan(0);
  });

  it('passes accessible document header', () => {
    const code = `#set document(title: "CV", author: "Ana")
#set text(lang: "pt")

= Experiência
- Desenvolvedora`;
    const errors = lintTypstAccessibility(code).filter((i) => i.severity === 'error');
    expect(errors).toHaveLength(0);
  });

  it('detects Tagged PDF markers', () => {
    const tagged = new TextEncoder().encode('%PDF-1.7 /StructTreeRoot');
    const untagged = new TextEncoder().encode('%PDF-1.4 plain');
    expect(detectTaggedPdf(tagged)).toBe(true);
    expect(detectTaggedPdf(untagged)).toBe(false);
  });

  it('splits multi-page SVG documents', () => {
    const pages = splitTypstSvgPages('<svg>1</svg><svg>2</svg>');
    expect(pages).toHaveLength(2);
    expect(splitTypstSvgPages('')).toHaveLength(0);
  });
});
