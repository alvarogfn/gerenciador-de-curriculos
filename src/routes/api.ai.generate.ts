import type { ActionFunctionArgs } from 'react-router';
import { z } from 'zod';
import { dispatchGenerate } from '@/services/ai-gateway/registry.server';
import {
  errorJsonResponse,
  NO_STORE_HEADERS,
  resolveProviderApiKey,
} from '@/services/ai-gateway/shared.server';

const GeneratePayloadSchema = z.object({
  enableWebSearch: z.boolean().optional(),
  jsonSchema: z.record(z.string(), z.unknown()).optional(),
  maxOutputTokens: z.number().int().positive().max(65536).optional(),
  messages: z
    .array(
      z.object({
        content: z.string().min(1),
        role: z.enum(['assistant', 'system', 'user']),
      }),
    )
    .min(1),
  model: z.string().min(1),
  provider: z.enum(['anthropic', 'gemini', 'openai', 'opencode']),
  schemaName: z.string().min(1).max(100).optional(),
});

export async function action({ request }: ActionFunctionArgs): Promise<Response> {
  if (request.method.toUpperCase() !== 'POST') {
    return Response.json(
      { error: 'Method Not Allowed' },
      { headers: NO_STORE_HEADERS, status: 405 },
    );
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = GeneratePayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return Response.json(
        { code: 'invalid-payload', error: parsed.error.message },
        { headers: NO_STORE_HEADERS, status: 400 },
      );
    }

    const apiKey = resolveProviderApiKey(request, parsed.data.provider);
    const result = await dispatchGenerate(
      {
        ...parsed.data,
        signal: request.signal,
      },
      apiKey,
    );

    return Response.json(result, { headers: NO_STORE_HEADERS, status: 200 });
  } catch (err) {
    return errorJsonResponse(err);
  }
}
