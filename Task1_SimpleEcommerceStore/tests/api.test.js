// API integration tests. Requirements: MySQL running with the schema + seed loaded (npm run db:setup).
// Run with: npm test
process.env.AUTH_RATE_LIMIT = '1000'; // do not trip the login limiter during tests
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const pool = require('../config/db');
const app = require('../server');

let server;
let base;

// Minimal HTTP client that keeps the session cookie and CSRF token like a browser would.
class Client {
  constructor() { this.cookie = ''; this.csrf = null; }
  async request(method, path, body) {
    if (method !== 'GET' && !this.csrf) await this.refreshCsrf();
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(this.cookie ? { Cookie: this.cookie } : {}),
        ...(method !== 'GET' && this.csrf ? { 'X-CSRF-Token': this.csrf } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.getSetCookie?.() || [];
    if (set.length) this.cookie = set.map((c) => c.split(';')[0]).join('; ');
    let data = null;
    try { data = await res.json(); } catch { /* no body */ }
    return { status: res.status, data };
  }
  async refreshCsrf() { this.csrf = (await this.request('GET', '/api/csrf-token')).data.csrfToken; }
  get(p) { return this.request('GET', p); }
  post(p, b = {}) { return this.request('POST', p, b); }
  put(p, b = {}) { return this.request('PUT', p, b); }
  del(p) { return this.request('DELETE', p, {}); }
}

const uniqueEmail = () => `test_${crypto.randomBytes(4).toString('hex')}@example.com`;
const SHIP = { ship_name: 'Test Buyer', ship_phone: '0772123456', ship_address: 'Plot 1, Kampala Road' };

async function registered() {
  const c = new Client();
  const email = uniqueEmail();
  const res = await c.post('/api/auth/register', { name: 'Test User', email, password: 'Passw0rd1' });
  assert.equal(res.status, 201);
  return { c, email };
}
async function admin() {
  const c = new Client();
  assert.equal((await c.post('/api/auth/login', { email: 'admin@shop.test', password: 'Admin@12345' })).status, 200);
  return c;
}
// Creates a throwaway product so tests never depend on (or alter) the seed stock levels.
async function makeProduct(adminClient, stock = 5, price = 10000) {
  const res = await adminClient.post('/api/products', { name: `Test item ${crypto.randomBytes(3).toString('hex')}`, description: 'Test product', price, stock, category_id: 1 });
  assert.equal(res.status, 201);
  return res.data.product;
}

before(async () => {
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  await pool.query("DELETE FROM orders WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'test\\_%@example.com')");
  await pool.query("DELETE FROM users WHERE email LIKE 'test\\_%@example.com'");
  await pool.query("DELETE FROM products WHERE name LIKE 'Test item %'");
  server.close();
  await pool.end();
});

// ---------------------------------------------------------------- Database
test('database connectivity', async () => {
  const res = await new Client().get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.data.database, 'connected');
});

// ---------------------------------------------------------------- Authentication
test('registration stores a bcrypt hash, never the plain password', async () => {
  const { email } = await registered();
  const [[row]] = await pool.query('SELECT password_hash FROM users WHERE email = ?', [email]);
  assert.match(row.password_hash, /^\$2[aby]\$/);
  assert.notEqual(row.password_hash, 'Passw0rd1');
});

test('registration rejects invalid input', async () => {
  const c = new Client();
  const res = await c.post('/api/auth/register', { name: 'A', email: 'bad', password: 'short' });
  assert.equal(res.status, 400);
  assert.ok(res.data.details.name && res.data.details.email && res.data.details.password);
});

test('duplicate email registration is rejected (case-insensitive)', async () => {
  const { email } = await registered();
  const res = await new Client().post('/api/auth/register', { name: 'Other', email: email.toUpperCase(), password: 'Passw0rd1' });
  assert.equal(res.status, 409);
});

