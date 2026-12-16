// Injects the navbar and footer on every page, loads the signed-in user and the cart count,
// and guards admin pages (<body data-admin="true">). Pages do:  const { user } = await ready;
import { api, resetCsrf } from './api.js';
import { esc, toast } from './ui.js';

export const state = { user: null, cartCount: 0 };
const isAdminPage = document.body.dataset.admin === 'true';
const path = location.pathname;
const active = (href) => (path === href || (href !== '/' && path.startsWith(href.replace('.html', ''))) ? 'active' : '');

const brand = (href) => `<a class="brand" href="${href}"><span class="brand-mark"><i class="bi bi-bag-heart-fill"></i></span>Pearl Market</a>`;

function storeHeader() {
  const u = state.user;
  const account = u
    ? `<div class="dropdown">
         <button class="btn btn-outline-primary btn-sm dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">
           <i class="bi bi-person-circle me-1"></i>${esc(u.name.split(' ')[0])}</button>
         <ul class="dropdown-menu dropdown-menu-end">
           <li><a class="dropdown-item" href="/account.html">My account</a></li>
           <li><a class="dropdown-item" href="/account.html#orders">My orders</a></li>
           ${u.role === 'admin' ? '<li><a class="dropdown-item" href="/admin/index.html">Admin dashboard</a></li>' : ''}
           <li><hr class="dropdown-divider"></li>
           <li><button class="dropdown-item js-logout">Log out</button></li>
         </ul></div>`
    : `<a class="btn btn-outline-primary btn-sm" href="/login.html">Log in</a>
       <a class="btn btn-primary btn-sm" href="/register.html">Sign up</a>`;
  return `<header class="site-header"><nav class="navbar navbar-expand-lg py-2"><div class="container">
    ${brand('/')}
    <div class="d-flex align-items-center gap-3 order-lg-3">
      <a class="cart-link text-body fs-5" href="/cart.html" aria-label="Shopping cart">
        <i class="bi bi-cart3"></i><span id="cart-count" class="badge rounded-pill cart-badge d-none">0</span></a>
      <div class="d-none d-sm-flex align-items-center gap-2">${account}</div>
      <button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#nav" aria-controls="nav" aria-label="Toggle menu"><span class="navbar-toggler-icon"></span></button>
    </div>
    <div class="collapse navbar-collapse order-lg-2" id="nav">
      <ul class="navbar-nav me-auto ms-lg-4">
        <li class="nav-item"><a class="nav-link ${active('/')}" href="/">Home</a></li>
        <li class="nav-item"><a class="nav-link ${active('/products.html')}" href="/products.html">Shop</a></li>
      </ul>
      <form class="d-flex my-2 my-lg-0 me-lg-3" role="search" id="header-search">
        <input class="form-control form-control-sm" type="search" name="search" placeholder="Search products" aria-label="Search products" maxlength="100">
        <button class="btn btn-primary btn-sm ms-2" aria-label="Search"><i class="bi bi-search"></i></button>
      </form>
      <div class="d-flex d-sm-none gap-2 pb-2">${account}</div>
    </div></div></nav></header>`;
}

function adminHeader() {
  const link = (href, icon, label) => `<li class="nav-item"><a class="nav-link ${active(href)}" href="${href}"><i class="bi bi-${icon} me-1"></i>${label}</a></li>`;
  return `<header class="admin-bar"><nav class="navbar navbar-expand-lg navbar-dark"><div class="container">
    <a class="navbar-brand fw-bold" href="/admin/index.html"><i class="bi bi-shield-lock me-2"></i>Pearl Market Admin</a>
    <button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#nav" aria-label="Toggle menu"><span class="navbar-toggler-icon"></span></button>
    <div class="collapse navbar-collapse" id="nav">
      <ul class="navbar-nav me-auto">
        ${link('/admin/index.html', 'speedometer2', 'Dashboard')}${link('/admin/products.html', 'box-seam', 'Products')}
        ${link('/admin/categories.html', 'tags', 'Categories')}${link('/admin/orders.html', 'receipt', 'Orders')}
        ${link('/admin/customers.html', 'people', 'Customers')}
      </ul>
      <div class="d-flex align-items-center gap-2">
        <a class="btn btn-outline-light btn-sm" href="/">View store</a>
        <button class="btn btn-light btn-sm js-logout">Log out</button>
      </div></div></div></nav></header>`;
}

const footer = () => `<footer class="site-footer"><div class="container py-5"><div class="row g-4">
  <div class="col-lg-5"><div class="brand text-white mb-2"><span class="brand-mark"><i class="bi bi-bag-heart-fill"></i></span>Pearl Market</div>
    <p class="mb-0">Everyday electronics, home essentials, fashion and Ugandan-made goods, delivered across Kampala.</p></div>
  <div class="col-6 col-lg-3"><h6>Shop</h6><ul class="list-unstyled mb-0">
    <li><a href="/products.html">All products</a></li><li><a href="/cart.html">Cart</a></li><li><a href="/account.html#orders">My orders</a></li></ul></div>
  <div class="col-6 col-lg-4"><h6>Contact</h6><ul class="list-unstyled mb-0">
    <li><i class="bi bi-geo-alt me-2"></i>Kampala, Uganda</li><li><i class="bi bi-telephone me-2"></i>+256 700 000 000</li>
    <li><i class="bi bi-envelope me-2"></i>hello@pearlmarket.example</li></ul></div></div>
  <hr class="border-secondary my-4"><p class="small mb-0">&copy; ${new Date().getFullYear()} Pearl Market. Demonstration store built for the CodeAlpha internship. No real payments are taken.</p>
</div></footer>`;

export async function refreshCartCount() {
  state.cartCount = 0;
  if (state.user && !isAdminPage) {
    try { state.cartCount = (await api('/cart')).count; } catch { /* leave at 0 */ }
  }
  const badge = document.getElementById('cart-count');
  if (badge) { badge.textContent = state.cartCount; badge.classList.toggle('d-none', !state.cartCount); }
}

async function logout() {
  try { await api('/auth/logout', { method: 'POST', body: {} }); resetCsrf(); location.href = '/'; }
  catch (err) { toast(err.message, 'error'); }
}

export const ready = (async () => {
  try { state.user = (await api('/auth/me')).user; } catch { /* treated as logged out */ }

  if (isAdminPage && (!state.user || state.user.role !== 'admin')) {
    location.replace(`/login.html?admin=1&next=${encodeURIComponent(path)}`);
    return new Promise(() => {}); // stop the page script while redirecting
  }

  document.body.insertAdjacentHTML('afterbegin', isAdminPage ? adminHeader() : storeHeader());
  if (!isAdminPage) document.body.insertAdjacentHTML('beforeend', footer());
  document.querySelectorAll('.js-logout').forEach((b) => b.addEventListener('click', logout));
  document.getElementById('header-search')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const term = new FormData(e.target).get('search').trim();
    location.href = `/products.html${term ? `?search=${encodeURIComponent(term)}` : ''}`;
  });
  await refreshCartCount();
  return state;
})();
