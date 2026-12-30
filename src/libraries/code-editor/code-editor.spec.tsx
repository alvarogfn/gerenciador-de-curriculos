import { vi } from 'vitest';
import { describe, expect, it, render } from '@/test/tools';
import { CodeEditor, InlineDiffEditor } from './index';

describe('libraries/code-editor', () => {
  it('mounts CodeMirror with initial text content', async () => {
    const onChange = vi.fn();
    const screen = await render(<CodeEditor onChange={onChange} value="= Título Inicial" />);

    await expect.element(screen.getByTestId('typst-code-editor')).toBeVisible();
    await expect.element(screen.getByText('= Título Inicial')).toBeVisible();
  });

  it('mounts InlineDiffEditor with original and proposed code', async () => {
    const onApplyFinal = vi.fn();
    const onCancel = vi.fn();
    const screen = await render(
      <InlineDiffEditor
        onApplyFinal={onApplyFinal}
        onCancel={onCancel}
        originalCode="= Antigo"
        proposedCode="= Novo"
      />,
    );

    await expect.element(screen.getByTestId('inline-diff-controller')).toBeVisible();
  });
});
