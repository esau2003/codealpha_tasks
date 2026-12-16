import { api } from './api.js';
import { ready, state } from './layout.js';
import { emptyState, ugx, formatDate, statusBadge, clearFieldErrors, showFormError, withLoading, toast } from './ui.js';

const form = document.getElementById('profile-form');
const list = document.getElementById('orders-list');

async function loadOrders() {
  try {
    const { items } = await api('/orders');
    list.innerHTML = items.length
      ? `<div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>
          ${items.map((o) => `<tr><td>#${o.id}</td><td>${formatDate(o.created_at)}</td><td>${o.item_count}</td><td>${ugx(o.total)}</td><td>${statusBadge(o.status)}</td>
            <td class="text-end"><a class="btn btn-sm btn-outline-primary" href="/order.html?id=${o.id}">View</a></td></tr>`).join('')}</tbody></table></div>`
      : emptyState('receipt', 'No orders yet', 'When you place an order it will appear here.', '<a class="btn btn-primary" href="/products.html">Start shopping</a>');
  } catch (err) {
    list.innerHTML = emptyState('wifi-off', 'Could not load orders', err.message, '<button class="btn btn-outline-primary btn-sm" id="retry">Try again</button>');
    document.getElementById('retry').addEventListener('click', loadOrders);
  }
}

(async () => {
  await ready;
  if (!state.user) { location.replace('/login.html?next=/account.html'); return; }
  try {
    const { user } = await api('/auth/me');
    form.name.value = user.name; form.email.value = user.email; form.phone.value = user.phone || ''; form.address.value = user.address || '';
  } catch (err) { toast(err.message, 'error'); }
  await loadOrders();
  if (location.hash === '#orders') document.getElementById('orders').scrollIntoView();
})();

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors(form);
  try {
    await withLoading(form.querySelector('button[type=submit]'),
      () => api('/auth/profile', { method: 'PUT', body: { name: form.name.value, phone: form.phone.value, address: form.address.value } }));
    toast('Profile updated');
  } catch (err) { showFormError(form, err); }
});
