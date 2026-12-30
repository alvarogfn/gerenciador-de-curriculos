import { vi } from 'vitest';
import { setLocalAiRuntimeForTesting } from 'libraries/local-ai';
import { afterEach, describe, expect, it, page, render, userEvent } from '@/test/tools';
import { createLocalAiStub } from '@/test/stubs/local-ai-stub';
import { DownloadProgressBanner } from './download-progress-banner';

describe('DownloadProgressBanner', () => {
  afterEach(() => {
    setLocalAiRuntimeForTesting(null);
  });

  it('stays hidden when no download is active', async () => {
    setLocalAiRuntimeForTesting(createLocalAiStub());
    await render(<DownloadProgressBanner />, { locale: 'pt' });
    await expect.element(page.getByRole('status')).not.toBeInTheDocument();
  });

  it('displays active background download progress and triggers cancel', async () => {
    const cancelDownload = vi.fn();
    const stub = createLocalAiStub();
    stub.cancelDownload = cancelDownload;
    stub.subscribeDownload = (kind, listener) => {
      listener(
        kind === 'llm'
          ? {
              error: null,
              loadedBytes: 42,
              modelId: 'onnx-community/gemma-3-270m-it-ONNX',
              progressPercent: 42,
              status: 'downloading',
              totalBytes: 100,
            }
          : {
              error: null,
              loadedBytes: 0,
              modelId: null,
              progressPercent: 0,
              status: 'idle',
              totalBytes: 0,
            },
      );
      return () => {};
    };
    setLocalAiRuntimeForTesting(stub);

    await render(<DownloadProgressBanner />, { locale: 'pt' });
    await expect.element(page.getByRole('status')).toBeVisible();
    await expect.element(page.getByText(/gemma-3-270m-it-ONNX/i)).toBeVisible();

    await userEvent.click(page.getByRole('button', { name: 'Cancelar' }));
    expect(cancelDownload).toHaveBeenCalledWith('llm');
  });
});
