import { json } from '../_lib.js';
import { readContent } from '../_content.js';

export async function onRequestGet({ env }) {
  return json((await readContent(env)).data);
}
