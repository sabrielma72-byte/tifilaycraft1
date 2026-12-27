import { json, fail, readBody, text, currentUser, limited } from '../_lib.js';

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  // Gizli alan: gerçek ziyaretçi görmez, botlar doldurur
  if (text(body.website)) return json({ ok: true }, 201);

  const user = await currentUser(env, request);
  const name = user?.username ?? (text(body.name).slice(0, 32) || 'İsimsiz');
  const message = text(body.message);
  if (message.length < 5 || message.length > 1000) return fail('Mesaj 5-1000 karakter olmalı.');
  if (await limited(env, request, 'feedback', 3, 600)) return fail('Çok fazla mesaj. Biraz sonra tekrar dene.', 429);

  await env.DB.prepare('INSERT INTO feedback (name, message) VALUES (?, ?)').bind(name, message).run();
  return json({ ok: true }, 201);
}

// Sadece yöneticiler okuyabilir ve silebilir
export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  if (!user?.is_admin) return fail('Bu sayfa sadece yöneticiler için.', 403);
  const { results } = await env.DB.prepare('SELECT * FROM feedback ORDER BY id DESC LIMIT 200').all();
  return json({ feedback: results });
}

export async function onRequestDelete({ request, env }) {
  const user = await currentUser(env, request);
  if (!user?.is_admin) return fail('Yetkin yok.', 403);
  const id = Number(new URL(request.url).searchParams.get('id'));
  await env.DB.prepare('DELETE FROM feedback WHERE id = ?').bind(id).run();
  return json({ ok: true });
}
