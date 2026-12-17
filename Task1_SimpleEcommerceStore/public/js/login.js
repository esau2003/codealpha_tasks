import { api, resetCsrf } from './api.js';
import { ready, state } from './layout.js';
import { query, clearFieldErrors, showFormError, withLoading } from './ui.js';

const form = document.getElementById('login-form');
const q = query();
// Only allow same-site paths as the post-login destination (prevents open redirects).
const safeNext = /^\/(?!\/)/.test(q.next || '') ? q.next : '';

(async () => {
  await ready;
  if (q.admin === '1') {
    const n = document.getElementById('notice');
    n.textContent = 'Administrator login required for that page.';
    n.classList.remove('d-none');
  }
  if (safeNext) document.getElementById('register-link').href = `/register.html?next=${encodeURIComponent(safeNext)}`;
  if (state.user && !q.admin) location.replace(safeNext || '/');
})();

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors(form);
  try {
    const { user } = await withLoading(form.querySelector('button[type=submit]'),
      () => api('/auth/login', { method: 'POST', body: { email: form.email.value, password: form.password.value } }));
    resetCsrf();
    location.href = safeNext || (user.role === 'admin' ? '/admin/index.html' : '/');
  } catch (err) { showFormError(form, err); }
});
