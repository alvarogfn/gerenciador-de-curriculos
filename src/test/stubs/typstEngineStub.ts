import type { ITypstEngine, TypstCompileResult, TypstPdfResult } from '@/services/typst/engine';

export function createTypstEngineStub(overrides: Partial<ITypstEngine> = {}): ITypstEngine {
  return {
    async compileSvg(_code: string, compileId = 1): Promise<TypstCompileResult> {
      return {
        compileId,
        diagnostics: [],
        durationMs: 1,
        svgPages: ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"></svg>'],
      };
    },
    dispose(): void {
      // No worker in stub
    },
    async exportPdf(_code: string): Promise<TypstPdfResult> {
      const bytes = new TextEncoder().encode('%PDF-1.7 stub');
      return {
        compileId: 1,
        diagnostics: [],
        durationMs: 1,
        isTaggedPdf: true,
        pdfBytes: bytes,
      };
    },
    ...overrides,
  };
}
