import { vi } from 'vitest';
import { describe, expect, it, render } from '@/test/tools';
import { CodeEditor } from './index';

describe('libraries/code-editor', () => {
  it('mounts CodeMirror with initial text content', async () => {
    const onChange = vi.fn();
    const screen = await render(<CodeEditor onChange={onChange} value="= Título Inicial" />);

    await expect.element(screen.getByTestId('typst-code-editor')).toBeVisible();
    await expect.element(screen.getByText('= Título Inicial')).toBeVisible();
  });
});
