import { describe, expect, it } from '@/test/tools';
import { action as opencodeAction, loader as opencodeLoader } from '@/routes/api.opencode';
import { loader as healthLoader } from '@/routes/health';

describe('SSR resource routes', () => {
  it('health endpoint returns ok with X-Robots-Tag noindex', async () => {
    const res = healthLoader();
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toContain('noindex');
    const body = (await res.json()) as { ok: boolean };
    expect(body.ok).toBe(true);
  });

  it('blocks disallowed OpenCode proxy paths on loader and action', async () => {
    const urlGet = new URL('http://localhost:5173/api/opencode/admin/secret');
    const reqGet = new Request(urlGet);
    const resGet = await opencodeLoader({
      request: reqGet,
      url: urlGet,
      pattern: '/api/opencode/*',
      params: { '*': 'admin/secret' },
      context: {},
    });
    expect(resGet.status).toBe(403);
    expect(resGet.headers.get('X-Robots-Tag')).toContain('noindex');

    const urlPost = new URL('http://localhost:5173/api/opencode/other/path');
    const reqPost = new Request(urlPost, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const resPost = await opencodeAction({
      request: reqPost,
      url: urlPost,
      pattern: '/api/opencode/*',
      params: { '*': 'other/path' },
      context: {},
    });
    expect(resPost.status).toBe(403);
    expect(resPost.headers.get('X-Robots-Tag')).toContain('noindex');
  });
});
