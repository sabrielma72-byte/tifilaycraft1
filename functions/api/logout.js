import { json, destroySession } from '../_lib.js';

export async function onRequestPost({ request, env }) {
  return json({ ok: true }, 200, { 'Set-Cookie': await destroySession(env, request) });
}
