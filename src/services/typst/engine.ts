export interface TypstDiagnostic {
  severity: 'error' | 'warning' | 'info';
  message: string;
  path?: string;
  range?: string;
  line?: number;
  column?: number;
}

export interface TypstCompileResult {
  compileId: number;
  svgPages: string[];
  diagnostics: TypstDiagnostic[];
  durationMs: number;
}

export interface TypstPdfResult {
  compileId: number;
  pdfBytes: Uint8Array;
  diagnostics: TypstDiagnostic[];
  isTaggedPdf: boolean;
  durationMs: number;
}

export interface ITypstEngine {
  compileSvg(code: string, compileId?: number): Promise<TypstCompileResult>;
  exportPdf(code: string): Promise<TypstPdfResult>;
  dispose(): void;
}

export interface TypstWorkerRequest {
  type: 'compile-svg' | 'export-pdf' | 'ping';
  compileId: number;
  code: string;
}

export type TypstWorkerResponse =
  | {
      type: 'compile-svg-result';
      compileId: number;
      svgPages: string[];
      diagnostics: TypstDiagnostic[];
      durationMs: number;
    }
  | {
      type: 'export-pdf-result';
      compileId: number;
      pdfBytes: ArrayBuffer;
      diagnostics: TypstDiagnostic[];
      isTaggedPdf: boolean;
      durationMs: number;
    }
  | {
      type: 'error';
      compileId: number;
      message: string;
      diagnostics: TypstDiagnostic[];
    }
  | {
      type: 'pong';
      compileId: number;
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
  private worker: Worker | null = null;
  private nextId = 1;
  private latestSvgCompileId = 0;
  private pending = new Map<
    number,
    {
      resolve: (value: TypstWorkerResponse) => void;
      reject: (reason?: unknown) => void;
    }
  >();

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('../../workers/typst.worker.ts', import.meta.url), {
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
      this.pending.set(req.compileId, { resolve, reject });
      worker.postMessage(req);
    });
  }

  async compileSvg(code: string, explicitCompileId?: number): Promise<TypstCompileResult> {
    const compileId = explicitCompileId ?? this.nextId++;
    if (compileId > this.latestSvgCompileId) {
      this.latestSvgCompileId = compileId;
    }

    const res = await this.send({ type: 'compile-svg', compileId, code });

    // Discard stale compilation results from earlier keystrokes
    if (compileId < this.latestSvgCompileId) {
      return {
        compileId,
        svgPages: [],
        diagnostics: [],
        durationMs: 0,
      };
    }

    if (res.type === 'compile-svg-result') {
      return {
        compileId: res.compileId,
        svgPages: res.svgPages,
        diagnostics: res.diagnostics,
        durationMs: res.durationMs,
      };
    }

    if (res.type === 'error') {
      return {
        compileId: res.compileId,
        svgPages: [],
        diagnostics:
          res.diagnostics.length > 0
            ? res.diagnostics
            : [{ severity: 'error', message: res.message }],
        durationMs: 0,
      };
    }

    return { compileId, svgPages: [], diagnostics: [], durationMs: 0 };
  }

  async exportPdf(code: string): Promise<TypstPdfResult> {
    const compileId = this.nextId++;
    const res = await this.send({ type: 'export-pdf', compileId, code });

    if (res.type === 'export-pdf-result') {
      return {
        compileId: res.compileId,
        pdfBytes: new Uint8Array(res.pdfBytes),
        diagnostics: res.diagnostics,
        isTaggedPdf: res.isTaggedPdf,
        durationMs: res.durationMs,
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
