import { api } from './api.js';
import { ready } from './layout.js';
import { productCard, emptyState, skeletonCards, esc } from './ui.js';

const CATEGORY_IMAGES = {
  electronics: '/images/categories/electronics.svg',
  'home-kitchen': '/images/categories/home-kitchen.svg',
  fashion: '/images/categories/fashion.svg',
  'uganda-made': '/images/categories/uganda-made.svg'
};

const featured = document.getElementById('featured');
const arrivals = document.getElementById('new-arrivals');
const categories = document.getElementById('categories');

async function section(el, url) {
  el.innerHTML = skeletonCards(4);
  try {
    const { items } = await api(url);
    el.innerHTML = items.length ? items.map(productCard).join('') : `<div class="col-12">${emptyState('box-seam', 'No products yet', 'Check back soon.')}</div>`;
  } catch (err) {
    el.innerHTML = `<div class="col-12">${emptyState('wifi-off', 'Could not load products', err.message, '<button class="btn btn-outline-primary btn-sm retry">Try again</button>')}</div>`;
    el.querySelector('.retry').addEventListener('click', () => section(el, url));
  }
}

(async () => {
  await ready;
  try {
    const { items } = await api('/categories');
    categories.innerHTML = items.map((c) => `<div class="col-6 col-md-3"><a class="category-tile" href="/products.html?category=${c.id}">
      <img class="category-image" src="${CATEGORY_IMAGES[c.slug] || '/images/favicon.svg'}" alt="${esc(c.name)}" loading="lazy">
      <div class="fw-semibold mt-2">${esc(c.name)}</div>
      <div class="small text-muted">${c.product_count} products</div></a></div>`).join('');
  } catch { categories.innerHTML = ''; }
  section(featured, '/products?featured=1&limit=4');
  section(arrivals, '/products?sort=newest&limit=4');
})();
