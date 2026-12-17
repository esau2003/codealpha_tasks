import { api } from './api.js';
import { ready } from './layout.js';
import { ugx, esc, formatDate, statusBadge, emptyState, renderPagination } from './ui.js';

const $ = (id) => document.getElementById(id);
const modal = new window.bootstrap.Modal($('customer-modal'));
let page = 1;

async function load() {
  const p = new URLSearchParams({ page, limit: 10 });
  const term = $('search').value.trim();
  if (term) p.set('search', term);
  try {
    const data = await api(`/admin/customers?${p}`);
    $('table').innerHTML = data.items.length
      ? `<div class="table-responsive"><table class="table mb-0"><thead><tr><th>Customer</th><th>Phone</th><th>Joined</th><th>Orders</th><th>Total spent</th><th></th></tr></thead><tbody>
        ${data.items.map((c) => `<tr><td class="fw-semibold">${esc(c.name)}<div class="small text-muted fw-normal">${esc(c.email)}</div></td><td>${esc(c.phone || '-')}</td>
          <td>${formatDate(c.created_at)}</td><td>${c.order_count}</td><td>${ugx(c.total_spent)}</td>
          <td class="text-end"><button class="btn btn-sm btn-outline-primary" data-open="${c.id}">View</button></td></tr>`).join('')}</tbody></table></div>`
      : emptyState('people', 'No customers found', term ? 'Try a different search.' : 'Registered customers will appear here.');
    renderPagination($('pagination'), data.page, data.pages, (pg) => { page = pg; load(); });
  } catch (err) {
    $('table').innerHTML = emptyState('wifi-off', 'Could not load customers', err.message, '<button class="btn btn-outline-primary btn-sm" id="retry">Try again</button>');
    $('retry').addEventListener('click', load);
  }
}

async function openCustomer(id) {
  $('customer-body').innerHTML = '<div class="skeleton skeleton-card"></div>';
  modal.show();
  try {
    const { customer: c, orders } = await api(`/admin/customers/${id}`);
    $('customer-modal-title').textContent = c.name;
    $('customer-body').innerHTML = `<div class="row g-3 mb-3"><div class="col-md-6"><div class="small text-muted">Email</div>${esc(c.email)}</div>
      <div class="col-md-6"><div class="small text-muted">Phone</div>${esc(c.phone || '-')}</div>
      <div class="col-12"><div class="small text-muted">Address</div>${esc(c.address || '-')}</div></div>
      <h3 class="h6">Order history</h3>
      ${orders.length ? `<table class="table table-sm"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>
        ${orders.map((o) => `<tr><td><a href="/admin/orders.html?open=${o.id}">#${o.id}</a></td><td>${formatDate(o.created_at)}</td><td>${o.item_count}</td><td>${ugx(o.total)}</td><td>${statusBadge(o.status)}</td></tr>`).join('')}</tbody></table>`
        : '<p class="text-muted">This customer has not placed any orders.</p>'}`;
  } catch (err) { $('customer-body').innerHTML = emptyState('person-x', 'Could not load customer', err.message); }
}

$('table').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openCustomer(b.dataset.open); });
$('search-form').addEventListener('submit', (e) => { e.preventDefault(); page = 1; load(); });
ready.then(load);
