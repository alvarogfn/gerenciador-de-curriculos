import { autocompletion } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import {
  bracketMatching,
  defaultHighlightStyle,
  indentOnInput,
  syntaxHighlighting,
} from '@codemirror/language';
import { linter, lintGutter, type Diagnostic } from '@codemirror/lint';
import { EditorState } from '@codemirror/state';
import { EditorView, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view';
import { typst_lezer } from 'codemirror-lang-typst/lezer';
import { useEffect, useRef, type ReactNode } from 'react';
import type { EditorDiagnostic } from '../../core/diagnostics';

export interface CodeEditorProps {
  readonly className?: string;
  readonly diagnostics?: readonly EditorDiagnostic[];
  readonly onChange: (value: string) => void;
  readonly onSelectionChange?: (selectedText: string) => void;
  readonly readOnly?: boolean;
  readonly value: string;
}

function lineColToPos(
  doc: EditorState['doc'],
  line?: number,
  col?: number,
): { readonly from: number; readonly to: number } {
  const safeLine = Math.max(1, Math.min(doc.lines, line ?? 1));
  const lineObj = doc.line(safeLine);
  const from = Math.min(lineObj.to, lineObj.from + Math.max(0, (col ?? 1) - 1));
  const to = Math.min(lineObj.to, from + Math.max(1, Math.min(8, lineObj.to - from)));
  return { from, to: Math.max(from, to) };
}

const EMPTY_DIAGNOSTICS: readonly EditorDiagnostic[] = [];

function CodeEditor({
  className = '',
  diagnostics = EMPTY_DIAGNOSTICS,
  onChange,
  onSelectionChange,
  readOnly = false,
  value,
}: CodeEditorProps): ReactNode {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onSelectionChangeRef = useRef(onSelectionChange);
  const diagnosticsRef = useRef<readonly EditorDiagnostic[]>(diagnostics);

  useEffect(() => {
    onChangeRef.current = onChange;
    onSelectionChangeRef.current = onSelectionChange;
    diagnosticsRef.current = diagnostics;
  }, [diagnostics, onChange, onSelectionChange]);

  useEffect(() => {
    if (!containerRef.current) return;

    const diagnosticLintSource = linter(
      (view) => {
        const result: Diagnostic[] = [];
        for (const diag of diagnosticsRef.current) {
          const range = lineColToPos(view.state.doc, diag.line, diag.column);
          result.push({
            from: range.from,
            message: diag.message,
            severity:
              diag.severity === 'error'
                ? 'error'
                : diag.severity === 'warning'
                  ? 'warning'
                  : 'info',
            source: diag.source ?? 'editor',
            to: range.to,
          });
        }
        return result;
      },
      { delay: 300 },
    );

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
        diagnosticLintSource,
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
      parent: containerRef.current,
      state,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Initialize EditorView once per mount/readOnly toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (value !== current) {
      view.dispatch({
        changes: { from: 0, insert: value, to: current.length },
      });
    }
  }, [value]);

  return (
    <div
      className={`h-full w-full overflow-hidden bg-white ${className}`}
      data-testid="typst-code-editor"
      ref={containerRef}
    />
  );
}

export { CodeEditor };
