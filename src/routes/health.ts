const NO_INDEX_HEADER = 'noindex, nofollow, noarchive, nosnippet, noimageindex';

export function loader() {
  return Response.json(
    { ok: true, service: 'gerenciador-de-curriculos' },
    {
      status: 200,
      headers: {
        'X-Robots-Tag': NO_INDEX_HEADER,
        'Cache-Control': 'no-store',
      },
    },
  );
}
