import { describe, expect, it } from 'vitest';
import { detectTaggedPdf, splitTypstSvgPages } from '@/services/typst/engine';

describe('Typst engine utilities', () => {
  it('splits multi-page SVG documents', () => {
    const multi = '<svg id="p1"></svg>\n<svg id="p2"></svg>';
    expect(splitTypstSvgPages(multi)).toHaveLength(2);
    expect(splitTypstSvgPages('<svg id="single"></svg>')).toHaveLength(1);
    expect(splitTypstSvgPages('')).toHaveLength(0);
  });

  it('detects Tagged PDF markers', () => {
    const tagged = new TextEncoder().encode('%PDF-1.7\n<< /Type /Catalog /StructTreeRoot 5 0 R >>');
    const plain = new TextEncoder().encode('%PDF-1.7\n<< /Type /Catalog >>');
    expect(detectTaggedPdf(tagged)).toBe(true);
    expect(detectTaggedPdf(plain)).toBe(false);
  });
});
