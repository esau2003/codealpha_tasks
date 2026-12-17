import { api, resetCsrf } from './api.js';
import { ready } from './layout.js';
import { query, clearFieldErrors, showFormError, withLoading } from './ui.js';

const form = document.getElementById('login-form');
// Only same-site paths are allowed as the post-login destination (prevents open redirects).
const next = /^\/(?!\/)/.test(query().next || '') ? query().next : '/dashboard.html';
ready.then(() => {
  if (query().next) document.getElementById('register-link').href = `/register.html?next=${encodeURIComponent(next)}`;
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors(form);
  try {
    await withLoading(form.querySelector('button[type=submit]'),
      () => api('/auth/login', { method: 'POST', body: { email: form.email.value, password: form.password.value } }));
    resetCsrf();
    location.href = next;
  } catch (err) { showFormError(form, err); }
});
