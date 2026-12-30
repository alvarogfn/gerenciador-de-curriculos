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
              cachedModelIds: [],
              error: null,
              loadedBytes: 42,
              loadedModelId: null,
              modelId: 'onnx-community/gemma-3-270m-it-ONNX',
              progressPercent: 42,
              status: 'downloading',
              totalBytes: 100,
            }
          : {
              cachedModelIds: [],
              error: null,
              loadedBytes: 0,
              loadedModelId: null,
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

  it('displays initializing message when download completes and WebGPU compiles', async () => {
    const stub = createLocalAiStub();
    stub.subscribeDownload = (kind, listener) => {
      listener(
        kind === 'classifier'
          ? {
              cachedModelIds: [],
              error: null,
              loadedBytes: 100,
              loadedModelId: null,
              modelId: 'Xenova/paraphrase-multilingual-MiniLM-L12-v2',
              progressPercent: 100,
              status: 'initializing',
              totalBytes: 100,
            }
          : {
              cachedModelIds: [],
              error: null,
              loadedBytes: 0,
              loadedModelId: null,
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
    await expect.element(page.getByText(/Inicializando modelo local/i)).toBeVisible();
  });
});
