import type { WebGpuDeviceProbe } from './types';

interface NavigatorGpuLike {
  requestAdapter: (options?: { powerPreference?: string }) => Promise<GpuAdapterLike | null>;
}

interface GpuAdapterLike {
  features?: { has: (feature: string) => boolean };
  info?: { vendor?: string };
  limits?: {
    maxBufferSize?: number;
    maxStorageBufferBindingSize?: number;
  };
}

interface NavigatorWithCapabilities {
  deviceMemory?: number;
  gpu?: NavigatorGpuLike;
  storage?: {
    estimate?: () => Promise<{ quota?: number; usage?: number }>;
  };
}

const ONE_GIB = 1024 * 1024 * 1024;
const TWO_GIB = 2 * ONE_GIB;

function makeUnavailableProbe(reason: string): WebGpuDeviceProbe {
  return {
    hardwareTier: 'unavailable',
    reason,
    shaderF16: false,
    supported: false,
  };
}

/**
 * Probes browser WebGPU capabilities strictly with zero WASM fallback.
 * Safe to invoke only on the client; returns `unavailable` in SSR or unsupported browsers.
 */
export async function probeWebGpuDevice(
  navOverride?: NavigatorWithCapabilities,
): Promise<WebGpuDeviceProbe> {
  const nav =
    navOverride ??
    (typeof navigator !== 'undefined' ? (navigator as unknown as NavigatorWithCapabilities) : null);

  if (!nav || !nav.gpu) {
    return makeUnavailableProbe('WebGPU não está disponível neste navegador ou contexto.');
  }

  let adapter: GpuAdapterLike | null;
  try {
    adapter = await nav.gpu.requestAdapter({ powerPreference: 'high-performance' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Falha ao solicitar adaptador WebGPU.';
    return makeUnavailableProbe(message);
  }

  if (!adapter) {
    return makeUnavailableProbe('Nenhum adaptador WebGPU compatível foi encontrado.');
  }

  const shaderF16 = Boolean(adapter.features?.has('shader-f16'));
  const maxBufferSizeBytes = adapter.limits?.maxBufferSize;
  const maxStorageBufferBindingSizeBytes = adapter.limits?.maxStorageBufferBindingSize;
  const deviceMemoryGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : undefined;
  const vendor = adapter.info?.vendor;

  let storageQuotaBytes: number | undefined;
  let storageUsageBytes: number | undefined;
  try {
    const estimate = await nav.storage?.estimate?.();
    storageQuotaBytes = estimate?.quota;
    storageUsageBytes = estimate?.usage;
  } catch {
    // Ignore storage estimate failures
  }

  const bufferSize = maxBufferSizeBytes ?? 0;
  const memGb = deviceMemoryGb ?? 0;

  let hardwareTier: WebGpuDeviceProbe['hardwareTier'] = 'light';
  if (shaderF16 && bufferSize >= TWO_GIB && (memGb === 0 || memGb >= 8)) {
    hardwareTier = 'heavy';
  } else if (shaderF16 && bufferSize >= ONE_GIB && (memGb === 0 || memGb >= 8)) {
    hardwareTier = 'balanced';
  }

  return {
    deviceMemoryGb,
    hardwareTier,
    maxBufferSizeBytes,
    maxStorageBufferBindingSizeBytes,
    shaderF16,
    storageQuotaBytes,
    storageUsageBytes,
    supported: true,
    vendor,
  };
}
