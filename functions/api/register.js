import { json, fail, readBody, text, hashPassword, createSession, limited } from '../_lib.js';
import { options } from '../_content.js';

export async function onRequestPost({ request, env }) {
  if ((await options(env)).registration === false) return fail('Yeni kayıtlar şu an kapalı.', 403);
  const body = await readBody(request);
  const username = text(body.username);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) {
    return fail('Kullanıcı adı 3-16 karakter olmalı; harf (İngilizce), rakam ve _ kullanılabilir.');
  }
  if (password.length < 8 || password.length > 128) return fail('Şifre 8-128 karakter olmalı.');
  if (await limited(env, request, 'register', 5, 3600)) return fail('Çok fazla deneme. Bir saat sonra tekrar dene.', 429);

  const { hash, salt } = await hashPassword(password);
  const user = await env.DB.prepare(
    'INSERT OR IGNORE INTO users (username, password_hash, password_salt) VALUES (?, ?, ?) RETURNING id',
  ).bind(username, hash, salt).first();
  if (!user) return fail('Bu kullanıcı adı alınmış.', 409);

  return json({ username }, 201, { 'Set-Cookie': await createSession(env, request, user.id) });
}