test('login, session, logout', async () => {
  const { email } = await registered();
  const c = new Client();
  assert.equal((await c.get('/api/auth/me')).data.user, null);
  assert.equal((await c.post('/api/auth/login', { email, password: 'Passw0rd1' })).status, 200);
  assert.equal((await c.get('/api/auth/me')).data.user.email, email);
  assert.equal((await c.post('/api/auth/logout')).status, 200);
  c.csrf = null;
  assert.equal((await c.get('/api/auth/me')).data.user, null);
});

test('invalid login attempts give one generic message', async () => {
  const { email } = await registered();
  const wrongPassword = await new Client().post('/api/auth/login', { email, password: 'Wrong1234' });
  const unknownEmail = await new Client().post('/api/auth/login', { email: uniqueEmail(), password: 'Wrong1234' });
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownEmail.status, 401);
  assert.equal(wrongPassword.data.error, unknownEmail.data.error);
});

test('state-changing requests without a CSRF token are rejected', async () => {
  const res = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(res.status, 403);
});

// ---------------------------------------------------------------- Products
test('product listing, pagination, search, filter and sort', async () => {
  const c = new Client();
  const all = (await c.get('/api/products?limit=48')).data;
  assert.ok(all.total >= 16);
  const page = (await c.get('/api/products?limit=5&page=2')).data;
  assert.equal(page.items.length, 5);
  assert.equal(page.page, 2);
  const search = (await c.get('/api/products?search=coffee')).data;
  assert.ok(search.items.length >= 1 && search.items.every((p) => /coffee/i.test(p.name + p.description)));
  const cat = (await c.get('/api/products?category=4&limit=48')).data;
  assert.ok(cat.items.length >= 1 && cat.items.every((p) => p.category_id === 4));
  const asc = (await c.get('/api/products?sort=price_asc&limit=48')).data.items.map((p) => p.price);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  assert.equal((await c.get('/api/products?search=zzzzqqqq')).data.total, 0);
});

test('product detail returns related items; unknown id is 404', async () => {
  const c = new Client();
  const res = await c.get('/api/products/13');
  assert.equal(res.status, 200);
  assert.ok(res.data.related.length > 0);
  assert.equal((await c.get('/api/products/999999')).status, 404);
  assert.equal((await c.get('/api/products/abc')).status, 404);
});

// ---------------------------------------------------------------- Authorization
test('admin endpoints reject guests (401) and customers (403)', async () => {
  const guest = new Client();
  const { c: customer } = await registered();
  for (const path of ['/api/admin/dashboard', '/api/admin/orders', '/api/admin/customers']) {
    assert.equal((await guest.get(path)).status, 401, path);
    assert.equal((await customer.get(path)).status, 403, path);
  }
  assert.equal((await customer.post('/api/products', { name: 'Hack', description: 'x', price: 1, stock: 1 })).status, 403);
  assert.equal((await customer.put('/api/admin/orders/1/status', { status: 'shipped' })).status, 403);
});

test('admin can create, update and delete a product', async () => {
  const a = await admin();
  const p = await makeProduct(a);
  const upd = await a.put(`/api/products/${p.id}`, { name: p.name, description: 'Updated', price: 12345, stock: 9, category_id: 1 });
  assert.equal(upd.status, 200);
  assert.equal(upd.data.product.price, 12345);
  assert.equal((await a.del(`/api/products/${p.id}`)).status, 200);
  assert.equal((await a.get(`/api/products/${p.id}`)).status, 404);
});

test('product validation rejects bad price and stock', async () => {
  const a = await admin();
  const res = await a.post('/api/products', { name: 'X', description: '', price: -5, stock: 1.5 });
  assert.equal(res.status, 400);
  assert.ok(res.data.details.price && res.data.details.stock);
});

// ---------------------------------------------------------------- Cart
test('cart requires login', async () => {
  assert.equal((await new Client().get('/api/cart')).status, 401);
});

