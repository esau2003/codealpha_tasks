import { api } from './api.js';
import { ready } from './layout.js';
import { ugx, esc, formatDate, statusBadge, emptyState, renderPagination, toast, query, withLoading } from './ui.js';

const $ = (id) => document.getElementById(id);
const modal = new window.bootstrap.Modal($('order-modal'));
let page = 1;

async function load() {
  const p = new URLSearchParams({ page, limit: 10 });
  if ($('status-filter').value) p.set('status', $('status-filter').value);
  try {
    const data = await api(`/admin/orders?${p}`);
    $('table').innerHTML = data.items.length
      ? `<div class="table-responsive"><table class="table mb-0"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>
        ${data.items.map((o) => `<tr><td>#${o.id}</td><td>${esc(o.customer_name)}<div class="small text-muted">${esc(o.customer_email)}</div></td><td>${formatDate(o.created_at)}</td>
          <td>${ugx(o.total)}</td><td>${statusBadge(o.status)}</td><td class="text-end"><button class="btn btn-sm btn-outline-primary" data-open="${o.id}">View</button></td></tr>`).join('')}</tbody></table></div>`
      : emptyState('receipt', 'No orders found', $('status-filter').value ? 'No orders have this status.' : 'Orders will appear here.');
    renderPagination($('pagination'), data.page, data.pages, (pg) => { page = pg; load(); });
  } catch (err) {
    $('table').innerHTML = emptyState('wifi-off', 'Could not load orders', err.message, '<button class="btn btn-outline-primary btn-sm" id="retry">Try again</button>');
    $('retry').addEventListener('click', load);
  }
}

async function openOrder(id) {
  $('order-body').innerHTML = '<div class="skeleton skeleton-card"></div>';
  modal.show();
  try {
    const { order: o, allowed_next: next } = await api(`/admin/orders/${id}`);
    $('order-modal-title').textContent = `Order #${o.id}`;
    $('order-body').innerHTML = `<div class="d-flex justify-content-between align-items-center mb-3"><div>${statusBadge(o.status)}<span class="text-muted ms-2">${formatDate(o.created_at)}</span></div></div>
      <div class="row g-3 mb-3"><div class="col-md-6"><div class="small text-muted">Customer</div>${esc(o.customer_name)}<br>${esc(o.customer_email)}</div>
        <div class="col-md-6"><div class="small text-muted">Deliver to</div>${esc(o.ship_name)}, ${esc(o.ship_phone)}<br>${esc(o.ship_address)}</div></div>
      <table class="table table-sm"><thead><tr><th>Item</th><th class="text-end">Price</th><th class="text-end">Qty</th><th class="text-end">Total</th></tr></thead><tbody>
        ${o.items.map((i) => `<tr><td>${esc(i.product_name)}</td><td class="text-end">${ugx(i.unit_price)}</td><td class="text-end">${i.quantity}</td><td class="text-end">${ugx(i.line_total)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td colspan="3" class="text-end">Shipping</td><td class="text-end">${ugx(o.shipping_cost)}</td></tr>
        <tr class="fw-bold"><td colspan="3" class="text-end">Total</td><td class="text-end">${ugx(o.total)}</td></tr></tfoot></table>
      ${next.length ? `<div class="border-top pt-3"><label class="form-label fw-semibold" for="new-status">Update status</label>
        <div class="d-flex gap-2"><select class="form-select" id="new-status">${next.map((s) => `<option value="${s}">${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}</select>
        <button class="btn btn-primary" id="update-status">Update</button></div>
        <div class="form-text">Cancelling an order returns its items to stock.</div></div>`
        : `<div class="alert alert-secondary mb-0">This order is ${esc(o.status)} and its status can no longer be changed.</div>`}`;
    $('update-status')?.addEventListener('click', async (e) => {
      try {
        await withLoading(e.currentTarget, () => api(`/admin/orders/${id}/status`, { method: 'PUT', body: { status: $('new-status').value } }));
        toast(`Order #${id} updated`); await openOrder(id); load();
      } catch (err) { toast(err.message, 'error'); }
    });
  } catch (err) { $('order-body').innerHTML = emptyState('receipt', 'Could not load order', err.message); }
}

$('table').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openOrder(b.dataset.open); });
$('status-filter').addEventListener('change', () => { page = 1; load(); });

(async () => {
  await ready;
  await load();
  const open = Number(query().open);
  if (Number.isInteger(open) && open > 0) openOrder(open);
})();
