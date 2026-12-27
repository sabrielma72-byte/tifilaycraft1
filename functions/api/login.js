import { json, fail, readBody, text, hashPassword, safeEqual, createSession, limited } from '../_lib.js';

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  const username = text(body.username);
  const password = typeof body.password === 'string' ? body.password : '';
  if (!username || !password || password.length > 128) return fail('Kullanıcı adı ve şifre gerekli.');
  if (await limited(env, request, 'login', 10, 600)) return fail('Çok fazla deneme. 10 dakika sonra tekrar dene.', 429);

  const user = await env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
  // Kullanıcı yoksa da aynı hesaplamayı yap; süreden kullanıcı adı tahmin edilemesin
  const { hash } = await hashPassword(password, user?.password_salt ?? '00'.repeat(16));
  if (!user || !safeEqual(hash, user.password_hash)) return fail('Kullanıcı adı veya şifre hatalı.', 401);

  if (user.banned) return fail('Bu hesap yasaklanmış.', 403);

  return json({ username: user.username }, 200, { 'Set-Cookie': await createSession(env, request, user.id) });
}
