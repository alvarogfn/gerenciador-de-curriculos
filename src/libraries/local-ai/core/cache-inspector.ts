import { LOCAL_CLASSIFIER_CATALOG, LOCAL_LLM_CATALOG } from './model-catalog';

const TRANSFORMERS_CACHE_NAME = 'transformers-cache';
const CACHED_INDEX_KEY = 'curriculo-typst:cached-local-models:v1';

function readIndexedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CACHED_INDEX_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

function writeIndexedIds(ids: Iterable<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CACHED_INDEX_KEY, JSON.stringify([...ids]));
  } catch {
    // ignore quota errors
  }
}

export function markModelCachedInIndex(modelId: string): void {
  const next = new Set(readIndexedIds());
  next.add(modelId);
  writeIndexedIds(next);
}

export function unmarkModelCachedInIndex(modelId: string): void {
  const next = new Set(readIndexedIds());
  next.delete(modelId);
  writeIndexedIds(next);
}

/**
 * Scans `caches.open('transformers-cache')` for catalog model IDs so downloaded
 * models persist visibly across full page reloads without spawning workers.
 */
export async function scanCachedLocalModels(): Promise<Set<string>> {
  const found = new Set<string>(readIndexedIds());

  if (typeof caches === 'undefined') {
    return found;
  }

  try {
    const cache = await caches.open(TRANSFORMERS_CACHE_NAME);
    const keys = await cache.keys();
    const allCatalogIds = [...LOCAL_LLM_CATALOG, ...LOCAL_CLASSIFIER_CATALOG].map((m) => m.id);
    const urlList = keys.map((req) => req.url);

    for (const modelId of allCatalogIds) {
      const hasOnnxWeight = urlList.some(
        (url) => url.includes(modelId) && (url.endsWith('.onnx') || url.includes('.onnx_data')),
      );
      if (hasOnnxWeight) {
        found.add(modelId);
      } else {
        found.delete(modelId);
      }
    }

    writeIndexedIds(found);
  } catch {
    // Fallback to persisted index if Cache Storage is restricted
  }

  return found;
}

/**
 * Deletes only the cache entries belonging to a specific modelId inside
 * `transformers-cache`, preserving other downloaded models.
 */
export async function deleteModelFromCache(modelId: string): Promise<void> {
  unmarkModelCachedInIndex(modelId);
  if (typeof caches === 'undefined') return;

  try {
    const cache = await caches.open(TRANSFORMERS_CACHE_NAME);
    const keys = await cache.keys();
    const matches = keys.filter((req) => req.url.includes(modelId));
    await Promise.all(matches.map((req) => cache.delete(req)));
  } catch {
    // Ignore Cache Storage deletion failures
  }
}
