import { vi } from 'vitest';
import { action as classifyAction } from '@/routes/api.ai.classify';
import { action as generateAction } from '@/routes/api.ai.generate';
import { action as modelsAction } from '@/routes/api.ai.models';
import { afterEach, describe, expect, it } from '@/test/tools';

describe('ai-gateway resource routes integration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('POST /api/ai/generate routes Gemini with response_format.type = "text" and no-store headers', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ output_text: '{"ok":true}' }), { status: 200 }),
      );

    const url = new URL('http://localhost:5173/api/ai/generate');
    const req = new Request(url, {
      body: JSON.stringify({
        jsonSchema: { properties: { ok: { type: 'boolean' } }, type: 'object' },
        messages: [{ content: 'ping', role: 'user' }],
        model: 'gemini-3.1-flash-lite',
        provider: 'gemini',
      }),
      headers: {
        'Content-Type': 'application/json',
        'X-AI-Api-Key': 'secret-gemini-key-xyz',
      },
      method: 'POST',
    });

    const res = await generateAction({
      context: {},
      params: {},
      pattern: '/api/ai/generate',
      request: req,
      url,
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('X-Robots-Tag')).toContain('noindex');

    const rawText = await res.text();
    expect(rawText).not.toContain('secret-gemini-key-xyz');
    const payload = JSON.parse(rawText) as { backend: string; provider: string; text: string };
    expect(payload.backend).toBe('api');
    expect(payload.provider).toBe('gemini');
    expect(payload.text).toBe('{"ok":true}');

    const sentBody = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body)) as {
      response_format?: { mime_type?: string; type?: string };
    };
    expect(sentBody.response_format?.type).toBe('text');
    expect(sentBody.response_format?.mime_type).toBe('application/json');
  });

  it('POST /api/ai/classify returns normalized sorted scores and topLabel', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          incomplete_details: null,
          output_text: JSON.stringify({
            scores: [
              { id: 'b', score: 0.25 },
              { id: 'a', score: 0.91 },
            ],
          }),
          status: 'completed',
        }),
        { status: 200 },
      ),
    );

    const url = new URL('http://localhost:5173/api/ai/classify');
    const req = new Request(url, {
      body: JSON.stringify({
        labels: [
          { id: 'a', label: 'Match' },
          { id: 'b', label: 'Mismatch' },
        ],
        model: 'gpt-test',
        multiLabel: true,
        provider: 'openai',
        text: 'Senior TypeScript developer',
      }),
      headers: {
        'Content-Type': 'application/json',
        'X-AI-Api-Key': 'sk-openai-integration',
      },
      method: 'POST',
    });

    const res = await classifyAction({
      context: {},
      params: {},
      pattern: '/api/ai/classify',
      request: req,
      url,
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      scores: Array<{ id: string; score: number }>;
      topLabel: { id: string; score: number };
    };
    expect(body.topLabel.id).toBe('a');
    expect(body.topLabel.score).toBeCloseTo(0.91);
    expect(body.scores.map((s) => s.id)).toEqual(['a', 'b']);
  });

  it('POST /api/ai/models rejects missing key, invalid key format, and non-canonical provider', async () => {
    const url = new URL('http://localhost:5173/api/ai/models');

    const missingKeyRes = await modelsAction({
      context: {},
      params: {},
      pattern: '/api/ai/models',
      request: new Request(url, {
        body: JSON.stringify({ provider: 'openai' }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      }),
      url,
    });
    expect(missingKeyRes.status).toBe(401);

    const badFormatRes = await modelsAction({
      context: {},
      params: {},
      pattern: '/api/ai/models',
      request: new Request(url, {
        body: JSON.stringify({ provider: 'openai' }),
        headers: { 'Content-Type': 'application/json', 'X-AI-Api-Key': 'invalid key spaces' },
        method: 'POST',
      }),
      url,
    });
    expect(badFormatRes.status).toBe(400);

    const badProviderRes = await modelsAction({
      context: {},
      params: {},
      pattern: '/api/ai/models',
      request: new Request(url, {
        body: JSON.stringify({ provider: 'claude' }),
        headers: { 'Content-Type': 'application/json', 'X-AI-Api-Key': 'sk-valid' },
        method: 'POST',
      }),
      url,
    });
    expect(badProviderRes.status).toBe(400);
  });

  it('POST /api/ai/generate parses Gemini v1beta/interactions steps (May 2026 schema)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'int_steps_1',
          status: 'completed',
          steps: [
            {
              summary: [{ text: 'Analisando aderência...', type: 'text' }],
              type: 'thought',
            },
            {
              content: [
                {
                  annotations: [{ title: 'Docs', url: 'https://example.com' }],
                  text: '{"scorePercent":88}',
                  type: 'text',
                },
              ],
              type: 'model_output',
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const url = new URL('http://localhost:5173/api/ai/generate');
    const res = await generateAction({
      context: {},
      params: {},
      pattern: '/api/ai/generate',
      request: new Request(url, {
        body: JSON.stringify({
          messages: [{ content: 'Avalie este par', role: 'user' }],
          model: 'gemini-3.5-flash',
          provider: 'gemini',
        }),
        headers: {
          'Content-Type': 'application/json',
          'X-AI-Api-Key': 'sk-gemini-steps',
        },
        method: 'POST',
      }),
      url,
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      citations?: Array<{ url: string }>;
      reasoning?: string;
      text: string;
    };
    expect(body.text).toBe('{"scorePercent":88}');
    expect(body.reasoning).toBe('Analisando aderência...');
    expect(body.citations?.[0]?.url).toBe('https://example.com');
  });
});
