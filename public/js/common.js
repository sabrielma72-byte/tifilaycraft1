// Her sayfada çalışan ortak kod
async function api(path, method = 'GET', body) {
  const res = await fetch('/api/' + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Bağlantı hatası. Lütfen tekrar dene.');
  return data;
}

// innerHTML kullanmadan eleman oluşturur; kullanıcı yazıları asla HTML olarak çalışmaz
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

function showNote(node, message, isError = false) {
  node.textContent = message;
  node.classList.toggle('error', isError);
}

const userReady = api('me').then((d) => d.user).catch(() => null);

userReady.then((user) => {
  if (!user) return;
  const out = el('button', { textContent: 'Çıkış' });
  out.onclick = async () => { await api('logout', 'POST'); location.reload(); };
  document.querySelector('.account').replaceChildren(
    el('span', { textContent: user.username }),
    user.admin && el('a', { className: 'btn', href: '/yonetim', textContent: 'Yönetim' }),
    out,
  );
});

// Üst menüdeki Hakkında bağlantısı (tüm sayfalarda)
const aboutLink = el('a', { href: '/hakkinda', textContent: 'Hakkında' });
if (location.pathname.startsWith('/hakkinda')) aboutLink.setAttribute('aria-current', 'page');
document.querySelector('nav').append(aboutLink);

// Panelden düzenlenen içerik; alınamazsa public/data dosyaları kullanılır
const contentReady = api('content').catch(() => ({}));
const DEFAULT_BANNER = '⚠️ BETA: Sitemiz şu anlık beta aşamasındadır ⚠️';

// Duyuru şeridi (Yönetim > Site ayarları)
contentReady.then((content) => {
  const banner = content.options?.banner ?? { on: true, text: DEFAULT_BANNER };
  if (!banner.on || !banner.text) return;
  const bar = el('div', { textContent: banner.text });
  bar.style.cssText = 'background:#ff073a;color:#fff;text-align:center;font-weight:800;padding:10px 16px;letter-spacing:.5px;text-shadow:0 0 6px #fff,0 0 12px #ffb3c1;box-shadow:0 0 10px #ff073a,0 0 28px #ff073a';
  document.body.prepend(bar);
});
