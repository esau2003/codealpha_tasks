import { api } from './api.js';
import { ready, state, refreshCartCount } from './layout.js';
import { productCard, emptyState, query, esc, ugx, toast, productImage, withLoading } from './ui.js';

const pdp = document.getElementById('pdp');

function render(p) {
  const max = Math.min(p.stock, 99);
  pdp.innerHTML = `<nav aria-label="breadcrumb"><ol class="breadcrumb">
      <li class="breadcrumb-item"><a href="/products.html">Shop</a></li>
      ${p.category_id ? `<li class="breadcrumb-item"><a href="/products.html?category=${p.category_id}">${esc(p.category_name)}</a></li>` : ''}
      <li class="breadcrumb-item active" aria-current="page">${esc(p.name)}</li></ol></nav>
    <div class="row g-4 g-lg-5">
      <div class="col-md-6"><div class="pdp-image"><img src="${productImage(p)}" alt="${esc(p.name)}"></div></div>
      <div class="col-md-6">
        <h1 class="h2">${esc(p.name)}</h1>
        <div class="pdp-price my-3">${ugx(p.price)}</div>
        <p class="mb-3">${p.in_stock
          ? `<span class="badge text-bg-success"><i class="bi bi-check-circle me-1"></i>In stock</span> <span class="text-muted ms-2">${p.stock} available</span>`
          : '<span class="badge text-bg-secondary">Out of stock</span>'}</p>
        <p class="mb-4">${esc(p.description)}</p>
        ${p.in_stock ? `<div class="d-flex flex-wrap align-items-center gap-3">
          <div class="qty-group" role="group" aria-label="Quantity">
            <button type="button" id="minus" aria-label="Decrease quantity">&minus;</button>
            <input id="qty" type="number" value="1" min="1" max="${max}" inputmode="numeric" aria-label="Quantity">
            <button type="button" id="plus" aria-label="Increase quantity">+</button></div>
          <button class="btn btn-primary btn-lg" id="add"><i class="bi bi-cart-plus me-2"></i>Add to cart</button></div>`
        : '<button class="btn btn-secondary btn-lg" disabled>Currently unavailable</button>'}
        <ul class="list-unstyled text-muted small mt-4 mb-0">
          <li><i class="bi bi-truck me-2"></i>Delivery across Kampala, flat fee at checkout</li>
          <li><i class="bi bi-cash-coin me-2"></i>Cash on delivery (demo checkout)</li></ul>
      </div></div>`;
  document.title = `${p.name} | Pearl Market`;
  if (!p.in_stock) return;

  const qty = document.getElementById('qty');
  const clamp = () => { qty.value = Math.min(max, Math.max(1, parseInt(qty.value, 10) || 1)); };
  document.getElementById('minus').addEventListener('click', () => { qty.value = Number(qty.value) - 1; clamp(); });
  document.getElementById('plus').addEventListener('click', () => { qty.value = Number(qty.value) + 1; clamp(); });
  qty.addEventListener('change', clamp);

  document.getElementById('add').addEventListener('click', async (e) => {
    if (!state.user) { location.href = `/login.html?next=${encodeURIComponent(location.pathname + location.search)}`; return; }
    clamp();
    try {
      await withLoading(e.currentTarget, () => api('/cart/items', { method: 'POST', body: { product_id: p.id, quantity: Number(qty.value) } }));
      await refreshCartCount();
      toast(`${p.name} added to your cart`);
    } catch (err) { toast(err.message, 'error'); }
  });
}

(async () => {
  await ready;
  const id = Number(query().id);
  if (!Number.isInteger(id) || id < 1) { pdp.innerHTML = emptyState('question-circle', 'Product not found', '', '<a class="btn btn-primary" href="/products.html">Back to shop</a>'); return; }
  try {
    const { product, related } = await api(`/products/${id}`);
    render(product);
    if (related.length) {
      document.getElementById('related').innerHTML = related.map(productCard).join('');
      document.getElementById('related-section').classList.remove('d-none');
    }
  } catch (err) {
    pdp.innerHTML = emptyState('question-circle', err.status === 404 ? 'Product not found' : 'Could not load product', err.status === 404 ? 'It may have been removed.' : err.message,
      '<a class="btn btn-primary" href="/products.html">Back to shop</a>');
  }
})();
