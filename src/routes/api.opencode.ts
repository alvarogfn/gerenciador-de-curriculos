import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';

const OPENCODE_ORIGIN = 'https://opencode.ai';
const ALLOWED_PREFIXES = ['inference/', 'console/api/'] as const;
const NO_INDEX_HEADER = 'noindex, nofollow, noarchive, nosnippet, noimageindex';

function isAllowedOpencodePath(splat: string): boolean {
  const normalized = splat.replace(/^\/+/, '');
  return ALLOWED_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

async function proxyToOpencode(request: Request, splat: string | undefined): Promise<Response> {
  const cleanPath = (splat ?? '').replace(/^\/+/, '');

  if (!cleanPath || !isAllowedOpencodePath(cleanPath)) {
    return Response.json(
      { error: 'Caminho OpenCode não permitido pelo proxy SSR.' },
      {
        headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': NO_INDEX_HEADER },
        status: 403,
      },
    );
  }

  const incomingUrl = new URL(request.url);
  const targetUrl = `${OPENCODE_ORIGIN}/${cleanPath}${incomingUrl.search}`;

  const authHeader =
    request.headers.get('Authorization') ||
    (process.env.OPENCODE_API_KEY ? `Bearer ${process.env.OPENCODE_API_KEY}` : '');

  const headers = new Headers();
  headers.set('Accept', request.headers.get('Accept') || 'application/json');
  if (authHeader) {
    headers.set('Authorization', authHeader);
  }
  const contentType = request.headers.get('Content-Type');
  if (contentType) {
    headers.set('Content-Type', contentType);
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const body = hasBody ? await request.arrayBuffer() : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      body,
      headers,
      method,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Falha ao conectar na API OpenCode.';
    return Response.json(
      { error: message },
      {
        headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': NO_INDEX_HEADER },
        status: 502,
      },
    );
  }

  const responseHeaders = new Headers();
  const upstreamContentType = upstream.headers.get('Content-Type');
  if (upstreamContentType) {
    responseHeaders.set('Content-Type', upstreamContentType);
  }
  const retryAfter = upstream.headers.get('Retry-After');
  if (retryAfter) {
    responseHeaders.set('Retry-After', retryAfter);
  }
  responseHeaders.set('Cache-Control', 'no-store');
  responseHeaders.set('X-Robots-Tag', NO_INDEX_HEADER);

  return new Response(upstream.body, {
    headers: responseHeaders,
    status: upstream.status,
    statusText: upstream.statusText,
  });
}

/**
 * Server-side GET proxy (React Router Framework Mode loader) for OpenCode endpoints.
 * Bypasses browser CORS completely by executing requests from Node.js.
 */
export async function loader({ params, request }: LoaderFunctionArgs) {
  return proxyToOpencode(request, params['*']);
}

/**
 * Server-side POST/PUT/DELETE proxy (React Router Framework Mode action) for OpenCode endpoints.
 * Bypasses browser CORS completely by executing requests from Node.js.
 */
export async function action({ params, request }: ActionFunctionArgs) {
  return proxyToOpencode(request, params['*']);
}
