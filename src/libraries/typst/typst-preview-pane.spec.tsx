import { vi } from 'vitest';
import { describe, expect, it, render } from '@/test/tools';
import { TypstPreviewPane, type AccessibilityIssue, type TypstDiagnostic } from './index';

const EMPTY_DIAGNOSTICS: TypstDiagnostic[] = [];
const EMPTY_ISSUES: AccessibilityIssue[] = [];
const SVG_PAGES = ['<svg viewBox="0 0 100 100"><text x="10" y="20">Hello</text></svg>'];

describe('TypstPreviewPane', () => {
  it('renders sanitized SVG page and export actions', async () => {
    const onExportPdf = vi.fn();
    const onPrintPdf = vi.fn();

    const screen = await render(
      <TypstPreviewPane
        accessibilityIssues={EMPTY_ISSUES}
        diagnostics={EMPTY_DIAGNOSTICS}
        isCompiling={false}
        onExportPdf={onExportPdf}
        onPrintPdf={onPrintPdf}
        svgPages={SVG_PAGES}
      />,
    );

    await expect.element(screen.getByTestId('typst-preview-pane')).toBeVisible();
    await expect.element(screen.getByRole('button', { name: 'Imprimir' })).toBeVisible();
    await expect.element(screen.getByRole('button', { name: 'PDF' })).toBeVisible();
  });
});
