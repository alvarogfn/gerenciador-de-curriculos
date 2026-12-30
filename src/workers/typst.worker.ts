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
} from '../services/typst/engine';

let compilerPromise: Promise<TypstCompiler> | null = null;
let rendererPromise: Promise<TypstRenderer> | null = null;

function parseRangePosition(range?: string): { line?: number; column?: number } {
  if (!range) return {};
  const match = range.match(/(\d+):(\d+)/);
  if (!match) return {};
  return {
    line: Number.parseInt(match[1], 10),
    column: Number.parseInt(match[2], 10),
  };
}

function normalizeDiagnostics(raw: unknown): TypstDiagnostic[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    if (typeof item === 'string') {
      const m = item.match(/:(\d+):(\d+):/);
      return {
        severity: item.toLowerCase().includes('warning') ? 'warning' : 'error',
        message: item,
        line: m ? Number.parseInt(m[1], 10) : undefined,
        column: m ? Number.parseInt(m[2], 10) : undefined,
      };
    }
    const obj = item as Record<string, unknown>;
    const range = typeof obj.range === 'string' ? obj.range : undefined;
    const pos = parseRangePosition(range);
    const sev = String(obj.severity ?? 'error').toLowerCase();
    return {
      severity: sev.includes('warn') ? 'warning' : sev.includes('info') ? 'info' : 'error',
      message: String(obj.message ?? 'Erro de compilação Typst'),
      path: typeof obj.path === 'string' ? obj.path : undefined,
      range,
      line: pos.line,
      column: pos.column,
    };
  });
}

async function getCompiler(): Promise<TypstCompiler> {
  if (!compilerPromise) {
    compilerPromise = (async () => {
      const compiler = createTypstCompiler();
      await compiler.init({
        getModule: () => compilerWasmUrl,
        beforeBuild: [
          initOptions.loadFonts([], { assets: ['text'] }),
        ],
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
    const response: TypstWorkerResponse = { type: 'pong', compileId: req.compileId };
    self.postMessage(response);
    return;
  }

  const start = performance.now();
  try {
    const compiler = await getCompiler();
    compiler.addSource('/main.typ', req.code);

    if (req.type === 'compile-svg') {
      const compiled = await compiler.compile({
        mainFilePath: '/main.typ',
        format: 0, // CompileFormatEnum.vector
        diagnostics: 'full',
      });
      const diagnostics = normalizeDiagnostics(compiled.diagnostics);
      let svgPages: string[] = [];

      if (compiled.result) {
        const renderer = await getRenderer();
        const svg = await renderer.renderSvg({
          format: 'vector',
          artifactContent: compiled.result,
        });
        svgPages = splitTypstSvgPages(svg);
      }

      const response: TypstWorkerResponse = {
        type: 'compile-svg-result',
        compileId: req.compileId,
        svgPages,
        diagnostics,
        durationMs: Math.round(performance.now() - start),
      };
      self.postMessage(response);
      return;
    }

    if (req.type === 'export-pdf') {
      const compiled = await compiler.compile({
        mainFilePath: '/main.typ',
        format: 1, // CompileFormatEnum.pdf
        diagnostics: 'full',
      });
      const diagnostics = normalizeDiagnostics(compiled.diagnostics);

      if (!compiled.result) {
        const firstErr = diagnostics.find((d) => d.severity === 'error')?.message;
        const response: TypstWorkerResponse = {
          type: 'error',
          compileId: req.compileId,
          message: firstErr ?? 'Não foi possível gerar o PDF devido a erros no código Typst.',
          diagnostics,
        };
        self.postMessage(response);
        return;
      }

      const pdfBytes = compiled.result;
      const isTaggedPdf = detectTaggedPdf(pdfBytes);
      const copy = new ArrayBuffer(pdfBytes.byteLength);
      new Uint8Array(copy).set(pdfBytes);

      const response: TypstWorkerResponse = {
        type: 'export-pdf-result',
        compileId: req.compileId,
        pdfBytes: copy,
        diagnostics,
        isTaggedPdf,
        durationMs: Math.round(performance.now() - start),
      };
      self.postMessage(response, [copy]);
      return;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const response: TypstWorkerResponse = {
      type: 'error',
      compileId: req.compileId,
      message,
      diagnostics: [{ severity: 'error', message }],
    };
    self.postMessage(response);
  }
};
