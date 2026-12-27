import { json } from '../../_lib.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT c.id, c.news_id, c.body, c.created_at, u.username FROM comments c
     JOIN users u ON u.id = c.user_id ORDER BY c.id DESC LIMIT 300`,
  ).all();
  return json({ comments: results });
}
