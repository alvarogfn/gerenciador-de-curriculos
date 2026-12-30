import { vi } from 'vitest';
import { setLocalAiRuntimeForTesting } from 'libraries/local-ai';
import { useSettingsStore } from '@/stores/settings-store';
import { afterEach, beforeEach, describe, expect, it } from '@/test/tools';
import { createLocalAiStub } from '@/test/stubs/local-ai-stub';
import { buildMatchExecutionSignature, routeClassify, routeGenerate } from './hybrid-router';

function countFetchCalls(
  fetchSpy: { mock: { calls: ReadonlyArray<ReadonlyArray<unknown>> } },
  urlPart: string,
): number {
  return fetchSpy.mock.calls.filter((call) => String(call[0]).includes(urlPart)).length;
}

describe('hybrid-router 2x2 matrix and abort cancellation', () => {
  beforeEach(() => {
    const store = useSettingsStore.getState();
    store.setEnableLocalLlm(false);
    store.setEnableLocalClassifier(false);
    store.setApiLlmProvider('opencode');
    store.setApiLlmModel('test-llm-model');
    store.setApiClassifierProvider('opencode');
    store.setApiClassifierModel('test-cls-model');
    setLocalAiRuntimeForTesting(createLocalAiStub({ generateText: 'local-ok' }));
  });

  afterEach(() => {
    setLocalAiRuntimeForTesting(null);
    vi.restoreAllMocks();
  });

  it('matrix (OFF, OFF): calls /api/ai/generate and /api/ai/classify', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            backend: 'api',
            latencyMs: 1,
            modelId: 'test-llm-model',
            provider: 'opencode',
            text: 'cloud-gen',
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            backend: 'api',
            latencyMs: 1,
            modelId: 'test-cls-model',
            provider: 'opencode',
            scores: [{ id: 'a', label: 'A', score: 0.9 }],
            topLabel: { id: 'a', label: 'A', score: 0.9 },
          }),
          { status: 200 },
        ),
      );

    const gen = await routeGenerate({ messages: [{ content: 'hi', role: 'user' }] });
    const cls = await routeClassify({ labels: [{ id: 'a', label: 'A' }], text: 'hello' });

    expect(gen.backend).toBe('api');
    expect(cls.backend).toBe('api');
    expect(countFetchCalls(fetchSpy, '/api/ai/generate')).toBe(1);
    expect(countFetchCalls(fetchSpy, '/api/ai/classify')).toBe(1);
  });

  it('matrix (ON, OFF): 0 calls to /api/ai/generate even when local LLM fails; classifier uses API', async () => {
    useSettingsStore.getState().setEnableLocalLlm(true);
    setLocalAiRuntimeForTesting(createLocalAiStub({ generateError: new Error('VRAM exhausted') }));

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          backend: 'api',
          latencyMs: 1,
          modelId: 'test-cls-model',
          provider: 'opencode',
          scores: [{ id: 'a', label: 'A', score: 0.8 }],
          topLabel: { id: 'a', label: 'A', score: 0.8 },
        }),
        { status: 200 },
      ),
    );

    await expect(routeGenerate({ messages: [{ content: 'hi', role: 'user' }] })).rejects.toThrow(
      /VRAM exhausted/,
    );
    expect(countFetchCalls(fetchSpy, '/api/ai/generate')).toBe(0);

    const cls = await routeClassify({ labels: [{ id: 'a', label: 'A' }], text: 'hello' });
    expect(cls.backend).toBe('api');
    expect(countFetchCalls(fetchSpy, '/api/ai/classify')).toBe(1);
  });

  it('matrix (OFF, ON): 0 calls to /api/ai/classify even when local classifier fails; LLM uses API', async () => {
    useSettingsStore.getState().setEnableLocalClassifier(true);
    setLocalAiRuntimeForTesting(
      createLocalAiStub({ classifyError: new Error('WebGPU device lost') }),
    );

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          backend: 'api',
          latencyMs: 1,
          modelId: 'test-llm-model',
          provider: 'opencode',
          text: 'cloud-gen',
        }),
        { status: 200 },
      ),
    );

    await expect(
      routeClassify({ labels: [{ id: 'a', label: 'A' }], text: 'hello' }),
    ).rejects.toThrow(/device lost/);
    expect(countFetchCalls(fetchSpy, '/api/ai/classify')).toBe(0);

    const gen = await routeGenerate({ messages: [{ content: 'hi', role: 'user' }] });
    expect(gen.backend).toBe('api');
    expect(countFetchCalls(fetchSpy, '/api/ai/generate')).toBe(1);
  });

  it('matrix (ON, ON): 0 calls to /api/ai/generate and 0 calls to /api/ai/classify', async () => {
    useSettingsStore.getState().setEnableLocalLlm(true);
    useSettingsStore.getState().setEnableLocalClassifier(true);
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const gen = await routeGenerate({ messages: [{ content: 'hi', role: 'user' }] });
    const cls = await routeClassify({ labels: [{ id: 'a', label: 'A' }], text: 'hello' });

    expect(gen.backend).toBe('webgpu');
    expect(cls.backend).toBe('webgpu');
    expect(countFetchCalls(fetchSpy, '/api/ai/generate')).toBe(0);
    expect(countFetchCalls(fetchSpy, '/api/ai/classify')).toBe(0);
  });

  it('blocks web search when enableLocalLlm is true', async () => {
    useSettingsStore.getState().setEnableLocalLlm(true);
    await expect(
      routeGenerate({
        enableWebSearch: true,
        messages: [{ content: 'search', role: 'user' }],
      }),
    ).rejects.toThrow(/job-research/i);
  });

  it('aborts in-flight cloud LLM request immediately when enableLocalLlm is toggled to true', async () => {
    let observedSignal: AbortSignal | undefined;
    vi.spyOn(globalThis, 'fetch').mockImplementation((_input, init) => {
      observedSignal = init?.signal ?? undefined;
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });

    const pending = routeGenerate({ messages: [{ content: 'slow', role: 'user' }] });
    useSettingsStore.getState().setEnableLocalLlm(true);

    await expect(pending).rejects.toThrow();
    expect(observedSignal?.aborted).toBe(true);
  });

  it('includes execution::provider::modelId in match cache signature', () => {
    expect(buildMatchExecutionSignature()).toBe('api::opencode::test-cls-model');
    useSettingsStore.getState().setEnableLocalClassifier(true);
    expect(buildMatchExecutionSignature()).toContain('webgpu::local-webgpu::');
  });
});
