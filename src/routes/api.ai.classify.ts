import type { ActionFunctionArgs } from 'react-router';
import { z } from 'zod';
import { dispatchClassify } from '@/services/ai-gateway/registry.server';
import {
  errorJsonResponse,
  NO_STORE_HEADERS,
  resolveProviderApiKey,
} from '@/services/ai-gateway/shared.server';

const ClassifyPayloadSchema = z.object({
  labels: z
    .array(
      z.object({
        description: z.string().optional(),
        id: z.string().min(1),
        label: z.string().min(1),
      }),
    )
    .min(1),
  model: z.string().min(1),
  multiLabel: z.boolean().optional(),
  provider: z.enum(['anthropic', 'gemini', 'openai', 'opencode']),
  text: z.string().min(1),
  topK: z.number().int().positive().max(100).optional(),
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
    const parsed = ClassifyPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return Response.json(
        { code: 'invalid-payload', error: parsed.error.message },
        { headers: NO_STORE_HEADERS, status: 400 },
      );
    }

    const apiKey = resolveProviderApiKey(request, parsed.data.provider);
    const result = await dispatchClassify(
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
