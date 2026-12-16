import { api } from './api.js';
import { ready } from './layout.js';
import { ugx, esc, formatDate, statusBadge, emptyState } from './ui.js';

const stat = (icon, label, value) => `<div class="col-6 col-lg-3"><div class="stat-card"><i class="bi bi-${icon}"></i><div class="label mt-2">${label}</div><div class="value">${value}</div></div></div>`;

(async () => {
  await ready;
  try {
    const d = await api('/admin/dashboard');
    document.getElementById('stats').innerHTML =
      stat('box-seam', 'Total products', d.products) + stat('people', 'Customers', d.customers) +
      stat('receipt', 'Total orders', d.orders) + stat('cash-stack', 'Sales (excl. cancelled)', ugx(d.sales)) +
      (d.low_stock ? `<div class="col-12"><div class="alert alert-warning mb-0"><i class="bi bi-exclamation-triangle me-2"></i>${d.low_stock} available product${d.low_stock === 1 ? ' is' : 's are'} low on stock (5 or fewer). <a href="/admin/products.html">Review products</a></div></div>` : '');
    document.getElementById('recent').innerHTML = d.recent_orders.length
      ? `<div class="table-responsive"><table class="table mb-0"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th></tr></thead><tbody>
        ${d.recent_orders.map((o) => `<tr><td><a href="/admin/orders.html?open=${o.id}">#${o.id}</a></td><td>${esc(o.customer_name)}</td><td>${formatDate(o.created_at)}</td><td>${ugx(o.total)}</td><td>${statusBadge(o.status)}</td></tr>`).join('')}</tbody></table></div>`
      : emptyState('receipt', 'No orders yet', 'Orders will appear here as customers check out.');
  } catch (err) {
    document.getElementById('stats').innerHTML = `<div class="col-12">${emptyState('wifi-off', 'Could not load dashboard', err.message)}</div>`;
  }
})();
