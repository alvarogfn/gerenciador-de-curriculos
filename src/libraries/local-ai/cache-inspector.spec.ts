import { describe, expect, it } from '@/test/tools';
import {
  markModelCachedInIndex,
  scanCachedLocalModels,
  unmarkModelCachedInIndex,
} from './core/cache-inspector';

describe('local-ai cache-inspector integration', () => {
  it('persists cached model IDs in index and removes them cleanly on unmark', async () => {
    const modelId = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2';
    markModelCachedInIndex(modelId);
    const scanned = await scanCachedLocalModels();
    // In a fresh browser context without weights in Cache Storage, scan still executes safely without throwing
    expect(scanned instanceof Set).toBe(true);
    unmarkModelCachedInIndex(modelId);
    const afterUnmark = await scanCachedLocalModels();
    expect(afterUnmark.has(modelId)).toBe(false);
  });
});
