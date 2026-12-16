import { api } from './api.js';
import { ready, state, refreshCartCount } from './layout.js';
import { emptyState, esc, ugx, toast, productImage } from './ui.js';

const root = document.getElementById('cart-content');

function row(i) {
  const over = i.quantity > i.stock;
  return `<div class="cart-row" data-id="${i.id}">
    <a href="/product.html?id=${i.product_id}"><img src="${productImage(i)}" alt="${esc(i.name)}"></a>
    <div><div class="d-flex justify-content-between gap-3">
        <a class="fw-semibold text-body text-decoration-none" href="/product.html?id=${i.product_id}">${esc(i.name)}</a>
        <span class="fw-bold">${ugx(i.line_total)}</span></div>
      <div class="text-muted small mb-2">${ugx(i.price)} each</div>
      ${!i.in_stock ? '<div class="text-danger small mb-2">This item is no longer available. Please remove it.</div>'
        : over ? `<div class="text-danger small mb-2">Only ${i.stock} left. Reduce the quantity to continue.</div>` : ''}
      <div class="d-flex align-items-center gap-3">
        <div class="qty-group" role="group" aria-label="Quantity for ${esc(i.name)}">
          <button type="button" data-act="dec" aria-label="Decrease quantity" ${i.quantity <= 1 ? 'disabled' : ''}>&minus;</button>
          <input type="number" value="${i.quantity}" min="1" max="${Math.min(i.stock, 99)}" aria-label="Quantity">
          <button type="button" data-act="inc" aria-label="Increase quantity" ${i.quantity >= Math.min(i.stock, 99) ? 'disabled' : ''}>+</button></div>
        <button class="btn btn-link text-danger p-0" data-act="remove"><i class="bi bi-trash me-1"></i>Remove</button></div></div></div>`;
}

function render(cart) {
  if (!cart.items.length) {
    root.innerHTML = emptyState('cart-x', 'Your cart is empty', 'Add something you like and it will show up here.', '<a class="btn btn-primary" href="/products.html">Continue shopping</a>');
    return;
  }
  const blocked = cart.items.some((i) => !i.in_stock || i.quantity > i.stock);
  root.innerHTML = `<div class="row g-4"><div class="col-lg-8"><div class="panel">${cart.items.map(row).join('')}</div>
    <a class="btn btn-link mt-2 px-0" href="/products.html"><i class="bi bi-arrow-left me-1"></i>Continue shopping</a></div>
    <div class="col-lg-4"><div class="panel summary-card"><h2 class="h5 mb-3">Order summary</h2>
      <div class="d-flex justify-content-between mb-2"><span>Subtotal (${cart.count} item${cart.count === 1 ? '' : 's'})</span><span>${ugx(cart.subtotal)}</span></div>
      <div class="d-flex justify-content-between mb-2"><span>Delivery</span><span>${ugx(cart.shipping)}</span></div><hr>
      <div class="d-flex justify-content-between fw-bold fs-5 mb-3"><span>Total</span><span>${ugx(cart.total)}</span></div>
      <a class="btn btn-primary btn-lg w-100 ${blocked ? 'disabled' : ''}" href="/checkout.html" ${blocked ? 'aria-disabled="true"' : ''}>Proceed to checkout</a></div></div></div>`;
}

async function change(call) {
  try { const cart = await call(); render(cart); await refreshCartCount(); }
  catch (err) { toast(err.message, 'error'); load(); }
}

root.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const rowEl = btn.closest('.cart-row');
  const id = rowEl.dataset.id;
  const input = rowEl.querySelector('input');
  if (btn.dataset.act === 'remove') return change(() => api(`/cart/items/${id}`, { method: 'DELETE' }));
  const qty = Number(input.value) + (btn.dataset.act === 'inc' ? 1 : -1);
  change(() => api(`/cart/items/${id}`, { method: 'PUT', body: { quantity: qty } }));
});
root.addEventListener('change', (e) => {
  if (e.target.tagName !== 'INPUT') return;
  const id = e.target.closest('.cart-row').dataset.id;
  change(() => api(`/cart/items/${id}`, { method: 'PUT', body: { quantity: Number(e.target.value) } }));
});

async function load() {
  try { render(await api('/cart')); }
  catch (err) {
    root.innerHTML = emptyState('wifi-off', 'Could not load your cart', err.message, '<button class="btn btn-outline-primary btn-sm" id="retry">Try again</button>');
    document.getElementById('retry').addEventListener('click', load);
  }
}

(async () => {
  await ready;
  if (!state.user) {
    root.innerHTML = emptyState('person-lock', 'Log in to see your cart', 'Your cart is saved to your account.',
      `<a class="btn btn-primary me-2" href="/login.html?next=/cart.html">Log in</a><a class="btn btn-outline-primary" href="/register.html?next=/cart.html">Create account</a>`);
    return;
  }
  load();
})();
