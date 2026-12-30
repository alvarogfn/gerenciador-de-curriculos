import { CodeEditor, type EditorDiagnostic } from 'libraries/code-editor';
import { lintTypstAccessibility, type TypstDiagnostic } from 'libraries/typst';
import { useMemo, type ReactNode } from 'react';

export interface TypstCodeEditorProps {
  readonly className?: string;
  readonly compilerDiagnostics?: readonly TypstDiagnostic[];
  readonly onChange: (value: string) => void;
  readonly onSelectionChange?: (selectedText: string) => void;
  readonly readOnly?: boolean;
  readonly value: string;
}

const EMPTY_DIAGNOSTICS: readonly TypstDiagnostic[] = [];

export function TypstCodeEditor({
  className = '',
  compilerDiagnostics = EMPTY_DIAGNOSTICS,
  onChange,
  onSelectionChange,
  readOnly = false,
  value,
}: TypstCodeEditorProps): ReactNode {
  const diagnostics = useMemo<EditorDiagnostic[]>(() => {
    const a11y: EditorDiagnostic[] = lintTypstAccessibility(value).map((issue) => ({
      column: issue.column,
      line: issue.line,
      message: `[A11y] ${issue.message}`,
      severity: issue.severity === 'error' ? 'error' : 'warning',
      source: 'typst-a11y',
    }));

    const compiler: EditorDiagnostic[] = compilerDiagnostics.map((diag) => ({
      column: diag.column,
      line: diag.line,
      message: diag.message,
      severity:
        diag.severity === 'error' ? 'error' : diag.severity === 'warning' ? 'warning' : 'info',
      source: 'typst-compiler',
    }));

    return [...a11y, ...compiler];
  }, [compilerDiagnostics, value]);

  return (
    <CodeEditor
      className={className}
      diagnostics={diagnostics}
      onChange={onChange}
      onSelectionChange={onSelectionChange}
      readOnly={readOnly}
      value={value}
    />
  );
}
