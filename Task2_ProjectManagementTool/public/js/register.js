import { api, resetCsrf } from './api.js';
import { ready } from './layout.js';
import { query, clearFieldErrors, showFormError, withLoading } from './ui.js';

const form = document.getElementById('register-form');
const next = /^\/(?!\/)/.test(query().next || '') ? query().next : '/dashboard.html';
ready.then(() => {});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors(form);
  if (form.password.value !== form.confirm.value) {
    showFormError(form, { message: 'Passwords do not match', details: { confirm: 'Passwords do not match' } });
    return;
  }
  const body = { name: form.name.value, email: form.email.value, password: form.password.value };
  try {
    await withLoading(form.querySelector('button[type=submit]'), () => api('/auth/register', { method: 'POST', body }));
    resetCsrf();
    location.href = next;
  } catch (err) { showFormError(form, err); }
});
