import { describe, expect, it } from '@/test/tools';
import { extractTypstCodeBlock, extractPreamble } from '@/services/opencode/template-transfer';
import { extractJsonFromText, resolveOpencodeBaseUrl } from '@/services/opencode/transport';

describe('OpenCode transport & parsing helpers', () => {
  it('resolves base URL for all anti-CORS transport modes', () => {
    expect(resolveOpencodeBaseUrl('server-proxy', '', 'https://opencode.ai')).toBe('/api/opencode');
    expect(resolveOpencodeBaseUrl('vite-proxy', '', 'https://opencode.ai')).toBe('/__opencode');
    expect(
      resolveOpencodeBaseUrl(
        'custom-proxy',
        'https://my-proxy.example.com///',
        'https://opencode.ai',
      ),
    ).toBe('https://my-proxy.example.com');
    expect(resolveOpencodeBaseUrl('direct', '', 'https://opencode.ai/')).toBe(
      'https://opencode.ai',
    );
  });

  it('extracts JSON wrapped in markdown fences', () => {
    const parsed = extractJsonFromText('Aqui está:\n```json\n{"scorePercent": 88}\n```');
    expect(parsed).toEqual({ scorePercent: 88 });
  });

  it('extracts Typst code blocks and preambles cleanly', () => {
    const raw = '```typst\n#set document(title: "CV")\n= Nome\n```';
    const extracted = extractTypstCodeBlock(raw);
    expect(extracted).toBe('#set document(title: "CV")\n= Nome');
    expect(extractPreamble(extracted)).toBe('#set document(title: "CV")');
  });
});
