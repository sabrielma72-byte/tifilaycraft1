import { json, fail, readBody, hashPassword } from '../../_lib.js';
import { log } from '../../_log.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT u.id, u.username, u.is_admin, u.banned, u.created_at,
       (SELECT COUNT(*) FROM comments c WHERE c.user_id = u.id) AS comments
     FROM users u ORDER BY u.id DESC LIMIT 1000`,
  ).all();
  return json({ users: results });
}

export async function onRequestPost({ request, env, data }) {
  const { id, action, password } = await readBody(request);
  const target = await env.DB.prepare('SELECT id, username, is_admin FROM users WHERE id = ?').bind(Number(id)).first();
  if (!target) return fail('Üye bulunamadı.', 404);
  if (target.id === data.user.id) return fail('Kendi hesabında bu işlemi yapamazsın.');
  if (target.is_admin && action !== 'demote') return fail('Önce bu kişinin yöneticiliğini kaldır.');

  const db = env.DB;
  const run = (sql, ...values) => db.prepare(sql).bind(...values);
  const endSessions = run('DELETE FROM sessions WHERE user_id = ?', target.id);
  let statements;
  let done;
  if (action === 'ban') {
    statements = [run('UPDATE users SET banned = 1 WHERE id = ?', target.id), endSessions];
    done = 'yasaklandı';
  } else if (action === 'unban') {
    statements = [run('UPDATE users SET banned = 0 WHERE id = ?', target.id)];
    done = 'yasağı kaldırıldı';
  } else if (action === 'promote') {
    statements = [run('UPDATE users SET is_admin = 1, banned = 0 WHERE id = ?', target.id)];
    done = 'yönetici yapıldı';
  } else if (action === 'demote') {
    statements = [run('UPDATE users SET is_admin = 0 WHERE id = ?', target.id)];
    done = 'yöneticilikten çıkarıldı';
  } else if (action === 'delete') {
    statements = [run('DELETE FROM comments WHERE user_id = ?', target.id), endSessions, run('DELETE FROM users WHERE id = ?', target.id)];
    done = 'silindi';
  } else if (action === 'password') {
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) return fail('Şifre 8-128 karakter olmalı.');
    const { hash, salt } = await hashPassword(password);
    statements = [run('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?', hash, salt, target.id), endSessions];
    done = 'için yeni şifre verildi';
  } else {
    return fail('Bilinmeyen işlem.');
  }
  await db.batch(statements);
  await log(env, data.user, `${target.username} ${done}`);
  return json({ ok: true });
}
