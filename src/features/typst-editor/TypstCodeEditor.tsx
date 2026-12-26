import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { bracketMatching, indentOnInput, syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language';
import { linter, lintGutter, type Diagnostic } from '@codemirror/lint';
import { EditorState } from '@codemirror/state';
import { EditorView, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view';
import { autocompletion } from '@codemirror/autocomplete';
import { typst_lezer } from 'codemirror-lang-typst/lezer';
import { useEffect, useRef } from 'react';
import { lintTypstAccessibility } from '@/services/typst/accessibilityLinter';
import type { TypstDiagnostic } from '@/services/typst/engine';

export interface TypstCodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSelectionChange?: (selectedText: string) => void;
  compilerDiagnostics?: TypstDiagnostic[];
  readOnly?: boolean;
  className?: string;
}

function lineColToPos(doc: EditorState['doc'], line?: number, col?: number): { from: number; to: number } {
  const safeLine = Math.max(1, Math.min(doc.lines, line ?? 1));
  const lineObj = doc.line(safeLine);
  const from = Math.min(lineObj.to, lineObj.from + Math.max(0, (col ?? 1) - 1));
  const to = Math.min(lineObj.to, from + Math.max(1, Math.min(8, lineObj.to - from)));
  return { from, to: Math.max(from, to) };
}

export function TypstCodeEditor({
  value,
  onChange,
  onSelectionChange,
  compilerDiagnostics = [],
  readOnly = false,
  className = '',
}: TypstCodeEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onSelectionChangeRef = useRef(onSelectionChange);
  const diagnosticsRef = useRef<TypstDiagnostic[]>(compilerDiagnostics);

  useEffect(() => {
    onChangeRef.current = onChange;
    onSelectionChangeRef.current = onSelectionChange;
    diagnosticsRef.current = compilerDiagnostics;
  }, [onChange, onSelectionChange, compilerDiagnostics]);

  useEffect(() => {
    if (!containerRef.current) return;

    const combinedLintSource = linter((view) => {
      const code = view.state.doc.toString();
      const result: Diagnostic[] = [];

      // Accessibility linter (7 PDF/UA-1 rules)
      for (const issue of lintTypstAccessibility(code)) {
        const range = lineColToPos(view.state.doc, issue.line, issue.column);
        result.push({
          from: range.from,
          to: range.to,
          severity: issue.severity === 'error' ? 'error' : 'warning',
          message: `[A11y] ${issue.message}`,
          source: 'typst-a11y',
        });
      }

      // WASM Compiler diagnostics
      for (const diag of diagnosticsRef.current) {
        const range = lineColToPos(view.state.doc, diag.line, diag.column);
        result.push({
          from: range.from,
          to: range.to,
          severity: diag.severity === 'error' ? 'error' : diag.severity === 'warning' ? 'warning' : 'info',
          message: diag.message,
          source: 'typst-compiler',
        });
      }

      return result;
    }, { delay: 350 });

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        history(),
        bracketMatching(),
        indentOnInput(),
        autocompletion(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        typst_lezer(),
        lintGutter(),
        combinedLintSource,
        keymap.of([...defaultKeymap, ...historyKeymap]),
        EditorView.lineWrapping,
        EditorState.readOnly.of(readOnly),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
          if (update.selectionSet && onSelectionChangeRef.current) {
            const sel = update.state.selection.main;
            const text = sel.empty ? '' : update.state.sliceDoc(sel.from, sel.to);
            onSelectionChangeRef.current(text);
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: containerRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Intentionally initialize EditorView once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly]);

  // Keep external updates (AI accept, template switch) synced into CodeMirror
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (value !== current) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  return (
    <div
      ref={containerRef}
      className={`h-full w-full overflow-hidden bg-white ${className}`}
      data-testid="typst-code-editor"
    />
  );
}
