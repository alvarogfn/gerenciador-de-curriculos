import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { sanitizeSvg } from '@/utils/sanitize';
import type { AccessibilityIssue } from '../../core/accessibility-linter';
import type { TypstDiagnostic } from '../../core/engine';

export interface TypstPreviewPaneProps {
  accessibilityIssues: AccessibilityIssue[];
  compileDurationMs?: number;
  diagnostics: TypstDiagnostic[];
  isCompiling: boolean;
  isExporting?: boolean;
  onExportPdf: () => void;
  onPrintPdf: () => void;
  svgPages: string[];
}

interface SanitizedPageEntry {
  readonly html: { readonly __html: string };
  readonly key: string;
}

export function TypstPreviewPane({
  accessibilityIssues,
  compileDurationMs,
  diagnostics,
  isCompiling,
  isExporting = false,
  onExportPdf,
  onPrintPdf,
  svgPages,
}: TypstPreviewPaneProps) {
  const [zoom, setZoom] = useState(1);

  const sanitizedPages = useMemo<readonly SanitizedPageEntry[]>(() => {
    const seen = new Map<string, number>();
    return svgPages.map((svg) => {
      const clean = sanitizeSvg(svg);
      const count = (seen.get(clean) ?? 0) + 1;
      seen.set(clean, count);
      return {
        html: { __html: clean },
        key: `${clean.length}:${clean.slice(0, 24)}:${clean.slice(-24)}:${count}`,
      };
    });
  }, [svgPages]);

  const handleZoomOut = useCallback(() => {
    setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))));
  }, []);

  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))));
  }, []);

  const containerStyle = useMemo(
    () => ({ maxWidth: `${Math.round(780 * zoom)}px`, width: `${Math.round(100 * zoom)}%` }),
    [zoom],
  );

  const errorDiagnostics = diagnostics.filter((d) => d.severity === 'error');
  const a11yErrors = accessibilityIssues.filter((i) => i.severity === 'error');

  return (
    <div className="flex h-full flex-col bg-surface-preview" data-testid="typst-preview-pane">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          {isCompiling ? (
            <span className="inline-flex items-center gap-1.5 text-teal-700 font-medium">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Compilando…
            </span>
          ) : errorDiagnostics.length > 0 ? (
            <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
              <AlertTriangle className="h-3.5 w-3.5" />
              {errorDiagnostics.length} erro(s)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {compileDurationMs ? `OK · ${compileDurationMs} ms` : 'Pronto'}
            </span>
          )}

          <span className="text-slate-300">|</span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
              a11yErrors.length > 0
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}
            title="Validação estática PDF/UA-1 (7 regras Typst)"
          >
            {a11yErrors.length > 0
              ? `A11y: ${accessibilityIssues.length} alerta(s)`
              : 'PDF/UA-1 OK'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            aria-label="Diminuir zoom"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus bg-transparent text-slate-700 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700 px-2.5 py-1.5 p-1.5"
            onClick={handleZoomOut}
            type="button"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-11 text-center text-xs font-mono text-slate-600">
            {Math.round(zoom * 100)}%
          </span>
          <button
            aria-label="Aumentar zoom"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus bg-transparent text-slate-700 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700 px-2.5 py-1.5 p-1.5"
            onClick={handleZoomIn}
            type="button"
          >
            <ZoomIn className="h-4 w-4" />
          </button>

          <button
            className="inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 active:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700 px-3 py-1.5 text-xs py-1 px-2"
            disabled={isExporting}
            onClick={onPrintPdf}
            title="Abrir PDF compilado para impressão nativa"
            type="button"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir
          </button>
          <button
            className="inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ui-focus bg-teal-700 text-white hover:bg-teal-800 active:bg-teal-900 dark:bg-teal-600 dark:hover:bg-teal-500 px-3.5 py-2 shadow-sm text-xs py-1 px-2.5"
            disabled={isExporting}
            onClick={onExportPdf}
            type="button"
          >
            {isExporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            PDF
          </button>
        </div>
      </div>

      {/* Compiler errors banner */}
      {errorDiagnostics.length > 0 && (
        <div className="border-b border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 max-h-28 overflow-auto">
          <div className="font-semibold mb-1">Diagnósticos do compilador Typst:</div>
          <ul className="list-disc pl-4 space-y-0.5 font-mono">
            {errorDiagnostics.slice(0, 6).map((d) => (
              <li key={`${d.line ?? 0}:${d.column ?? 0}:${d.message}`}>
                {d.line ? `L${d.line}: ` : ''}
                {d.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Paginated SVG viewport */}
      <div className="flex-1 overflow-auto p-4 sm:p-6">
        {sanitizedPages.length > 0 ? (
          <div
            className="mx-auto flex flex-col items-center gap-5 transition-transform origin-top"
            style={containerStyle}
          >
            {sanitizedPages.map((entry) => (
              <div
                className="typst-svg-page w-full rounded-sm bg-white shadow-[0_6px_24px_rgba(15,23,42,0.12)] ring-1 ring-slate-900/5 overflow-hidden"
                dangerouslySetInnerHTML={entry.html}
                key={entry.key}
              />
            ))}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:bg-slate-900 dark:border-slate-700/80 max-w-sm p-6 text-center">
              <p className="text-sm font-medium text-slate-800">
                {isCompiling ? 'Compilando visualização…' : 'Preview disponível após compilação'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                A visualização é atualizada automaticamente enquanto você edita.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
