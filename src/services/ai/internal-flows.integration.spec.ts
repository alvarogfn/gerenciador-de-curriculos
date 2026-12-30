import { vi } from 'vitest';
import { db } from '@/db/database';
import {
  abortAllCloudLlmRequests,
  registerCloudLlmController,
} from '@/services/ai/cloud-abort-registry';
import { buildMatchExecutionSignature } from '@/services/ai/hybrid-router';
import { computeContentHash } from '@/services/storage/resume-repository';
import { useSettingsStore } from '@/stores/settings-store';
import { afterEach, beforeEach, describe, expect, it } from '@/test/tools';

describe('internal flows integration (store, abort registry, dexie hash)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    useSettingsStore.getState().setEnableLocalLlm(false);
    useSettingsStore.getState().setEnableLocalClassifier(false);
    useSettingsStore.getState().setAllProvidersKeyStorage('session');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('migrates all four provider keys between sessionStorage and localStorage atomically', () => {
    const store = useSettingsStore.getState();
    store.setProviderApiKey('opencode', 'oc-1');
    store.setProviderApiKey('gemini', 'gem-1');
    store.setProviderApiKey('anthropic', 'ant-1');
    store.setProviderApiKey('openai', 'oai-1');

    expect(window.sessionStorage.getItem('curriculo-typst:ai-key:gemini')).toBe('gem-1');
    expect(window.localStorage.getItem('curriculo-typst:ai-key:gemini')).toBeNull();

    store.setAllProvidersKeyStorage('local');
    expect(window.sessionStorage.getItem('curriculo-typst:ai-key:gemini')).toBeNull();
    expect(window.localStorage.getItem('curriculo-typst:ai-key:gemini')).toBe('gem-1');
    expect(window.localStorage.getItem('curriculo-typst:ai-key:anthropic')).toBe('ant-1');
    expect(window.localStorage.getItem('curriculo-typst:ai-key:openai')).toBe('oai-1');
    expect(window.localStorage.getItem('curriculo-typst:ai-key:opencode')).toBe('oc-1');

    store.setAllProvidersKeyStorage('session');
    expect(window.localStorage.getItem('curriculo-typst:ai-key:openai')).toBeNull();
    expect(window.sessionStorage.getItem('curriculo-typst:ai-key:openai')).toBe('oai-1');
  });

  it('aborts registered cloud LLM AbortControllers immediately when local LLM is enabled', () => {
    const controller = new AbortController();
    const unregister = registerCloudLlmController(controller);

    expect(controller.signal.aborted).toBe(false);
    useSettingsStore.getState().setEnableLocalLlm(true);
    expect(controller.signal.aborted).toBe(true);

    unregister();
    expect(abortAllCloudLlmRequests()).toBe(0);
  });

  it('invalidates matches SHA-256 hash when switching execution::provider::modelId without touching reviewRuns or snapshots', async () => {
    const store = useSettingsStore.getState();
    store.setApiClassifierProvider('gemini');
    store.setApiClassifierModel('gemini-3.1-flash-lite');
    const apiSig = buildMatchExecutionSignature();
    const apiHash = await computeContentHash(`job-1::desc::resume::${apiSig}`);

    store.setEnableLocalClassifier(true);
    store.setLocalClassifierModel('Xenova/paraphrase-multilingual-MiniLM-L12-v2');
    const localSig = buildMatchExecutionSignature();
    const localHash = await computeContentHash(`job-1::desc::resume::${localSig}`);

    expect(apiSig).toBe('api::gemini::gemini-3.1-flash-lite');
    expect(localSig).toBe('webgpu::local-webgpu::Xenova/paraphrase-multilingual-MiniLM-L12-v2');
    expect(apiHash).not.toBe(localHash);

    await db.snapshots.put({
      createdAt: 10,
      id: 'snap-int-1',
      label: 'Before edit',
      resumeId: 'res-1',
      source: 'manual',
      typstCode: '= CV',
    });
    await db.reviewRuns.put({
      breakdown: { domainMatch: 80, experienceMatch: 80, seniorityMatch: 80, skillsMatch: 80 },
      evaluatedAt: 10,
      id: 'run-int-1',
      jobId: 'job-1',
      matchedKeywords: ['TS'],
      missingKeywords: [],
      modelUsed: apiSig,
      resumeContentHash: apiHash,
      resumeId: 'res-1',
      scorePercent: 80,
      strengths: [],
      suggestions: [],
      usedMasterProfile: false,
      verdictSummary: 'Good fit',
    });
    await db.matches.put({
      breakdown: { domainMatch: 80, experienceMatch: 80, seniorityMatch: 80, skillsMatch: 80 },
      evaluatedAt: 10,
      id: 'job-1::res-1',
      jobId: 'job-1',
      matchedKeywords: ['TS'],
      missingKeywords: [],
      modelUsed: apiSig,
      resumeContentHash: apiHash,
      resumeId: 'res-1',
      scorePercent: 80,
      suggestions: [],
    });

    const cachedMatch = await db.matches.get('job-1::res-1');
    expect(cachedMatch?.resumeContentHash).not.toBe(localHash);
    expect(await db.reviewRuns.get('run-int-1')).toBeDefined();
    expect(await db.snapshots.get('snap-int-1')).toBeDefined();
  });
});
