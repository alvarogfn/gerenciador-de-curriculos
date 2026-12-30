import {
  getLocalModelById,
  LOCAL_CLASSIFIER_CATALOG,
  LOCAL_LLM_CATALOG,
  MAX_LOCAL_MODEL_SIZE_MB,
  probeWebGpuDevice,
  requiresMutualEviction,
  resolveSafeDtype,
} from 'libraries/local-ai';
import { describe, expect, it } from '@/test/tools';

describe('local-ai WebGPU probe and catalog', () => {
  it('reports unavailable without WASM fallback when navigator.gpu is missing', async () => {
    const probe = await probeWebGpuDevice({});
    expect(probe.supported).toBe(false);
    expect(probe.hardwareTier).toBe('unavailable');
    expect(probe.shaderF16).toBe(false);
  });

  it('reports unavailable when requestAdapter returns null', async () => {
    const probe = await probeWebGpuDevice({
      gpu: {
        requestAdapter: async () => null,
      },
    });
    expect(probe.supported).toBe(false);
    expect(probe.hardwareTier).toBe('unavailable');
  });

  it('enforces <= 4 GB ceiling across all curated LLM and classifier models', () => {
    for (const model of [...LOCAL_LLM_CATALOG, ...LOCAL_CLASSIFIER_CATALOG]) {
      expect(model.sizeMb).toBeLessThanOrEqual(MAX_LOCAL_MODEL_SIZE_MB);
    }
  });

  it('blocks forbidden dtypes for embeddinggemma-300m, Phi-4-mini, and Qwen3-Reranker-4B', () => {
    const gemma300 = getLocalModelById('classifier', 'onnx-community/embeddinggemma-300m-ONNX');
    expect(gemma300).not.toBeNull();
    expect(resolveSafeDtype(gemma300!, 'fp16')).toBe('q8');
    expect(resolveSafeDtype(gemma300!, 'q4f16')).toBe('q8');

    const phi4 = getLocalModelById('llm', 'onnx-community/Phi-4-mini-instruct-ONNX-GQA');
    expect(phi4).not.toBeNull();
    expect(resolveSafeDtype(phi4!, 'q4')).toBe('q4f16');

    const reranker4b = getLocalModelById('classifier', '0xmiracle/Qwen3-Reranker-4B-ONNX');
    expect(reranker4b).not.toBeNull();
    expect(resolveSafeDtype(reranker4b!, 'q8')).toBe('q4');
  });

  it('activates mutual eviction when combined VRAM exceeds 3200 MB', () => {
    expect(
      requiresMutualEviction(
        'onnx-community/Phi-4-mini-instruct-ONNX-GQA',
        '0xmiracle/Qwen3-Reranker-4B-ONNX',
      ),
    ).toBe(true);
    expect(
      requiresMutualEviction(
        'onnx-community/gemma-3-270m-it-ONNX',
        'Xenova/paraphrase-multilingual-MiniLM-L12-v2',
      ),
    ).toBe(false);
  });
});
