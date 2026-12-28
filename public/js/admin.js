const panel = document.getElementById('panel');
const note = document.getElementById('admin-note');
let store = { data: {}, versions: {} };
let me;

const button = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className });
const field = (label, control) => el('label', {}, label, control);
const input = (value = '', props = {}) => el('input', { value, ...props });
const area = (value = '') => el('textarea', { value });
const check = (label, checked) => {
  const box = el('input', { type: 'checkbox', checked });
  return [el('label', { className: 'check' }, box, label), box];
};
const stamp = (value) => new Date(value.replace(' ', 'T') + 'Z').toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });

// Her işlemde hata mesajını aynı yerde göster
async function attempt(task, success) {
  showNote(note, '');
  try {
    await task();
    if (success) showNote(note, success);
    return true;
  } catch (error) {
    showNote(note, error.message, true);
    return false;
  }
}

// Panelde kayıt yoksa sitedeki dosyalardan başla
const current = (key) => structuredClone(store.data[key] ?? {
  site: window.SITE,
  people: window.PEOPLE,
  news: window.NEWS,
  about: { text: window.ABOUT },
  options: { banner: { on: true, text: DEFAULT_BANNER }, registration: true, comments: true },
}[key]);

async function save(key, value) {
  return attempt(async () => {
    const result = await api('admin/content', 'PUT', { key, value, version: store.versions[key] ?? 0 });
    store.data[key] = result.value;
    store.versions[key] = result.version;
  }, 'Kaydedildi. Sitede hemen görünür.');
}

