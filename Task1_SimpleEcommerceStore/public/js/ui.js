// Shared UI helpers. Every piece of dynamic text goes through esc() before touching innerHTML (XSS protection).
const ugxFormat = new Intl.NumberFormat('en-UG', { maximumFractionDigits: 0 });

export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ugx = (n) => `UGX ${ugxFormat.format(Number(n) || 0)}`;

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export const query = () => Object.fromEntries(new URLSearchParams(location.search));

export function toast(message, type = 'success') {
  let box = document.getElementById('toasts');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toasts';
    box.className = 'toast-container position-fixed top-0 end-0 p-3';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = `toast align-items-center text-bg-${type === 'error' ? 'danger' : 'success'} border-0`;
  el.setAttribute('role', 'alert');
  el.innerHTML = `<div class="d-flex"><div class="toast-body">${esc(message)}</div>
    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
  box.appendChild(el);
  const t = new window.bootstrap.Toast(el, { delay: 3500 });
  el.addEventListener('hidden.bs.toast', () => el.remove());
  t.show();
}

export const emptyState = (icon, title, text = '', action = '') =>
  `<div class="empty-state"><i class="bi bi-${icon}"></i><h5 class="mt-3 text-body">${esc(title)}</h5>
   <p class="mb-3">${esc(text)}</p>${action}</div>`;

export const skeletonCards = (n = 8) =>
  Array.from({ length: n }, () => '<div class="col-6 col-md-4 col-xl-3"><div class="skeleton skeleton-card"></div></div>').join('');

export const statusBadge = (s) => `<span class="status status-${esc(s)}">${esc(s)}</span>`;

const LIVE_PRODUCT_IMAGES = {
  '/images/products/wireless-headphones.svg': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85',
  '/images/products/power-bank-10000.svg': 'https://images.unsplash.com/photo-1587033411391-5d9e51cce126?auto=format&fit=crop&w=900&q=85',
  '/images/products/smart-watch.svg': 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85',
  '/images/products/bluetooth-speaker.svg': 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=85',
  '/images/products/cookware-set.svg': 'https://images.unsplash.com/photo-1584990347449-a85f3a0e6f5a?auto=format&fit=crop&w=900&q=85',
  '/images/products/electric-kettle.svg': 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=85',
  '/images/products/bed-sheet-set.svg': 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=85',
  '/images/products/water-bottle.svg': 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85',
  '/images/products/canvas-backpack.svg': 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85',
  '/images/products/running-sneakers.svg': 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85',
  '/images/products/kitenge-dress.svg': 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=85',
  '/images/products/leather-belt.svg': 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=85',
  '/images/products/arabica-coffee.svg': 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=900&q=85',
  '/images/products/raffia-basket.svg': 'https://images.unsplash.com/photo-1595853035070-59a39fe84de3?auto=format&fit=crop&w=900&q=85',
  '/images/products/pure-honey.svg': 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=900&q=85',
  '/images/products/bark-cloth-cushion.svg': 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=85'
};

export const productImage = (p) =>
  esc(LIVE_PRODUCT_IMAGES[p.image_url] || p.image_url || '/images/favicon.svg');

export function productCard(p) {
  const out = !p.in_stock;
  return `<div class="col-6 col-md-4 col-xl-3"><article class="product-card">
    <a class="thumb" href="/product.html?id=${p.id}" aria-label="${esc(p.name)}">
      <img src="${productImage(p)}" alt="${esc(p.name)}" loading="lazy">
      ${out ? '<span class="badge text-bg-dark stock-badge">Out of stock</span>' : (p.stock <= 5 ? `<span class="badge text-bg-warning stock-badge">Only ${p.stock} left</span>` : '')}
    </a>
    <div class="body">
      <div class="cat">${esc(p.category_name || 'General')}</div>
      <a class="name my-1" href="/product.html?id=${p.id}">${esc(p.name)}</a>
      <div class="price mt-auto">${ugx(p.price)}</div>
    </div></article></div>`;
}

export function renderPagination(container, page, pages, onChange) {
  if (pages <= 1) { container.innerHTML = ''; return; }
  const items = [];
  const add = (label, target, { active = false, disabled = false } = {}) =>
    items.push(`<li class="page-item ${active ? 'active' : ''} ${disabled ? 'disabled' : ''}">
      <button class="page-link" data-page="${target}" ${disabled ? 'disabled' : ''}>${label}</button></li>`);
  add('&laquo;', page - 1, { disabled: page === 1 });
  for (let i = 1; i <= pages; i++) add(i, i, { active: i === page });
  add('&raquo;', page + 1, { disabled: page === pages });
  container.innerHTML = `<nav aria-label="Pagination"><ul class="pagination justify-content-center flex-wrap">${items.join('')}</ul></nav>`;
  container.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => onChange(Number(b.dataset.page))));
}

// Show server-side validation errors under the matching inputs (inputs need name="field").
export function clearFieldErrors(form) {
  form.querySelectorAll('.field-error').forEach((e) => e.remove());
  form.querySelectorAll('.is-invalid').forEach((e) => e.classList.remove('is-invalid'));
  const banner = form.querySelector('[data-form-error]');
  if (banner) { banner.classList.add('d-none'); banner.textContent = ''; }
}

export function showFormError(form, err) {
  clearFieldErrors(form);
  const details = err.details && !Array.isArray(err.details.items) ? err.details : null;
  let shown = false;
  if (details) {
    for (const [field, message] of Object.entries(details)) {
      const input = form.elements[field];
      if (!input) continue;
      input.classList.add('is-invalid');
      input.insertAdjacentHTML('afterend', `<div class="field-error">${esc(message)}</div>`);
      shown = true;
    }
  }
  const banner = form.querySelector('[data-form-error]');
  const extra = err.details && Array.isArray(err.details.items) ? `: ${err.details.items.join('; ')}` : '';
  if (banner && (!shown || extra)) {
    banner.textContent = err.message + extra;
    banner.classList.remove('d-none');
  } else if (!shown) toast(err.message, 'error');
}

// Disables a button and shows a spinner while an async action runs.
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
    let answer = false;
    const confirmBtn = el.querySelector('[data-confirm]');
    // Enabled only once the dialog is fully open (Bootstrap ignores hide() mid-animation).
    el.addEventListener('shown.bs.modal', () => { confirmBtn.disabled = false; confirmBtn.focus(); });
    confirmBtn.addEventListener('click', () => { answer = true; modal.hide(); });
    el.addEventListener('hidden.bs.modal', () => { el.remove(); resolve(answer); });
    modal.show();
  });
}
