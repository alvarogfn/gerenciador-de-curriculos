import { describe, expect, it, page, render } from '@/test/tools';
import { WebgpuDiagnosticsCard } from './webgpu-diagnostics-card';

describe('WebgpuDiagnosticsCard', () => {
  it('shows unavailable alert without WASM fallback when WebGPU is unsupported', async () => {
    await render(
      <WebgpuDiagnosticsCard
        probe={{
          hardwareTier: 'unavailable',
          reason: 'No GPU',
          shaderF16: false,
          supported: false,
        }}
      />,
      { locale: 'pt' },
    );

    await expect.element(page.getByRole('alert')).toBeVisible();
    await expect.element(page.getByText(/Não há fallback WASM/i)).toBeVisible();
  });

  it('shows available badge and tier when WebGPU is supported', async () => {
    await render(
      <WebgpuDiagnosticsCard
        probe={{
          hardwareTier: 'balanced',
          maxBufferSizeBytes: 2 * 1024 * 1024 * 1024,
          shaderF16: true,
          supported: true,
        }}
      />,
      { locale: 'pt' },
    );

    await expect.element(page.getByText('WebGPU disponível')).toBeVisible();
    await expect.element(page.getByText('Equilibrado')).toBeVisible();
  });
});
