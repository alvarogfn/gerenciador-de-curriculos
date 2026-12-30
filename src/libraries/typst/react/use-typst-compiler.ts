import { useCallback, useEffect, useRef, useState } from 'react';
import { getTypstEngine, type TypstDiagnostic } from '../core/engine';

export function useTypstCompiler(code: string, debounceMs = 300) {
  const [svgPages, setSvgPages] = useState<string[]>([]);
  const [diagnostics, setDiagnostics] = useState<TypstDiagnostic[]>([]);
  const [isCompiling, setIsCompiling] = useState(false);
  const [durationMs, setDurationMs] = useState<number | undefined>(undefined);
  const compileIdRef = useRef(0);
  const lastRunAtRef = useRef(0);

  const runCompile = useCallback(async (source: string) => {
    const id = ++compileIdRef.current;
    setIsCompiling(true);
    lastRunAtRef.current = Date.now();
    try {
      const result = await getTypstEngine().compileSvg(source, id);
      if (id !== compileIdRef.current) return;
      if (result.svgPages.length > 0) {
        setSvgPages(result.svgPages);
      }
      setDiagnostics(result.diagnostics);
      setDurationMs(result.durationMs);
    } catch (err) {
      if (id !== compileIdRef.current) return;
      const message = err instanceof Error ? err.message : 'Erro ao compilar Typst.';
      setDiagnostics([{ severity: 'error', message }]);
    } finally {
      if (id === compileIdRef.current) {
        setIsCompiling(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!code.trim()) {
      const resetTimer = window.setTimeout(() => {
        setSvgPages([]);
        setDiagnostics([]);
      }, 0);
      return () => window.clearTimeout(resetTimer);
    }

    const elapsed = Date.now() - lastRunAtRef.current;
    const delay = elapsed > 2000 ? 0 : debounceMs;
    const timer = window.setTimeout(() => {
      void runCompile(code);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [code, debounceMs, runCompile]);

  const exportPdf = useCallback(async (source: string) => {
    return getTypstEngine().exportPdf(source);
  }, []);

  return {
    svgPages,
    diagnostics,
    isCompiling,
    durationMs,
    recompile: () => runCompile(code),
    exportPdf,
  };
}
