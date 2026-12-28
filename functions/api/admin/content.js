import { json, fail, readBody } from '../../_lib.js';
import { readContent, cleaners } from '../../_content.js';
import { log } from '../../_log.js';

const names = { site: 'site ayarları', options: 'duyuru ve izinler', people: 'oyuncu listesi', news: 'haberler', about: 'hakkında sayfası' };

export async function onRequestGet({ env }) {
  return json(await readContent(env));
}

export async function onRequestPut({ request, env, data }) {
  const body = await readBody(request);
  if (!Object.hasOwn(cleaners, body.key)) return fail('Bilinmeyen içerik.');
  let value;
  try { value = cleaners[body.key](body.value); } catch (error) { return fail(error.message); }

  // Sürüm kontrolü: iki yönetici aynı anda düzenlerse biri diğerinin üstüne yazmasın
  const version = Number(body.version) || 0;
  const statement = version
    ? env.DB.prepare('UPDATE content SET value = ?1, version = version + 1 WHERE key = ?2 AND version = ?3 RETURNING version')
      .bind(JSON.stringify(value), body.key, version)
    : env.DB.prepare('INSERT OR IGNORE INTO content (key, value) VALUES (?1, ?2) RETURNING version')
      .bind(body.key, JSON.stringify(value));
  const row = await statement.first();
  if (!row) return fail('Bu bölümü başka biri değiştirmiş. Sayfayı yenileyip tekrar dene.', 409);

  // Artık hiçbir yerde kullanılmayan eski görselleri temizle
  await env.DB.prepare(
    "DELETE FROM images WHERE created_at < datetime('now', '-1 day') AND NOT EXISTS (SELECT 1 FROM content WHERE instr(value, images.id) > 0)",
  ).run();
  await log(env, data.user, `${names[body.key]} güncellendi`);
  return json({ value, version: row.version });
}
