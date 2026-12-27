// SQLite saati UTC tutar; ziyaretçinin saatine çevir
const when = (value) => new Date(value.replace(' ', 'T') + 'Z').toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
const day = (value) => new Date(value + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

function commentBox(item, user) {
  const list = el('ul', { className: 'comments' });
  const note = el('p', { className: 'note' });
  note.setAttribute('role', 'status');

  async function load() {
    try {
      const { comments } = await api('comments?news=' + item.id);
      list.replaceChildren(...comments.map((c) => {
        let remove = null;
        if (user && (user.admin || user.username === c.username)) {
          remove = el('button', { className: 'link', textContent: 'Sil' });
          remove.onclick = async () => {
            if (!confirm('Bu yorum silinsin mi?')) return;
            try { await api('comments?id=' + c.id, 'DELETE'); await load(); }
            catch (error) { showNote(note, error.message, true); }
          };
        }
        return el('li', {},
          el('div', { className: 'meta' }, el('b', { textContent: c.username }), el('span', { textContent: when(c.created_at) }), remove),
          el('p', { textContent: c.body }),
        );
      }));
      if (!comments.length) list.append(el('li', { className: 'muted', textContent: 'Henüz yorum yok.' }));
    } catch (error) {
      showNote(note, error.message, true);
    }
  }

  let writer;
  if (user) {
    const input = el('textarea', { maxLength: 500, required: true, placeholder: 'Yorumun' });
    input.setAttribute('aria-label', 'Yorumun');
    const send = el('button', { className: 'primary', textContent: 'Yorum yap' });
    writer = el('form', {}, input, send);
    writer.onsubmit = async (event) => {
      event.preventDefault();
      send.disabled = true;
      try {
        await api('comments', 'POST', { news: item.id, body: input.value });
        input.value = '';
        showNote(note, '');
        await load();
      } catch (error) {
        showNote(note, error.message, true);
      }
      send.disabled = false;
    };
  } else {
    writer = el('p', { className: 'muted' }, 'Yorum yazmak için ', el('a', { href: '/giris', textContent: 'giriş yap' }), '.');
  }

  const details = el('details', {}, el('summary', { textContent: 'Yorumlar' }), writer, note, list);
  details.ontoggle = () => { if (details.open) load(); };
  return details;
}

Promise.all([userReady, contentReady]).then(([user, content]) => {
  const root = document.getElementById('issues');
  for (const item of content.news ?? window.NEWS) {
    root.append(el('article', { className: 'issue', id: item.id },
      el('h3', { textContent: item.title }),
      el('time', { dateTime: item.date, textContent: day(item.date) }),
      item.image && el('a', { href: item.image, target: '_blank' }, el('img', { src: item.image, alt: item.title, loading: 'lazy' })),
      item.text && el('p', { textContent: item.text }),
      commentBox(item, user),
    ));
  }
});
