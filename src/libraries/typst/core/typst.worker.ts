/// <reference lib="webworker" />
import {
  createTypstCompiler,
  createTypstRenderer,
  initOptions,
  type TypstCompiler,
  type TypstRenderer,
} from '@myriaddreamin/typst.ts';
import compilerWasmUrl from '@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm?url';
import rendererWasmUrl from '@myriaddreamin/typst-ts-renderer/pkg/typst_ts_renderer_bg.wasm?url';
import {
  detectTaggedPdf,
  splitTypstSvgPages,
  type TypstDiagnostic,
  type TypstWorkerRequest,
  type TypstWorkerResponse,
} from './engine';

let compilerPromise: null | Promise<TypstCompiler> = null;
let rendererPromise: null | Promise<TypstRenderer> = null;

function parseRangePosition(range?: string): { column?: number; line?: number } {
  if (!range) return {};
  const match = range.match(/(\d+):(\d+)/);
  if (!match) return {};
  return {
    column: Number.parseInt(match[2], 10),
    line: Number.parseInt(match[1], 10),
  };
}

function normalizeDiagnostics(raw: unknown): TypstDiagnostic[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    if (typeof item === 'string') {
      const m = item.match(/:(\d+):(\d+):/);
      return {
        column: m ? Number.parseInt(m[2], 10) : undefined,
        line: m ? Number.parseInt(m[1], 10) : undefined,
        message: item,
        severity: item.toLowerCase().includes('warning') ? 'warning' : 'error',
      };
    }
    const obj = item as Record<string, unknown>;
    const range = typeof obj.range === 'string' ? obj.range : undefined;
    const pos = parseRangePosition(range);
    const sev = String(obj.severity ?? 'error').toLowerCase();
    return {
      column: pos.column,
      line: pos.line,
      message: String(obj.message ?? 'Erro de compilação Typst'),
      path: typeof obj.path === 'string' ? obj.path : undefined,
      range,
      severity: sev.includes('warn') ? 'warning' : sev.includes('info') ? 'info' : 'error',
    };
  });
}

async function getCompiler(): Promise<TypstCompiler> {
  if (!compilerPromise) {
    compilerPromise = (async () => {
      const compiler = createTypstCompiler();
      await compiler.init({
        beforeBuild: [initOptions.loadFonts([], { assets: ['text'] })],
        getModule: () => compilerWasmUrl,
      });
      return compiler;
    })().catch((err) => {
      compilerPromise = null;
      throw err;
    });
  }
  return compilerPromise;
}

async function getRenderer(): Promise<TypstRenderer> {
  if (!rendererPromise) {
    rendererPromise = (async () => {
      const renderer = createTypstRenderer();
      await renderer.init({
        getModule: () => rendererWasmUrl,
      });
      return renderer;
    })().catch((err) => {
      rendererPromise = null;
      throw err;
    });
  }
  return rendererPromise;
}

self.onmessage = async (event: MessageEvent<TypstWorkerRequest>) => {
  const req = event.data;

  if (req.type === 'ping') {
    const response: TypstWorkerResponse = { compileId: req.compileId, type: 'pong' };
    self.postMessage(response);
    return;
  }

  const start = performance.now();
  try {
    const compiler = await getCompiler();
    compiler.addSource('/main.typ', req.code);

    if (req.type === 'compile-svg') {
      const compiled = await compiler.compile({
        diagnostics: 'full',
        format: 0, // CompileFormatEnum.vector
        mainFilePath: '/main.typ',
      });
      const diagnostics = normalizeDiagnostics(compiled.diagnostics);
      let svgPages: string[] = [];

      if (compiled.result) {
        const renderer = await getRenderer();
        const svg = await renderer.renderSvg({
          artifactContent: compiled.result,
          format: 'vector',
        });
        svgPages = splitTypstSvgPages(svg);
      }

      const response: TypstWorkerResponse = {
        compileId: req.compileId,
        diagnostics,
        durationMs: Math.round(performance.now() - start),
        svgPages,
        type: 'compile-svg-result',
      };
      self.postMessage(response);
      return;
    }

    if (req.type === 'export-pdf') {
      const compiled = await compiler.compile({
        diagnostics: 'full',
        format: 1, // CompileFormatEnum.pdf
        mainFilePath: '/main.typ',
      });
      const diagnostics = normalizeDiagnostics(compiled.diagnostics);

      if (!compiled.result) {
        const firstErr = diagnostics.find((d) => d.severity === 'error')?.message;
        const response: TypstWorkerResponse = {
          compileId: req.compileId,
          diagnostics,
          message: firstErr ?? 'Não foi possível gerar o PDF devido a erros no código Typst.',
          type: 'error',
        };
        self.postMessage(response);
        return;
      }

      const pdfBytes = compiled.result;
      const isTaggedPdf = detectTaggedPdf(pdfBytes);
      const copy = new ArrayBuffer(pdfBytes.byteLength);
      new Uint8Array(copy).set(pdfBytes);

      const response: TypstWorkerResponse = {
        compileId: req.compileId,
        diagnostics,
        durationMs: Math.round(performance.now() - start),
        isTaggedPdf,
        pdfBytes: copy,
        type: 'export-pdf-result',
      };
      self.postMessage(response, [copy]);
      return;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const response: TypstWorkerResponse = {
      compileId: req.compileId,
      diagnostics: [{ message, severity: 'error' }],
      message,
      type: 'error',
    };
    self.postMessage(response);
  }
};
