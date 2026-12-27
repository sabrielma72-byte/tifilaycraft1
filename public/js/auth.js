const form = document.getElementById('auth-form');
const note = document.getElementById('auth-note');
const submit = form.querySelector('button');
let mode = 'login';

function setMode(next) {
  mode = next;
  const register = mode === 'register';
  document.getElementById('tab-login').setAttribute('aria-pressed', !register);
  document.getElementById('tab-register').setAttribute('aria-pressed', register);
  document.getElementById('auth-title').textContent = register ? 'Kayıt ol' : 'Giriş yap';
  document.getElementById('register-hint').hidden = !register;
  form.password.autocomplete = register ? 'new-password' : 'current-password';
  submit.textContent = register ? 'Hesap oluştur' : 'Giriş yap';
  showNote(note, '');
}

document.getElementById('tab-login').onclick = () => setMode('login');
document.getElementById('tab-register').onclick = () => setMode('register');
setMode(location.hash === '#kayit' ? 'register' : 'login');
window.onhashchange = () => setMode(location.hash === '#kayit' ? 'register' : 'login');

form.onsubmit = async (event) => {
  event.preventDefault();
  submit.disabled = true;
  try {
    await api(mode, 'POST', Object.fromEntries(new FormData(form)));
    location.href = '/haberler';
  } catch (error) {
    showNote(note, error.message, true);
    submit.disabled = false;
  }
};
