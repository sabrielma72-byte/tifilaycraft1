// Panelden düzenlenen içerik. Henüz kaydedilmemişse null döner ve public/data dosyaları kullanılır.
import { text } from './_lib.js';

export async function readContent(env) {
  const { results } = await env.DB.prepare('SELECT key, value, version FROM content').all();
  const data = {};
  const versions = {};
  for (const row of results) {
    data[row.key] = JSON.parse(row.value);
    versions[row.key] = row.version;
  }
  return { data, versions };
}

export async function options(env) {
  const row = await env.DB.prepare("SELECT value FROM content WHERE key = 'options'").first();
  return row ? JSON.parse(row.value) : {};
}

const str = (v, max) => text(v).slice(0, max);

// Başında https:// yazılmamış linkleri tamamlar; http(s) dışındaki adresleri reddeder
function link(v) {
  let s = str(v, 300);
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  try { return new URL(s).href; } catch { throw new Error('Geçersiz link: ' + s); }
}

// Görseller sadece sitenin kendi adresinden gelebilir
const image = (v) => (/^\/(?!\/)[^\s"\\]{1,200}$/.test(text(v)) ? text(v) : '');

function list(value, max, map) {
  if (!Array.isArray(value) || value.length > max) throw new Error(`Liste en fazla ${max} kayıt olabilir.`);
  return value.map((item) => map(item ?? {}));
}

export const cleaners = {
  site: (v = {}) => ({
    ip: str(v.ip, 100),
    open: v.open === true,
    discord: link(v.discord),
    tiktok: link(v.tiktok),
    founder: {
      name: str(v.founder?.name, 40),
      title: str(v.founder?.title, 80),
      note: str(v.founder?.note, 600),
      photo: image(v.founder?.photo),
      tiktok: link(v.founder?.tiktok),
    },
  }),
  options: (v = {}) => ({
    banner: { on: v.banner?.on === true, text: str(v.banner?.text, 200) },
    registration: v.registration !== false,
    comments: v.comments !== false,
  }),
  about: (v = {}) => {
    const body = str(v.text, 5000);
    if (!body) throw new Error('Yazı boş olamaz.');
    return { text: body };
  },
  people: (v) => list(v, 200, (p) => {
    const name = str(p.name, 40);
    if (!name) throw new Error('Oyuncu adı boş olamaz.');
    return {
      name,
      title: str(p.title, 60),
      color: ['red', 'green', 'purple', 'yellow', 'plain'].includes(p.color) ? p.color : '',
      avatar: image(p.avatar),
      tiktok: link(p.tiktok),
    };
  }),
  news: (v) => list(v, 200, (n) => {
    const title = str(n.title, 120);
    if (!title || !/^[a-z0-9-]{1,40}$/.test(n.id) || !/^\d{4}-\d{2}-\d{2}$/.test(n.date)) {
      throw new Error('Haberde başlık ve tarih zorunlu.');
    }
    return { id: n.id, title, date: n.date, image: image(n.image), text: str(n.text, 5000) };
  }),
};