// Görseli tarayıcıda küçültüp JPEG olarak yükler
async function upload(file, maxSide) {
  const bitmap = await createImageBitmap(file);
  let side = maxSide;
  let blob;
  do {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = el('canvas', { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
    const context = canvas.getContext('2d');
    context.fillStyle = '#111215';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.82));
    side = Math.round(side * 0.8);
  } while (blob.size > 800000);
  const res = await fetch('/api/admin/image', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Görsel yüklenemedi.');
  return data.url;
}

function picture(initial, maxSide, onchange) {
  const preview = el('img', { className: 'thumb', alt: '' });
  const show = (url) => { preview.hidden = !url; if (url) preview.src = url; };
  const file = el('input', { type: 'file', accept: 'image/*' });
  file.onchange = () => file.files[0] && attempt(async () => {
    showNote(note, 'Görsel yükleniyor...');
    const url = await upload(file.files[0], maxSide);
    show(url);
    onchange(url);
  }, 'Görsel yüklendi. Kaydetmeyi unutma.');
  show(initial);
  return el('div', { className: 'row' }, preview, el('div', { className: 'grow' }, file),
    button('Görseli kaldır', () => { file.value = ''; show(''); onchange(''); }));
}

const views = {
  async 'Özet'() {
    const { counts, log } = await api('admin/overview');
    const stat = (label, value) => el('div', { className: 'box stat' }, el('b', { textContent: value }), label);
    return [
      el('div', { className: 'grid' }, stat('Üye', counts.users), stat('Son 24 saatte kayıt', counts.today),
        stat('Yorum', counts.comments), stat('Geri bildirim', counts.feedback)),
      el('h3', { textContent: 'Son yönetici işlemleri' }),
      el('ul', { className: 'comments' }, ...(log.length ? log.map((l) => el('li', { textContent: `${stamp(l.created_at)} · ${l.username}: ${l.action}` }))
        : [el('li', { textContent: 'Henüz işlem yok.' })])),
    ];
  },

  async 'Üyeler'() {
    const { users } = await api('admin/users');
    const list = el('div');
    const search = input('', { placeholder: 'Kullanıcı adı ara' });
    const act = async (user, action, question) => {
      let password;
      if (action === 'password') {
        password = prompt(`${user.username} için yeni şifre (en az 8 karakter):`);
        if (password === null) return;
      } else if (!confirm(question)) return;
      if (await attempt(() => api('admin/users', 'POST', { id: user.id, action, password }), 'Tamamlandı.')) open('Üyeler', true);
    };
    const draw = () => list.replaceChildren(...users
      .filter((u) => u.username.toLowerCase().includes(search.value.trim().toLowerCase()))
      .map((u) => {
        const actions = [];
        if (u.username !== me.username) {
          if (u.is_admin) actions.push(button('Yöneticiliği kaldır', () => act(u, 'demote', `${u.username} artık yönetici olmasın mı?`)));
          else {
            actions.push(
              button(u.banned ? 'Yasağı kaldır' : 'Yasakla', () => act(u, u.banned ? 'unban' : 'ban', `${u.username}: ${u.banned ? 'yasak kaldırılsın' : 'yasaklansın'} mı?`)),
              button('Şifre sıfırla', () => act(u, 'password')),
              button('Yönetici yap', () => act(u, 'promote', `${u.username} yönetici olsun mu? Sitede her şeyi değiştirebilir.`)),
              button('Sil', () => act(u, 'delete', `${u.username} ve yorumları kalıcı olarak silinsin mi?`), 'danger'),
            );
          }
        }
        return el('div', { className: 'box' },
          el('b', { textContent: u.username + ' ' }),
          u.is_admin ? el('span', { className: 'badge', textContent: 'Yönetici' }) : null,
          u.banned ? el('span', { className: 'badge', textContent: 'Yasaklı' }) : null,
          el('div', { className: 'muted', textContent: `Kayıt: ${stamp(u.created_at)} · ${u.comments} yorum` }),
          el('div', { className: 'row' }, ...actions));
      }));
    search.oninput = draw;
    draw();
    return [field(`${users.length} üye`, search), el('p'), list];
  },

  async 'Haberler'() {
    const news = current('news');
    const today = new Date().toLocaleDateString('sv-SE');
    const editor = (item, index) => {
      const draft = { ...item };
      const title = input(draft.title, { maxLength: 120 });
      const date = input(draft.date, { type: 'date' });
      const body = area(draft.text);
      const submit = async () => {
        Object.assign(draft, { title: title.value, date: date.value, text: body.value });
        const next = current('news');
        const at = next.findIndex((n) => n.id === draft.id);
        if (at < 0) next.unshift(draft); else next[at] = draft;
        if (await save('news', next)) open('Haberler', true);
      };
      return el('div', { className: 'box' },
        el('div', { className: 'grid' }, field('Başlık', title), field('Tarih', date)),
        field('Yazı', body),
        picture(draft.image, 1800, (url) => { draft.image = url; }),
        el('div', { className: 'row' },
          button(index < 0 ? 'Yayınla' : 'Kaydet', submit, 'primary'),
          index < 0 ? null : button('Haberi sil', async () => {
            if (confirm(`"${item.title}" silinsin mi?`) && await save('news', current('news').filter((n) => n.id !== item.id))) open('Haberler', true);
          }, 'danger')));
    };
    return [
      el('h3', { textContent: 'Yeni haber' }),
      editor({ id: 'h-' + Date.now().toString(36), title: '', date: today, image: '', text: '' }, -1),
      el('h3', { textContent: 'Yayındaki haberler' }),
      ...news.map((item, index) => el('details', { className: 'box' }, el('summary', { textContent: `${item.date} · ${item.title}` }), editor(item, index))),
    ];
  },

  async 'Oyuncular'() {
    const people = current('people');
    const list = el('div');
    const colors = [['', 'Renk yok'], ['red', 'Kırmızı'], ['green', 'Yeşil'], ['purple', 'Mor'], ['yellow', 'Sarı'], ['plain', 'Sade']];
    const draw = () => list.replaceChildren(...people.map((p, i) => {
      const bind = (control, key) => { control.oninput = () => { p[key] = control.value; }; return control; };
      const color = el('select', {}, ...colors.map(([value, textContent]) => el('option', { value, textContent })));
      color.value = p.color || '';
      const move = (to) => { if (to < 0 || to >= people.length) return; people.splice(to, 0, ...people.splice(i, 1)); draw(); };
      return el('details', { className: 'box', open: !p.name },
        el('summary', { textContent: `${i + 1}. ${p.name || 'Yeni oyuncu'}` }),
        el('div', { className: 'grid' },
          field('İsim', bind(input(p.name, { maxLength: 40 }), 'name')),
          field('Unvan', bind(input(p.title, { maxLength: 60 }), 'title')),
          field('Unvan rengi', bind(color, 'color')),
          field('TikTok linki', bind(input(p.tiktok), 'tiktok'))),
        picture(p.avatar, 256, (url) => { p.avatar = url; }),
        el('div', { className: 'row' },
          button('Yukarı', () => move(i - 1)), button('Aşağı', () => move(i + 1)),
          button('Listeden çıkar', () => { if (confirm(`${p.name || 'Bu oyuncu'} çıkarılsın mı?`)) { people.splice(i, 1); draw(); } }, 'danger')));
    }));
    draw();
    return [
      el('div', { className: 'row' },
        button('Oyuncu ekle', () => { people.push({ name: '', title: '', color: '', avatar: '', tiktok: '' }); draw(); list.lastChild.scrollIntoView(); }),
        button('Listeyi kaydet', () => save('people', people), 'primary')),
      el('p', { className: 'muted', textContent: 'Değişiklikler "Listeyi kaydet" deyince yayınlanır.' }),
      list,
      el('div', { className: 'row' }, button('Listeyi kaydet', () => save('people', people), 'primary')),
    ];
  },

  async 'Site ayarları'() {
    const site = current('site');
    const options = current('options');
    const f = site.founder;
    const ip = input(site.ip), discord = input(site.discord), tiktok = input(site.tiktok);
    const name = input(f.name), title = input(f.title), text = area(f.note), founderTiktok = input(f.tiktok);
    let photo = f.photo;
    const [openLabel, isOpen] = check('Sunucu açık', site.open);
    const [bannerLabel, bannerOn] = check('Duyuru şeridini göster', options.banner.on);
    const bannerText = input(options.banner.text, { maxLength: 200 });
    const [registerLabel, registration] = check('Yeni kayıtlar açık', options.registration);
    const [commentLabel, comments] = check('Yorumlar açık', options.comments);
    return [
      el('div', { className: 'box' }, el('h3', { textContent: 'Sunucu' }),
        openLabel, el('div', { className: 'grid' }, field('IP adresi', ip), field('Discord davet linki', discord), field('Sunucu TikTok linki', tiktok))),
      el('div', { className: 'box' }, el('h3', { textContent: 'Kurucu' }),
        el('div', { className: 'grid' }, field('İsim', name), field('Unvan', title), field('TikTok linki', founderTiktok)),
        field('Açıklama', text), picture(photo, 900, (url) => { photo = url; })),
      el('div', { className: 'row' }, button('Sunucu ve kurucuyu kaydet', () => save('site', {
        ip: ip.value, open: isOpen.checked, discord: discord.value, tiktok: tiktok.value,
        founder: { name: name.value, title: title.value, note: text.value, photo, tiktok: founderTiktok.value },
      }), 'primary')),
      el('div', { className: 'box' }, el('h3', { textContent: 'Duyuru ve izinler' }),
        bannerLabel, field('Duyuru yazısı', bannerText), registerLabel, commentLabel),
      el('div', { className: 'row' }, button('Duyuru ve izinleri kaydet', () => save('options', {
        banner: { on: bannerOn.checked, text: bannerText.value }, registration: registration.checked, comments: comments.checked,
      }), 'primary')),
    ];
  },

  async 'Hakkında'() {
    const body = area(current('about').text);
    body.rows = 14;
    body.maxLength = 5000;
    return [
      el('div', { className: 'box' }, field('Web Sitesi Hakkında sayfasının yazısı', body)),
      el('div', { className: 'row' }, button('Kaydet', () => save('about', { text: body.value }), 'primary')),
    ];
  },

  async 'Yorumlar'() {
    const { comments } = await api('admin/comments');
    const titles = Object.fromEntries(current('news').map((n) => [n.id, n.title]));
    return [el('ul', { className: 'comments' }, ...(comments.length ? comments.map((c) => el('li', {},
      el('div', { className: 'meta' }, el('b', { textContent: c.username }),
        el('span', { textContent: `${stamp(c.created_at)} · ${titles[c.news_id] ?? 'silinmiş haber'}` }),
        button('Sil', async () => {
          if (confirm('Bu yorum silinsin mi?') && await attempt(() => api('comments?id=' + c.id, 'DELETE'))) open('Yorumlar');
        }, 'link')),
      el('p', { textContent: c.body }))) : [el('li', { textContent: 'Henüz yorum yok.' })]))];
  },

  async 'Geri bildirim'() {
    const { feedback } = await api('feedback');
    return [el('ul', { className: 'comments' }, ...(feedback.length ? feedback.map((f) => el('li', {},
      el('div', { className: 'meta' }, el('b', { textContent: f.name }), el('span', { textContent: stamp(f.created_at) }),
        button('Sil', async () => {
          if (confirm('Bu mesaj silinsin mi?') && await attempt(() => api('feedback?id=' + f.id, 'DELETE'))) open('Geri bildirim');
        }, 'link')),
      el('p', { textContent: f.message }))) : [el('li', { textContent: 'Henüz mesaj yok.' })]))];
  },
};

const tabs = document.getElementById('tabs');
async function open(name, keepNote = false) {
  for (const tab of tabs.children) tab.setAttribute('aria-pressed', tab.textContent === name);
  if (!keepNote) showNote(note, '');
  try {
    panel.replaceChildren(...await views[name]());
  } catch (error) {
    showNote(note, error.message, true);
  }
}

(async () => {
  me = await userReady;
  if (!me?.admin) return showNote(note, 'Bu sayfa sadece yöneticiler için. Yönetici hesabınla giriş yap.', true);
  if (!await attempt(async () => { store = await api('admin/content'); })) return;
  tabs.append(...Object.keys(views).map((name) => button(name, () => open(name))));
  open('Özet');
})();
