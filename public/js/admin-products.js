import { api } from './api.js';
import { ready } from './layout.js';
import { ugx, esc, emptyState, renderPagination, clearFieldErrors, showFormError, withLoading, toast, confirmDialog, productImage } from './ui.js';

const $ = (id) => document.getElementById(id);
const form = $('product-form');
const modal = new window.bootstrap.Modal($('product-modal'));
let page = 1;
let editingId = null;
let categories = [];
const products = new Map();

async function load() {
  try {
    const data = await api(`/products?includeHidden=1&sort=newest&limit=10&page=${page}`);
    products.clear(); data.items.forEach((p) => products.set(p.id, p));
    $('table').innerHTML = data.items.length
      ? `<div class="table-responsive"><table class="table mb-0"><thead><tr><th></th><th>Product</th><th>Price</th><th>Stock</th><th>Status</th><th class="text-end">Actions</th></tr></thead><tbody>
        ${data.items.map((p) => `<tr><td><img class="table-thumb" src="${productImage(p)}" alt=""></td>
          <td><div class="fw-semibold">${esc(p.name)}</div><div class="small text-muted">${esc(p.category_name || 'Uncategorised')}${p.is_featured ? ' &middot; Featured' : ''}</div></td>
          <td>${ugx(p.price)}</td>
          <td>${p.stock === 0 ? '<span class="text-danger fw-semibold">0</span>' : p.stock <= 5 ? `<span class="text-warning fw-semibold">${p.stock}</span>` : p.stock}</td>
          <td>${p.is_available ? '<span class="status status-delivered">Available</span>' : '<span class="status status-cancelled">Hidden</span>'}</td>
          <td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary" data-edit="${p.id}"><i class="bi bi-pencil"></i> Edit</button>
            <button class="btn btn-sm btn-outline-danger" data-delete="${p.id}"><i class="bi bi-trash"></i></button></td></tr>`).join('')}</tbody></table></div>`
      : emptyState('box-seam', 'No products yet', 'Add your first product to get started.');
    renderPagination($('pagination'), data.page, data.pages, (pg) => { page = pg; load(); });
  } catch (err) {
    $('table').innerHTML = emptyState('wifi-off', 'Could not load products', err.message, '<button class="btn btn-outline-primary btn-sm" id="retry">Try again</button>');
    $('retry').addEventListener('click', load);
  }
}

function openForm(product) {
  editingId = product ? product.id : null;
  clearFieldErrors(form);
  form.reset();
  $('product-modal-title').textContent = product ? 'Edit product' : 'Add product';
  form.name.value = product?.name || '';
  form.category_id.value = product?.category_id ?? '';
  form.description.value = product?.description || '';
  form.price.value = product?.price ?? '';
  form.stock.value = product?.stock ?? '';
  form.is_available.checked = product ? product.is_available : true;
  form.is_featured.checked = product ? product.is_featured : false;
  const preview = $('image-preview');
  preview.classList.toggle('d-none', !(product && product.image_url));
  if (product && product.image_url) preview.src = product.image_url;
  modal.show();
}

$('add-product').addEventListener('click', () => openForm(null));
$('table').addEventListener('click', async (e) => {
  const edit = e.target.closest('[data-edit]');
  const del = e.target.closest('[data-delete]');
  if (edit) openForm(products.get(Number(edit.dataset.edit)));
  if (del) {
    const p = products.get(Number(del.dataset.delete));
    if (!(await confirmDialog(`Delete "${p.name}"? Past orders keep their details, but the product will be removed from the store.`))) return;
    try { await api(`/products/${p.id}`, { method: 'DELETE' }); toast('Product deleted'); if (products.size === 1 && page > 1) page -= 1; load(); }
    catch (err) { toast(err.message, 'error'); }
  }
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors(form);
  const body = {
    name: form.name.value, category_id: form.category_id.value, description: form.description.value,
    price: form.price.value, stock: form.stock.value,
    is_available: form.is_available.checked, is_featured: form.is_featured.checked,
  };
  const file = form.image.files[0];
  try {
    await withLoading($('save-product'), async () => {
      const saved = editingId
        ? await api(`/products/${editingId}`, { method: 'PUT', body })
        : await api('/products', { method: 'POST', body });
      if (file) {
        const fd = new FormData();
        fd.append('image', file);
        await api(`/products/${saved.product.id}/image`, { method: 'POST', form: fd });
      }
    });
    modal.hide();
    toast(editingId ? 'Product updated' : 'Product added');
    load();
  } catch (err) { showFormError(form, err); }
});

(async () => {
  await ready;
  try {
    categories = (await api('/categories')).items;
    form.category_id.insertAdjacentHTML('beforeend', categories.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join(''));
  } catch { /* form still works as "Uncategorised" */ }
  load();
})();