test('cart add, merge, update, remove and totals', async () => {
  const a = await admin();
  const p = await makeProduct(a, 10, 20000);
  const { c } = await registered();
  let cart = (await c.post('/api/cart/items', { product_id: p.id, quantity: 2 })).data;
  assert.equal(cart.subtotal, 40000);
  cart = (await c.post('/api/cart/items', { product_id: p.id, quantity: 1 })).data; // merges
  assert.equal(cart.items.length, 1);
  assert.equal(cart.items[0].quantity, 3);
  assert.equal(cart.total, 60000 + cart.shipping);
  const itemId = cart.items[0].id;
  assert.equal((await c.put(`/api/cart/items/${itemId}`, { quantity: 5 })).data.subtotal, 100000);
  assert.equal((await c.del(`/api/cart/items/${itemId}`)).data.items.length, 0);
});

test('cart quantity validation and stock limits', async () => {
  const a = await admin();
  const p = await makeProduct(a, 3);
  const { c } = await registered();
  assert.equal((await c.post('/api/cart/items', { product_id: p.id, quantity: 0 })).status, 400);
  assert.equal((await c.post('/api/cart/items', { product_id: p.id, quantity: 1.5 })).status, 400);
  assert.equal((await c.post('/api/cart/items', { product_id: p.id, quantity: 4 })).status, 409);
  assert.equal((await c.post('/api/cart/items', { product_id: 999999, quantity: 1 })).status, 404);
});

test("a customer cannot modify another customer's cart", async () => {
  const a = await admin();
  const p = await makeProduct(a);
  const { c: owner } = await registered();
  const { c: other } = await registered();
  const itemId = (await owner.post('/api/cart/items', { product_id: p.id, quantity: 1 })).data.items[0].id;
  assert.equal((await other.put(`/api/cart/items/${itemId}`, { quantity: 2 })).status, 404);
  assert.equal((await other.del(`/api/cart/items/${itemId}`)).status, 404);
});

// ---------------------------------------------------------------- Checkout and orders
test('checkout creates order, snapshots prices, reduces stock and clears the cart', async () => {
  const a = await admin();
  const p = await makeProduct(a, 5, 15000);
  const { c } = await registered();
  await c.post('/api/cart/items', { product_id: p.id, quantity: 2 });
  const res = await c.post('/api/orders', SHIP);
  assert.equal(res.status, 201);
  const order = res.data.order;
  assert.equal(order.status, 'pending');
  assert.equal(order.subtotal, 30000);
  assert.equal(order.total, 30000 + order.shipping_cost);
  assert.equal(order.items[0].unit_price, 15000);

  const [[{ stock }]] = await pool.query('SELECT stock FROM products WHERE id = ?', [p.id]);
  assert.equal(stock, 3);
  assert.equal((await c.get('/api/cart')).data.items.length, 0);

  // Editing the product afterwards must not change the past order.
  await a.put(`/api/products/${p.id}`, { name: 'Renamed', description: 'x', price: 99999, stock: 3, category_id: 1 });
  const again = (await c.get(`/api/orders/${order.id}`)).data.order;
  assert.equal(again.items[0].unit_price, 15000);
  assert.match(again.items[0].product_name, /^Test item/);
});

test('checkout with an empty cart or invalid details is rejected', async () => {
  const { c } = await registered();
  assert.equal((await c.post('/api/orders', SHIP)).status, 400);
  const a = await admin();
  const p = await makeProduct(a);
  await c.post('/api/cart/items', { product_id: p.id, quantity: 1 });
  const bad = await c.post('/api/orders', { ship_name: 'A', ship_phone: 'abc', ship_address: 'x' });
  assert.equal(bad.status, 400);
  assert.ok(bad.data.details.ship_phone);
});

