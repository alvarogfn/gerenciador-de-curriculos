const NO_INDEX_HEADER = 'noindex, nofollow, noarchive, nosnippet, noimageindex';

export function loader() {
  return Response.json(
    { ok: true, service: 'gerenciador-de-curriculos' },
    {
      headers: {
        'Cache-Control': 'no-store',
        'X-Robots-Tag': NO_INDEX_HEADER,
      },
      status: 200,
    },
  );
}
