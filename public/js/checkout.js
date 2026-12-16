import { api } from './api.js';
import { ready, state, refreshCartCount } from './layout.js';
import { emptyState, ugx, esc, clearFieldErrors, showFormError, withLoading, toast } from './ui.js';

const form = document.getElementById('checkout-form');
const summary = document.getElementById('summary');
const grid = document.getElementById('checkout-grid');
const empty = document.getElementById('checkout-empty');

function showEmpty(html) { grid.classList.add('d-none'); empty.classList.remove('d-none'); empty.innerHTML = html; }

function renderSummary(cart) {
  summary.innerHTML = `<h2 class="h5 mb-3">Order summary</h2>
    ${cart.items.map((i) => `<div class="d-flex justify-content-between gap-3 mb-2"><span>${esc(i.name)} <span class="text-muted">&times; ${i.quantity}</span></span><span>${ugx(i.line_total)}</span></div>`).join('')}
    <hr><div class="d-flex justify-content-between mb-2"><span>Subtotal</span><span>${ugx(cart.subtotal)}</span></div>
    <div class="d-flex justify-content-between mb-2"><span>Shipping</span><span>${ugx(cart.shipping)}</span></div><hr>
    <div class="d-flex justify-content-between fw-bold fs-5"><span>Total</span><span>${ugx(cart.total)}</span></div>
    <a class="d-block mt-3 small" href="/cart.html">Edit cart</a>`;
}

(async () => {
  await ready;
  if (!state.user) { location.replace('/login.html?next=/checkout.html'); return; }

  let cart;
  try { cart = await api('/cart'); }
  catch (err) { showEmpty(emptyState('wifi-off', 'Could not load your cart', err.message, '<a class="btn btn-primary" href="/cart.html">Back to cart</a>')); return; }
  if (!cart.items.length) { showEmpty(emptyState('cart-x', 'Your cart is empty', 'Add items before checking out.', '<a class="btn btn-primary" href="/products.html">Shop now</a>')); return; }

  renderSummary(cart);
  form.ship_name.value = state.user.name || '';
  try {
    const { user } = await api('/auth/me');
    form.ship_phone.value = user.phone || '';
    form.ship_address.value = user.address || '';
  } catch { /* prefill is optional */ }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(form);
    const body = Object.fromEntries(new FormData(form));
    try {
      const { order } = await withLoading(document.getElementById('place-order'), () => api('/orders', { method: 'POST', body }));
      await refreshCartCount();
      location.href = `/order.html?id=${order.id}&placed=1`;
    } catch (err) {
      showFormError(form, err);
      if (err.status === 409) { // stock changed: show the latest cart
        try { cart = await api('/cart'); renderSummary(cart); } catch { /* keep old summary */ }
        toast('Some items changed. Please review your cart.', 'error');
      }
    }
  });
})();
