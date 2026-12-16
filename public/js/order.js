import { api } from './api.js';
import { ready, state } from './layout.js';
import { emptyState, esc, ugx, formatDate, statusBadge, query, productImage } from './ui.js';

const root = document.getElementById('order-detail');

(async () => {
  await ready;
  if (!state.user) { location.replace(`/login.html?next=${encodeURIComponent(location.pathname + location.search)}`); return; }
  const { id, placed } = query();
  try {
    const { order: o } = await api(`/orders/${Number(id)}`);
    root.innerHTML = `${placed ? `<div class="alert alert-success d-flex gap-3 align-items-center"><i class="bi bi-check-circle-fill fs-3"></i>
        <div><strong>Thank you! Your order #${o.id} has been placed.</strong><div>We will contact you on ${esc(o.ship_phone)} to arrange delivery. Pay on delivery.</div></div></div>` : ''}
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 class="h2 mb-0">Order #${o.id}</h1>${statusBadge(o.status)}</div>
      <div class="row g-4"><div class="col-lg-8"><div class="panel">
        ${o.items.map((i) => `<div class="d-flex gap-3 align-items-center py-2 border-bottom">
          <img class="table-thumb" src="${productImage(i)}" alt="">
          <div class="flex-fill">${esc(i.product_name)}<div class="small text-muted">${ugx(i.unit_price)} &times; ${i.quantity}</div></div>
          <strong>${ugx(i.line_total)}</strong></div>`).join('')}
        <div class="pt-3"><div class="d-flex justify-content-between"><span>Subtotal</span><span>${ugx(o.subtotal)}</span></div>
          <div class="d-flex justify-content-between"><span>Shipping</span><span>${ugx(o.shipping_cost)}</span></div>
          <div class="d-flex justify-content-between fw-bold fs-5 mt-2"><span>Total</span><span>${ugx(o.total)}</span></div></div></div></div>
        <div class="col-lg-4"><div class="panel"><h2 class="h6">Delivery</h2>
          <p class="mb-1">${esc(o.ship_name)}</p><p class="mb-1">${esc(o.ship_phone)}</p><p class="text-muted">${esc(o.ship_address)}</p>
          <h2 class="h6 mt-3">Placed on</h2><p class="mb-3">${formatDate(o.created_at)}</p>
          <h2 class="h6">Payment</h2><p class="mb-0">Cash on delivery (demo)</p></div>
          <a class="btn btn-outline-primary w-100 mt-3" href="/account.html#orders">All my orders</a></div></div>`;
    document.title = `Order #${o.id} | Pearl Market`;
  } catch (err) {
    root.innerHTML = emptyState('receipt', err.status === 404 ? 'Order not found' : 'Could not load order', err.message, '<a class="btn btn-primary" href="/account.html#orders">My orders</a>');
  }
})();
