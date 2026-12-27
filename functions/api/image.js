export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get('id') || '';
  const row = await env.DB.prepare('SELECT data FROM images WHERE id = ?').bind(id).first();
  if (!row) return new Response('Bulunamadı', { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
