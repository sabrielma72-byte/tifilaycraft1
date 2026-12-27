import { fail } from '../_lib.js';
import { ensureSchema } from '../_schema.js';

export async function onRequest({ request, env, next }) {
  // Başka sitelerden gelen değiştirici istekleri reddet (CSRF koruması)
  if (request.method !== 'GET' && request.headers.get('Origin') !== new URL(request.url).origin) {
    return fail('Geçersiz istek kaynağı.', 403);
  }
  try {
    await ensureSchema(env);
    return await next();
  } catch (error) {
    console.error(error);
    return fail('Sunucuda bir hata oluştu. Lütfen tekrar dene.', 500);
  }
}
