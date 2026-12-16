import { api } from './api.js';
import { ready } from './layout.js';
import { productCard, emptyState, skeletonCards, renderPagination, query, esc } from './ui.js';

const $ = (id) => document.getElementById(id);
const grid = $('grid');
const state = { search: '', category: '', sort: 'newest', page: 1 };
const LIMIT = 12;

function syncUrl() {
  const p = new URLSearchParams();
  if (state.search) p.set('search', state.search);
  if (state.category) p.set('category', state.category);
  if (state.sort !== 'newest') p.set('sort', state.sort);
  if (state.page > 1) p.set('page', state.page);
  history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname);
}

async function load() {
  grid.innerHTML = skeletonCards(8);
  $('results-count').innerHTML = '&nbsp;';
  syncUrl();
  const p = new URLSearchParams({ sort: state.sort, page: state.page, limit: LIMIT });
  if (state.search) p.set('search', state.search);
  if (state.category) p.set('category', state.category);
  try {
    const data = await api(`/products?${p}`);
    $('results-count').textContent = `${data.total} product${data.total === 1 ? '' : 's'} found`;
    grid.innerHTML = data.items.length
      ? data.items.map(productCard).join('')
      : `<div class="col-12">${emptyState('search', 'No products match your search', 'Try a different keyword or clear the filters.',
          '<button class="btn btn-outline-primary btn-sm" id="empty-clear">Clear filters</button>')}</div>`;
    $('empty-clear')?.addEventListener('click', clear);
    renderPagination($('pagination'), data.page, data.pages, (pg) => { state.page = pg; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  } catch (err) {
    grid.innerHTML = `<div class="col-12">${emptyState('wifi-off', 'Could not load products', err.message, '<button class="btn btn-outline-primary btn-sm" id="retry">Try again</button>')}</div>`;
    $('retry').addEventListener('click', load);
  }
}

function clear() {
  Object.assign(state, { search: '', category: '', sort: 'newest', page: 1 });
  $('search').value = ''; $('category').value = ''; $('sort').value = 'newest';
  load();
}

(async () => {
  await ready;
  try {
    const { items } = await api('/categories');
    $('category').insertAdjacentHTML('beforeend', items.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join(''));
  } catch { /* the filter still works without the list */ }

  const q = query();
  state.search = (q.search || '').slice(0, 100);
  state.category = /^\d+$/.test(q.category || '') ? q.category : '';
  state.sort = ['price_asc', 'price_desc', 'name'].includes(q.sort) ? q.sort : 'newest';
  state.page = Math.max(1, parseInt(q.page, 10) || 1);
  $('search').value = state.search; $('category').value = state.category; $('sort').value = state.sort;

  $('filters').addEventListener('submit', (e) => {
    e.preventDefault();
    Object.assign(state, { search: $('search').value.trim(), category: $('category').value, sort: $('sort').value, page: 1 });
    load();
  });
  $('category').addEventListener('change', () => $('filters').requestSubmit());
  $('sort').addEventListener('change', () => $('filters').requestSubmit());
  $('clear-filters').addEventListener('click', clear);
  load();
})();
