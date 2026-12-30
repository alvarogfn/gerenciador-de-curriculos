import { z } from 'zod';
import { opencodeFetch } from './transport';

const ModelItemSchema = z.object({
  id: z.string(),
  object: z.string().optional(),
  owned_by: z.string().optional(),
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

export async function testOpencodeConnection(): Promise<{ modelCount: number; ok: boolean }> {
  const models = await listOpencodeModels();
  return { modelCount: models.length, ok: true };
}
