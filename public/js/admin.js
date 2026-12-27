const list = document.getElementById('messages');
const note = document.getElementById('admin-note');

async function load() {
  try {
    const { feedback } = await api('feedback');
    list.replaceChildren(...feedback.map((f) => {
      const remove = el('button', { className: 'link', textContent: 'Sil' });
      remove.onclick = async () => {
        if (!confirm('Bu mesaj silinsin mi?')) return;
        await api('feedback?id=' + f.id, 'DELETE');
        load();
      };
      return el('li', {},
        el('div', { className: 'meta' }, el('b', { textContent: f.name }), el('span', { textContent: f.created_at + ' (UTC)' }), remove),
        el('p', { textContent: f.message }),
      );
    }));
    showNote(note, feedback.length ? '' : 'Henüz mesaj yok.');
  } catch (error) {
    showNote(note, error.message, true);
  }
}
load();
