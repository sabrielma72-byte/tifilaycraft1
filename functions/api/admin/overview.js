import { json } from '../../_lib.js';

export async function onRequestGet({ env }) {
  const counts = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM users) AS users,
       (SELECT COUNT(*) FROM users WHERE created_at > datetime('now', '-1 day')) AS today,
       (SELECT COUNT(*) FROM comments) AS comments,
       (SELECT COUNT(*) FROM feedback) AS feedback`,
  ).first();
  const { results } = await env.DB.prepare('SELECT * FROM admin_log ORDER BY id DESC LIMIT 30').all();
  return json({ counts, log: results });
}
