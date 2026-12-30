export interface EditorDiagnostic {
  readonly column?: number;
  readonly line?: number;
  readonly message: string;
  readonly severity: 'error' | 'info' | 'warning';
  readonly source?: string;
}
