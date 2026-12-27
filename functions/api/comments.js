import { json, fail, readBody, text, currentUser, limited } from '../_lib.js';
import { options } from '../_content.js';

const validNewsId = (id) => /^[a-z0-9-]{1,40}$/.test(id);

export async function onRequestGet({ request, env }) {
  const newsId = new URL(request.url).searchParams.get('news') || '';
  if (!validNewsId(newsId)) return fail('Geçersiz haber.');
  const { results } = await env.DB.prepare(
    `SELECT c.id, c.body, c.created_at, u.username FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.news_id = ? ORDER BY c.id DESC LIMIT 100`,
  ).bind(newsId).all();
  return json({ comments: results });
}

export async function onRequestPost({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return fail('Yorum yazmak için giriş yapmalısın.', 401);

  if (!user.is_admin && (await options(env)).comments === false) return fail('Yorumlar şu an kapalı.', 403);

  const body = await readBody(request);
  const newsId = text(body.news);
  const message = text(body.body);
  if (!validNewsId(newsId)) return fail('Geçersiz haber.');
  if (!message || message.length > 500) return fail('Yorum 1-500 karakter olmalı.');
  if (await limited(env, request, 'comment', 5, 60)) return fail('Biraz yavaş: dakikada en fazla 5 yorum.', 429);

  await env.DB.prepare('INSERT INTO comments (news_id, user_id, body) VALUES (?, ?, ?)')
    .bind(newsId, user.id, message).run();
  return json({ ok: true }, 201);
}

// Yorumu yazan kişi veya yönetici silebilir
export async function onRequestDelete({ request, env }) {
  const user = await currentUser(env, request);
  if (!user) return fail('Giriş yapmalısın.', 401);
  const id = Number(new URL(request.url).searchParams.get('id'));
  const result = await env.DB.prepare('DELETE FROM comments WHERE id = ? AND (user_id = ? OR ? = 1)')
    .bind(id, user.id, user.is_admin).run();
  return result.meta.changes ? json({ ok: true }) : fail('Yorum bulunamadı veya yetkin yok.', 404);
}
