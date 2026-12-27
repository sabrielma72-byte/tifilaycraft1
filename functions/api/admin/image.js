import { json, fail } from '../../_lib.js';

export async function onRequestPost({ request, env }) {
  const data = await request.arrayBuffer();
  const head = new Uint8Array(data.slice(0, 3));
  if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) return fail('Sadece JPEG görsel yüklenebilir.');
  if (data.byteLength > 900_000) return fail('Görsel çok büyük.');
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO images (id, data) VALUES (?, ?)').bind(id, data).run();
  return json({ url: '/api/image?id=' + id }, 201);
}
