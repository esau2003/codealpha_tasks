// Shared UI helpers. Every piece of dynamic text goes through esc() before touching innerHTML (XSS protection).
export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const query = () => Object.fromEntries(new URLSearchParams(location.search));
export const initials = (name) => String(name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Dates arrive as 'YYYY-MM-DD'. Parsed by hand so timezones can never shift the day.
export const formatDate = (ymd) => {
  if (!ymd) return '';
  const [y, m, d] = String(ymd).slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

export const STATUS_LABEL = { pending: 'Pending', in_progress: 'In progress', completed: 'Completed' };
export const PRIORITY_LABEL = { low: 'Low', medium: 'Medium', high: 'High' };
export const PROJECT_STATUS_LABEL = { active: 'Active', on_hold: 'On hold', completed: 'Completed' };

export const statusPill = (s) => `<span class="pill st-${esc(s)}">${esc(STATUS_LABEL[s] || s)}</span>`;
export const priorityPill = (p) => `<span class="pill pr-${esc(p)}">${esc(PRIORITY_LABEL[p] || p)}</span>`;
export const projectStatusPill = (s) => `<span class="pill ps-${esc(s)}">${esc(PROJECT_STATUS_LABEL[s] || s)}</span>`;

// Progress bars carry their width in data-width; the observer below applies it with JavaScript.
// (Inline style="" attributes are blocked by our Content-Security-Policy, JavaScript styling is not.)
export const bar = (percent, large = false) => `<div class="bar ${large ? 'bar-lg' : ''}" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><span data-width="${percent}"></span></div>`;
export const stackedBar = (s) => {
  const pct = (n) => (s.total ? (n / s.total) * 100 : 0);
  return `<div class="bar bar-lg"><span class="seg-completed" data-width="${pct(s.completed)}"></span><span class="seg-in_progress" data-width="${pct(s.in_progress)}"></span><span class="seg-pending" data-width="${pct(s.pending)}"></span></div>`;
};
const applyWidths = (root) => {
  if (root.dataset && root.dataset.width !== undefined) { root.style.width = `${root.dataset.width}%`; root.removeAttribute('data-width'); }
  root.querySelectorAll && root.querySelectorAll('[data-width]').forEach((el) => { el.style.width = `${el.dataset.width}%`; el.removeAttribute('data-width'); });
};
new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach((n) => n.nodeType === 1 && applyWidths(n)))).observe(document.documentElement, { childList: true, subtree: true });

// Human friendly deadline text: overdue deadlines are highlighted.
export function dueText(due, status, overdue) {
  if (!due) return '<span class="text-muted">No deadline</span>';
  return `<span class="${overdue && status !== 'completed' ? 'overdue' : 'text-muted'}"><i class="bi bi-calendar-event me-1"></i>${formatDate(due)}${overdue && status !== 'completed' ? ' (overdue)' : ''}</span>`;
}

export function toast(message, type = 'success') {
  let box = document.getElementById('toasts');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toasts';
    box.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = `toast align-items-center text-bg-${type === 'error' ? 'danger' : 'success'} border-0`;
  el.setAttribute('role', 'alert');
  el.innerHTML = `<div class="d-flex"><div class="toast-body">${esc(message)}</div>
    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
  box.appendChild(el);
  el.addEventListener('hidden.bs.toast', () => el.remove());
  new window.bootstrap.Toast(el, { delay: 3500 }).show();
}

export const emptyState = (icon, title, text = '', action = '') =>
  `<div class="empty-state"><i class="bi bi-${icon}"></i><h5 class="mt-3 text-body">${esc(title)}</h5><p class="mb-3">${esc(text)}</p>${action}</div>`;

export const skeletons = (n = 3, cols = 'col-md-6 col-xl-4') =>
  Array.from({ length: n }, () => `<div class="${cols}"><div class="skeleton"></div></div>`).join('');

export function clearFieldErrors(form) {
  form.querySelectorAll('.field-error').forEach((e) => e.remove());
  form.querySelectorAll('.is-invalid').forEach((e) => e.classList.remove('is-invalid'));
  const banner = form.querySelector('[data-form-error]');
  if (banner) { banner.classList.add('d-none'); banner.textContent = ''; }
}

// Shows server-side validation messages under the matching inputs (inputs need name="field").
export function showFormError(form, err) {
  clearFieldErrors(form);
  let shown = false;
  if (err.details) {
    for (const [field, message] of Object.entries(err.details)) {
      const input = form.elements[field];
      if (!input) continue;
      input.classList.add('is-invalid');
      input.insertAdjacentHTML('afterend', `<div class="field-error">${esc(message)}</div>`);
      shown = true;
    }
  }
  const banner = form.querySelector('[data-form-error]');
  if (banner && !shown) { banner.textContent = err.message; banner.classList.remove('d-none'); }
  else if (!shown) toast(err.message, 'error');
}

export async function withLoading(button, task) {
  const original = button.innerHTML;
  button.disabled = true;
  button.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Please wait';
  try { return await task(); } finally { button.disabled = false; button.innerHTML = original; }
}

// Bootstrap-modal replacement for window.confirm(). Resolves true only if the user confirms.
export function confirmDialog(message, confirmLabel = 'Delete') {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'modal fade';
    el.tabIndex = -1;
    el.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content">
      <div class="modal-body p-4"><h5 class="mb-2">Are you sure?</h5><p class="mb-0 text-muted">${esc(message)}</p></div>
      <div class="modal-footer border-0"><button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
      <button class="btn btn-danger" data-confirm disabled>${esc(confirmLabel)}</button></div></div></div>`;
    document.body.appendChild(el);
    const modal = new window.bootstrap.Modal(el);
    const confirmBtn = el.querySelector('[data-confirm]');
    let answer = false;
    el.addEventListener('shown.bs.modal', () => { confirmBtn.disabled = false; confirmBtn.focus(); }); // enabled once fully open
    confirmBtn.addEventListener('click', () => { answer = true; modal.hide(); });
    el.addEventListener('hidden.bs.modal', () => { el.remove(); resolve(answer); });
    modal.show();
  });
}
