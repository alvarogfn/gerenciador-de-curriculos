import { vi } from 'vitest';
import { action as generateAction } from '@/routes/api.ai.generate';
import { action as modelsAction } from '@/routes/api.ai.models';
import { afterEach, describe, expect, it } from '@/test/tools';
import { generateWithAnthropic } from './anthropic.server';
import { generateWithGemini, listGeminiModels } from './gemini.server';
import { generateWithOpenAi } from './openai.server';
import { assertAllowedUpstreamUrl, validateApiKeyFormat } from './shared.server';

describe('ai-gateway security and server adapters', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('allows only allowlisted HTTPS upstream hosts', () => {
    expect(() => assertAllowedUpstreamUrl('https://api.anthropic.com/v1/messages')).not.toThrow();
    expect(() => assertAllowedUpstreamUrl('https://api.openai.com/v1/responses')).not.toThrow();
    expect(() =>
      assertAllowedUpstreamUrl('https://generativelanguage.googleapis.com/v1beta/interactions'),
    ).not.toThrow();
    expect(() => assertAllowedUpstreamUrl('https://opencode.ai/inference/v1/models')).not.toThrow();

    expect(() => assertAllowedUpstreamUrl('https://evil.example.com/v1/messages')).toThrow(
      /não permitido/i,
    );
    expect(() => assertAllowedUpstreamUrl('http://api.openai.com/v1/responses')).toThrow(
      /não permitido/i,
    );
  });

  it('validates X-AI-Api-Key format and length without echoing secret', () => {
    expect(validateApiKeyFormat('  sk-test-12345  ')).toBe('sk-test-12345');
    expect(() => validateApiKeyFormat('   ')).toThrow(/ausente/i);
    expect(() => validateApiKeyFormat('bad key with spaces')).toThrow(/inválido/i);
    expect(() => validateApiKeyFormat('a'.repeat(513))).toThrow(/inválido/i);
  });

  it('omits sampling params on Anthropic 2026-10-21 and retries schema_enforcement_failed once', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ content: [], stop_reason: 'schema_enforcement_failed' }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            content: [{ text: '{"ok":true}', type: 'text' }],
            stop_reason: 'end_turn',
          }),
          { status: 200 },
        ),
      );

    const res = await generateWithAnthropic(
      {
        jsonSchema: { properties: { ok: { type: 'boolean' } }, type: 'object' },
        messages: [{ content: 'hi', role: 'user' }],
        model: 'claude-sonnet-test',
        provider: 'anthropic',
      },
      'sk-ant-test',
    );

    expect(res.text).toBe('{"ok":true}');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const sentBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as Record<
      string,
      unknown
    >;
    expect(sentBody.temperature).toBeUndefined();
    expect(sentBody.top_p).toBeUndefined();
    expect(sentBody.top_k).toBeUndefined();
  });

  it('filters deprecated gemini-4-argon from dynamic Gemini model list', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          models: [
            { displayName: 'Deprecated', name: 'models/gemini-4-argon' },
            { displayName: 'Active Model', name: 'models/gemini-test-model' },
          ],
        }),
        { status: 200 },
      ),
    );

    const models = await listGeminiModels('gem-test-key');
    expect(models).toEqual([
      { capabilities: undefined, displayName: 'Active Model', id: 'gemini-test-model' },
    ]);
  });

  it('sends type: "text" with mime_type: "application/json" in Gemini response_format', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          output_text: '{"ok":true}',
        }),
        { status: 200 },
      ),
    );

    const res = await generateWithGemini(
      {
        jsonSchema: { properties: { ok: { type: 'boolean' } }, type: 'object' },
        messages: [{ content: 'hi', role: 'user' }],
        model: 'gemini-3.1-flash-lite',
        provider: 'gemini',
      },
      'gem-test-key',
    );

    expect(res.text).toBe('{"ok":true}');
    const sentBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as {
      response_format?: { mime_type?: string; schema?: unknown; type?: string };
    };
    expect(sentBody.response_format?.type).toBe('text');
    expect(sentBody.response_format?.mime_type).toBe('application/json');
    expect(sentBody.response_format?.schema).toBeDefined();
  });

  it('sends store: false and background: false on OpenAI Responses API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          incomplete_details: null,
          output_text: 'hello',
          status: 'completed',
        }),
        { status: 200 },
      ),
    );

    const res = await generateWithOpenAi(
      {
        messages: [{ content: 'hi', role: 'user' }],
        model: 'gpt-test',
        provider: 'openai',
      },
      'sk-openai-test',
    );

    expect(res.text).toBe('hello');
    const sentBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as Record<
      string,
      unknown
    >;
    expect(sentBody.store).toBe(false);
    expect(sentBody.background).toBe(false);
  });

  it('rejects non-canonical provider value "claude" in api/ai routes', async () => {
    const url = new URL('http://localhost:5173/api/ai/models');
    const req = new Request(url, {
      body: JSON.stringify({ provider: 'claude' }),
      headers: { 'Content-Type': 'application/json', 'X-AI-Api-Key': 'sk-test' },
      method: 'POST',
    });

    const res = await modelsAction({
      context: {},
      params: {},
      pattern: '/api/ai/models',
      request: req,
      url,
    });
    expect(res.status).toBe(400);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('rejects invalid method on /api/ai/generate with 405', async () => {
    const url = new URL('http://localhost:5173/api/ai/generate');
    const req = new Request(url, { method: 'GET' });
    const res = await generateAction({
      context: {},
      params: {},
      pattern: '/api/ai/generate',
      request: req,
      url,
    });
    expect(res.status).toBe(405);
  });
});
