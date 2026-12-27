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
