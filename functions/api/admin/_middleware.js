import { fail, currentUser } from '../../_lib.js';

// /api/admin/ altındaki her istek sadece yöneticilere açık
export async function onRequest(context) {
  const user = await currentUser(context.env, context.request);
  if (!user?.is_admin) return fail('Bu işlem sadece yöneticiler için.', 403);
  context.data.user = user;
  return context.next();
}
