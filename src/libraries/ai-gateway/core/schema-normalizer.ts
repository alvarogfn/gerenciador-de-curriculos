import { z } from 'zod';

const UNSUPPORTED_SCHEMA_KEYS = new Set(['not', 'patternProperties']);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function makeTypeNullable(node: Record<string, unknown>): Record<string, unknown> {
  const currentType = node.type;
  if (typeof currentType === 'string') {
    return currentType === 'null' ? node : { ...node, type: [currentType, 'null'] };
  }
  if (Array.isArray(currentType)) {
    return currentType.includes('null') ? node : { ...node, type: [...currentType, 'null'] };
  }
  if (Array.isArray(node.anyOf)) {
    const hasNull = node.anyOf.some((branch) => isPlainRecord(branch) && branch.type === 'null');
    return hasNull ? node : { ...node, anyOf: [...node.anyOf, { type: 'null' }] };
  }
  return node;
}

function normalizeSchemaNode(raw: unknown): unknown {
  if (Array.isArray(raw)) {
    return raw.map((item) => normalizeSchemaNode(item));
  }
  if (!isPlainRecord(raw)) {
    return raw;
  }

  for (const key of Object.keys(raw)) {
    if (UNSUPPORTED_SCHEMA_KEYS.has(key)) {
      throw new Error(`Unsupported JSON Schema keyword for structured output: "${key}".`);
    }
  }

  const out: Record<string, unknown> = {};
  const hadOpenApiNullable = raw.nullable === true;

  for (const [key, value] of Object.entries(raw)) {
    if (key === 'nullable' || key === '$schema') {
      continue;
    }
    if (key === 'oneOf') {
      out.anyOf = normalizeSchemaNode(value);
      continue;
    }
    out[key] = normalizeSchemaNode(value);
  }

  if (out.type === 'object' || isPlainRecord(out.properties)) {
    const properties = isPlainRecord(out.properties) ? out.properties : {};
    const requiredKeys = Object.keys(properties);
    out.additionalProperties = false;
    out.properties = properties;
    out.required = requiredKeys;
  }

  return hadOpenApiNullable ? makeTypeNullable(out) : out;
}

/**
 * Normalizes a plain JSON Schema object into the strict portable subset
 * accepted by OpenAI Responses, Anthropic Messages, Gemini Interactions,
 * and Transformers.js structured output.
 */
export function normalizePortableJsonSchema(
  schema: Record<string, unknown>,
): Record<string, unknown> {
  const normalized = normalizeSchemaNode(schema);
  if (!isPlainRecord(normalized)) {
    throw new Error('Normalized JSON Schema must be an object.');
  }
  return normalized;
}

/**
 * Converts a Zod v4 schema into a portable strict JSON Schema using native `z.toJSONSchema`.
 * Isolated in `libraries/ai-gateway` so schema conversion stays decoupled from the rest of the app.
 */
export function zodToPortableJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const raw = z.toJSONSchema(schema, { target: 'draft-2020-12' });
  if (!isPlainRecord(raw)) {
    throw new Error('Expected z.toJSONSchema to return an object.');
  }
  return normalizePortableJsonSchema(raw);
}

/**
 * Parses and validates raw model JSON text against a Zod schema.
 */
export function parseStructuredJson<T>(rawText: string, schema: z.ZodType<T>): T {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  const parsed: unknown = JSON.parse(candidate);
  return schema.parse(parsed);
}
