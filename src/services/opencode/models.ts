import { z } from 'zod';
import { opencodeFetch } from './transport';

const ModelItemSchema = z.object({
  id: z.string(),
  owned_by: z.string().optional(),
  object: z.string().optional(),
});

const ModelsResponseSchema = z.object({
  data: z.array(ModelItemSchema).default([]),
});

export interface OpencodeModelInfo {
  id: string;
  ownedBy?: string;
}

export async function listOpencodeModels(): Promise<OpencodeModelInfo[]> {
  const res = await opencodeFetch('/inference/v1/models', { method: 'GET' });
  const json = await res.json();
  const parsed = ModelsResponseSchema.parse(json);
  return parsed.data.map((m) => ({ id: m.id, ownedBy: m.owned_by }));
}

export async function testOpencodeConnection(): Promise<{ ok: boolean; modelCount: number }> {
  const models = await listOpencodeModels();
  return { ok: true, modelCount: models.length };
}