test('insufficient stock at checkout fails and changes nothing (rollback)', async () => {
  const a = await admin();
  const p = await makeProduct(a, 5);
  const { c, email } = await registered();
  await c.post('/api/cart/items', { product_id: p.id, quantity: 4 });
  await pool.query('UPDATE products SET stock = 2 WHERE id = ?', [p.id]); // someone else bought stock meanwhile
  const res = await c.post('/api/orders', SHIP);
  assert.equal(res.status, 409);
  const [[{ stock }]] = await pool.query('SELECT stock FROM products WHERE id = ?', [p.id]);
  assert.equal(stock, 2);
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM orders o JOIN users u ON u.id = o.user_id WHERE u.email = ?', [email]);
  assert.equal(n, 0);
  assert.equal((await c.get('/api/cart')).data.items.length, 1); // cart untouched so the user can adjust
});

test('two buyers racing for the last unit: exactly one succeeds', async () => {
  const a = await admin();
  const p = await makeProduct(a, 1);
  const { c: c1 } = await registered();
  const { c: c2 } = await registered();
  await c1.post('/api/cart/items', { product_id: p.id, quantity: 1 });
  await c2.post('/api/cart/items', { product_id: p.id, quantity: 1 });
  const results = await Promise.all([c1.post('/api/orders', SHIP), c2.post('/api/orders', SHIP)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  const [[{ stock }]] = await pool.query('SELECT stock FROM products WHERE id = ?', [p.id]);
  assert.equal(stock, 0);
});

test('order history is private to its owner', async () => {
  const a = await admin();
  const p = await makeProduct(a);
  const { c: owner } = await registered();
  const { c: other } = await registered();
  await owner.post('/api/cart/items', { product_id: p.id, quantity: 1 });
  const order = (await owner.post('/api/orders', SHIP)).data.order;
  assert.equal((await owner.get('/api/orders')).data.items.length, 1);
  assert.equal((await owner.get(`/api/orders/${order.id}`)).status, 200);
  assert.equal((await other.get(`/api/orders/${order.id}`)).status, 404);
  assert.equal((await other.get('/api/orders')).data.items.length, 0);
});

// ---------------------------------------------------------------- Admin order management
test('admin order status flow, final states, and cancel restocks', async () => {
  const a = await admin();
  const p = await makeProduct(a, 5);
  const { c } = await registered();
  await c.post('/api/cart/items', { product_id: p.id, quantity: 2 });
  const id = (await c.post('/api/orders', SHIP)).data.order.id;

  assert.equal((await a.put(`/api/admin/orders/${id}/status`, { status: 'delivered' })).status, 409); // cannot skip
  assert.equal((await a.put(`/api/admin/orders/${id}/status`, { status: 'bogus' })).status, 400);
  assert.equal((await a.put(`/api/admin/orders/${id}/status`, { status: 'processing' })).data.order.status, 'processing');
  assert.ok((await a.get('/api/admin/orders?status=processing')).data.items.some((o) => o.id === id));

  const cancel = await a.put(`/api/admin/orders/${id}/status`, { status: 'cancelled' });
  assert.equal(cancel.data.order.status, 'cancelled');
  const [[{ stock }]] = await pool.query('SELECT stock FROM products WHERE id = ?', [p.id]);
  assert.equal(stock, 5); // returned to stock
  assert.equal((await a.put(`/api/admin/orders/${id}/status`, { status: 'processing' })).status, 409);
});

test('admin dashboard and customer endpoints', async () => {
  const a = await admin();
  const d = (await a.get('/api/admin/dashboard')).data;
  for (const k of ['products', 'customers', 'orders', 'sales']) assert.equal(typeof d[k], 'number', k);
  assert.ok(Array.isArray(d.recent_orders));
  const list = (await a.get('/api/admin/customers?search=grace')).data;
  assert.ok(list.items.some((u) => u.email === 'customer@shop.test'));
  const detail = await a.get(`/api/admin/customers/${list.items[0].id}`);
  assert.equal(detail.status, 200);
  assert.ok(Array.isArray(detail.data.orders));
});
