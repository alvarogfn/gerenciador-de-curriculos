export interface TypstDiagnostic {
  column?: number;
  line?: number;
  message: string;
  path?: string;
  range?: string;
  severity: 'error' | 'info' | 'warning';
}

export interface TypstCompileResult {
  compileId: number;
  diagnostics: TypstDiagnostic[];
  durationMs: number;
  svgPages: string[];
}

export interface TypstPdfResult {
  compileId: number;
  diagnostics: TypstDiagnostic[];
  durationMs: number;
  isTaggedPdf: boolean;
  pdfBytes: Uint8Array;
}

export interface ITypstEngine {
  compileSvg(code: string, compileId?: number): Promise<TypstCompileResult>;
  dispose(): void;
  exportPdf(code: string): Promise<TypstPdfResult>;
}

export interface TypstWorkerRequest {
  code: string;
  compileId: number;
  type: 'compile-svg' | 'export-pdf' | 'ping';
}

export type TypstWorkerResponse =
  | {
      compileId: number;
      diagnostics: TypstDiagnostic[];
      durationMs: number;
      isTaggedPdf: boolean;
      pdfBytes: ArrayBuffer;
      type: 'export-pdf-result';
    }
  | {
      compileId: number;
      diagnostics: TypstDiagnostic[];
      durationMs: number;
      svgPages: string[];
      type: 'compile-svg-result';
    }
  | {
      compileId: number;
      diagnostics: TypstDiagnostic[];
      message: string;
      type: 'error';
    }
  | {
      compileId: number;
      type: 'pong';
    };

/**
 * Splits a multi-page SVG document produced by typst-ts-renderer into
 * individual page SVG strings so the preview pane can virtualize/paginate.
 */
export function splitTypstSvgPages(svg: string): string[] {
  const trimmed = svg.trim();
  if (!trimmed) return [];

  // Check if renderer emitted <g class="typst-page" ...> inside a root <svg>
  const pageMatches = trimmed.match(/<svg[\s\S]*?<\/svg>/gi);
  if (pageMatches && pageMatches.length > 1) {
    return pageMatches;
  }

  return [trimmed];
}

/**
 * Lightweight heuristic check for Tagged PDF structure (/StructTreeRoot or /MarkInfo)
 * in exported PDF bytes. Typst >= 0.14 produces Tagged PDF by default.
 */
export function detectTaggedPdf(pdfBytes: Uint8Array): boolean {
  const sampleLength = Math.min(pdfBytes.byteLength, 256 * 1024);
  const tailStart = Math.max(0, pdfBytes.byteLength - 256 * 1024);
  const decoder = new TextDecoder('latin1');
  const headText = decoder.decode(pdfBytes.subarray(0, sampleLength));
  const tailText = tailStart > 0 ? decoder.decode(pdfBytes.subarray(tailStart)) : '';
  const combined = headText + '\n' + tailText;
  return combined.includes('/StructTreeRoot') || combined.includes('/MarkInfo');
}

export class TypstWorkerEngine implements ITypstEngine {
  private worker: null | Worker = null;
  private nextId = 1;
  private latestSvgCompileId = 0;
  private pending = new Map<
    number,
    {
      reject: (reason?: unknown) => void;
      resolve: (value: TypstWorkerResponse) => void;
    }
  >();

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./typst.worker.ts', import.meta.url), {
        type: 'module',
      });
      this.worker.onmessage = (event: MessageEvent<TypstWorkerResponse>) => {
        const msg = event.data;
        const entry = this.pending.get(msg.compileId);
        if (!entry) return;
        this.pending.delete(msg.compileId);
        entry.resolve(msg);
      };
      this.worker.onerror = (event) => {
        const err = new Error(event.message || 'Erro no Web Worker do compilador Typst');
        for (const [, entry] of this.pending) {
          entry.reject(err);
        }
        this.pending.clear();
      };
    }
    return this.worker;
  }

  private send(req: TypstWorkerRequest): Promise<TypstWorkerResponse> {
    const worker = this.ensureWorker();
    return new Promise((resolve, reject) => {
      this.pending.set(req.compileId, { reject, resolve });
      worker.postMessage(req);
    });
  }

  async compileSvg(code: string, explicitCompileId?: number): Promise<TypstCompileResult> {
    const compileId = explicitCompileId ?? this.nextId++;
    if (compileId > this.latestSvgCompileId) {
      this.latestSvgCompileId = compileId;
    }

    const res = await this.send({ code, compileId, type: 'compile-svg' });

    // Discard stale compilation results from earlier keystrokes
    if (compileId < this.latestSvgCompileId) {
      return {
        compileId,
        diagnostics: [],
        durationMs: 0,
        svgPages: [],
      };
    }

    if (res.type === 'compile-svg-result') {
      return {
        compileId: res.compileId,
        diagnostics: res.diagnostics,
        durationMs: res.durationMs,
        svgPages: res.svgPages,
      };
    }

    if (res.type === 'error') {
      return {
        compileId: res.compileId,
        diagnostics:
          res.diagnostics.length > 0
            ? res.diagnostics
            : [{ message: res.message, severity: 'error' }],
        durationMs: 0,
        svgPages: [],
      };
    }

    return { compileId, diagnostics: [], durationMs: 0, svgPages: [] };
  }

  async exportPdf(code: string): Promise<TypstPdfResult> {
    const compileId = this.nextId++;
    const res = await this.send({ code, compileId, type: 'export-pdf' });

    if (res.type === 'export-pdf-result') {
      return {
        compileId: res.compileId,
        diagnostics: res.diagnostics,
        durationMs: res.durationMs,
        isTaggedPdf: res.isTaggedPdf,
        pdfBytes: new Uint8Array(res.pdfBytes),
      };
    }

    if (res.type === 'error') {
      throw new Error(res.message || 'Falha ao exportar PDF no Typst WASM.');
    }

    throw new Error('Resposta inesperada do Web Worker Typst.');
  }

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.pending.clear();
  }
}

let singletonEngine: ITypstEngine | null = null;

export function getTypstEngine(): ITypstEngine {
  if (!singletonEngine) {
    singletonEngine = new TypstWorkerEngine();
  }
  return singletonEngine;
}
