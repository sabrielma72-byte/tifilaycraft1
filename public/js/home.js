const $ = (id) => document.getElementById(id);
const external = { target: '_blank', rel: 'noopener noreferrer' };

contentReady.then((content) => {
const { ip, open, founder, discord, tiktok } = content.site ?? window.SITE;

$('ip').textContent = ip || 'Şuanlık Kapalıyız King';
$('copy').disabled = !ip;
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(ip);
    $('copy').textContent = 'Kopyalandı';
  } catch {
    $('copy').textContent = 'Kopyalanamadı';
  }
  setTimeout(() => ($('copy').textContent = 'Kopyala'), 2000);
};
$('status').textContent = open ? 'Sunucu açık' : 'Sunucu şu an kapalı';
$('status').classList.toggle('open', open);

$('founder-photo').src = founder.photo;
$('founder-photo').alt = founder.name;
$('founder-name').textContent = founder.name;
$('founder-title').textContent = founder.title;
$('founder-note').textContent = founder.note;
const founderUrl = founder.tiktok || tiktok;
if (founderUrl) Object.assign($('founder-link'), { href: founderUrl, title: 'TikTok hesabını aç' });
if (discord) Object.assign($('discord'), { href: discord, hidden: false });
if (tiktok) Object.assign($('tiktok'), { href: tiktok, hidden: false });

for (const person of content.people ?? window.PEOPLE) {
  const picture = person.avatar
    ? el('img', { src: person.avatar, alt: person.name, loading: 'lazy' })
    : person.name.charAt(0).toLocaleUpperCase('tr');
  const avatar = person.tiktok
    ? el('a', { className: 'avatar', href: person.tiktok, title: person.name + ' TikTok hesabı', ...external }, picture)
    : el('span', { className: 'avatar' }, picture);
  $('people').append(
    el('li', {}, avatar, el('div', {},
      el('strong', {}, person.tiktok
        ? el('a', { href: person.tiktok, textContent: person.name, ...external })
        : person.name),
      person.title && el('small', { className: person.color, textContent: person.title }),
    )),
  );
}
});

const form = $('feedback');
userReady.then((user) => { if (user) $('name-field').hidden = true; });
form.onsubmit = async (event) => {
  event.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  try {
    await api('feedback', 'POST', Object.fromEntries(new FormData(form)));
    form.reset();
    showNote($('feedback-note'), 'Mesajın iletildi, teşekkürler.');
  } catch (error) {
    showNote($('feedback-note'), error.message, true);
  }
  button.disabled = false;
};
