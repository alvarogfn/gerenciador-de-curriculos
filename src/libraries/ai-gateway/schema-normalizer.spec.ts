import { z } from 'zod';
import { normalizePortableJsonSchema, zodToPortableJsonSchema } from 'libraries/ai-gateway';
import { describe, expect, it } from '@/test/tools';

describe('ai-gateway schema normalizer', () => {
  it('closes objects with additionalProperties: false and marks all properties required', () => {
    const schema = z.object({
      name: z.string(),
      score: z.number(),
    });
    const normalized = zodToPortableJsonSchema(schema);
    expect(normalized.additionalProperties).toBe(false);
    expect(normalized.required).toEqual(['name', 'score']);
  });

  it('converts oneOf to anyOf and strips OpenAPI nullable: true', () => {
    const normalized = normalizePortableJsonSchema({
      nullable: true,
      oneOf: [{ type: 'string' }, { type: 'number' }],
      type: 'object',
    });
    expect(normalized.oneOf).toBeUndefined();
    expect(normalized.nullable).toBeUndefined();
    expect(normalized.anyOf).toEqual([{ type: 'string' }, { type: 'number' }]);
    expect(normalized.type).toEqual(['object', 'null']);
  });

  it('rejects unsupported JSON Schema keywords like patternProperties and not', () => {
    expect(() =>
      normalizePortableJsonSchema({
        patternProperties: { '^x-': { type: 'string' } },
        type: 'object',
      }),
    ).toThrow(/patternProperties/);

    expect(() =>
      normalizePortableJsonSchema({
        not: { type: 'null' },
      }),
    ).toThrow(/not/);
  });
});
