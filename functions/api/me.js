import { json, currentUser } from '../_lib.js';

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request);
  return json({ user: user ? { username: user.username, admin: !!user.is_admin } : null });
}
