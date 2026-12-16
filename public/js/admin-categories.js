import { api } from './api.js';
import { ready } from './layout.js';
import { esc, emptyState, clearFieldErrors, showFormError, withLoading, toast, confirmDialog } from './ui.js';

const $ = (id) => document.getElementById(id);
const form = $('category-form');
const modal = new window.bootstrap.Modal($('category-modal'));
const categories = new Map();
let editingId = null;

async function load() {
  try {
    const { items } = await api('/categories');
    categories.clear(); items.forEach((c) => categories.set(c.id, c));
    $('table').innerHTML = items.length
      ? `<div class="table-responsive"><table class="table mb-0"><thead><tr><th>Name</th><th>Description</th><th>Products</th><th class="text-end">Actions</th></tr></thead><tbody>
        ${items.map((c) => `<tr><td class="fw-semibold">${esc(c.name)}</td><td class="text-muted">${esc(c.description || '')}</td><td>${c.product_count}</td>
          <td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary" data-edit="${c.id}"><i class="bi bi-pencil"></i> Edit</button>
          <button class="btn btn-sm btn-outline-danger" data-delete="${c.id}"><i class="bi bi-trash"></i></button></td></tr>`).join('')}</tbody></table></div>`
      : emptyState('tags', 'No categories yet', 'Create a category to organise your products.');
  } catch (err) {
    $('table').innerHTML = emptyState('wifi-off', 'Could not load categories', err.message, '<button class="btn btn-outline-primary btn-sm" id="retry">Try again</button>');
    $('retry').addEventListener('click', load);
  }
}

function openForm(category) {
  editingId = category ? category.id : null;
  clearFieldErrors(form); form.reset();
  $('category-modal-title').textContent = category ? 'Edit category' : 'Add category';
  form.name.value = category?.name || ''; form.description.value = category?.description || '';
  modal.show();
}

$('add-category').addEventListener('click', () => openForm(null));
$('table').addEventListener('click', async (e) => {
  const edit = e.target.closest('[data-edit]');
  const del = e.target.closest('[data-delete]');
  if (edit) openForm(categories.get(Number(edit.dataset.edit)));
  if (del) {
    const c = categories.get(Number(del.dataset.delete));
    if (!(await confirmDialog(`Delete the "${c.name}" category? Its products are kept and become uncategorised.`))) return;
    try { await api(`/categories/${c.id}`, { method: 'DELETE' }); toast('Category deleted'); load(); }
    catch (err) { toast(err.message, 'error'); }
  }
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors(form);
  const body = { name: form.name.value, description: form.description.value };
  try {
    await withLoading(form.querySelector('button[type=submit]'), () =>
      editingId ? api(`/categories/${editingId}`, { method: 'PUT', body }) : api('/categories', { method: 'POST', body }));
    modal.hide(); toast(editingId ? 'Category updated' : 'Category added'); load();
  } catch (err) { showFormError(form, err); }
});

ready.then(load);
