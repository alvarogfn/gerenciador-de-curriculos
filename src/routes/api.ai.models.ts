import type { ActionFunctionArgs } from 'react-router';
import { z } from 'zod';
import { dispatchListModels } from '@/services/ai-gateway/registry.server';
import {
  errorJsonResponse,
  NO_STORE_HEADERS,
  resolveProviderApiKey,
} from '@/services/ai-gateway/shared.server';

const ModelsPayloadSchema = z.object({
  provider: z.enum(['anthropic', 'gemini', 'openai', 'opencode']),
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
    const parsed = ModelsPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return Response.json(
        { code: 'invalid-payload', error: parsed.error.message },
        { headers: NO_STORE_HEADERS, status: 400 },
      );
    }

    const apiKey = resolveProviderApiKey(request, parsed.data.provider);
    const result = await dispatchListModels(parsed.data.provider, apiKey);

    return Response.json(result, { headers: NO_STORE_HEADERS, status: 200 });
  } catch (err) {
    return errorJsonResponse(err);
  }
}
