const pool = require('../config/db');
const Order = require('../models/order');
const { HttpError } = require('../middleware/errors');
const v = require('../utils/validate');

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
// Orders only move forward, or are cancelled before they ship. delivered/cancelled are final.
const NEXT = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const pageParams = (q, defaultLimit = 10) => {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(q.limit, 10) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
};

exports.dashboard = async (req, res) => {
  const [[counts]] = await pool.query(
    `SELECT (SELECT COUNT(*) FROM products) AS products,
            (SELECT COUNT(*) FROM users WHERE role = 'customer') AS customers,
            (SELECT COUNT(*) FROM orders) AS orders,
            (SELECT COALESCE(SUM(total), 0) FROM orders WHERE status <> 'cancelled') AS sales,
            (SELECT COUNT(*) FROM products WHERE stock <= 5 AND is_available = 1) AS low_stock`
  );
  const [recent] = await pool.query(
    `SELECT o.id, o.status, o.total, o.created_at, u.name AS customer_name
     FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC, o.id DESC LIMIT 5`
  );
  res.json({ ...Object.fromEntries(Object.entries(counts).map(([k, n]) => [k, Number(n)])), recent_orders: recent });
};

exports.listOrders = async (req, res) => {
  const { page, limit, offset } = pageParams(req.query);
  const status = STATUSES.includes(req.query.status) ? req.query.status : null;
  const where = status ? 'WHERE o.status = ?' : '';
  const params = status ? [status] : [];

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM orders o ${where}`, params);
  const [items] = await pool.query(
    `SELECT o.id, o.status, o.total, o.created_at, u.name AS customer_name, u.email AS customer_email
     FROM orders o JOIN users u ON u.id = o.user_id ${where}
     ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
};

exports.getOrder = async (req, res) => {
  const order = await Order.findWithItems(v.toId(req.params.id));
  if (!order) throw new HttpError(404, 'Order not found');
  res.json({ order, allowed_next: NEXT[order.status] });
};

exports.updateOrderStatus = async (req, res) => {
  const id = v.toId(req.params.id);
  const status = req.body.status;
  if (!STATUSES.includes(status)) throw new HttpError(400, 'Invalid status');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[order]] = await conn.query('SELECT id, status FROM orders WHERE id = ? FOR UPDATE', [id || 0]);
    if (!order) throw new HttpError(404, 'Order not found');
    if (!NEXT[order.status].includes(status)) {
      throw new HttpError(409, `An order that is ${order.status} cannot be changed to ${status}`);
    }
    // A cancelled order returns its items to stock.
    if (status === 'cancelled') {
      await conn.query(
        `UPDATE products p JOIN order_items oi ON oi.product_id = p.id
         SET p.stock = p.stock + oi.quantity WHERE oi.order_id = ?`,
        [id]
      );
    }
    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  const order = await Order.findWithItems(id);
  res.json({ order, allowed_next: NEXT[order.status] });
};

exports.listCustomers = async (req, res) => {
  const { page, limit, offset } = pageParams(req.query);
  const search = v.text(req.query.search || '').slice(0, 100);
  const where = search ? "WHERE u.role = 'customer' AND (u.name LIKE ? OR u.email LIKE ?)" : "WHERE u.role = 'customer'";
  const like = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
  const params = search ? [like, like] : [];

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM users u ${where}`, params);
  const [items] = await pool.query(
    `SELECT u.id, u.name, u.email, u.phone, u.created_at,
            COUNT(o.id) AS order_count, COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN o.total END), 0) AS total_spent
     FROM users u LEFT JOIN orders o ON o.user_id = u.id ${where}
     GROUP BY u.id ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  res.json({
    items: items.map((c) => ({ ...c, order_count: Number(c.order_count), total_spent: Number(c.total_spent) })),
    total, page, pages: Math.max(1, Math.ceil(total / limit)),
  });
};

exports.getCustomer = async (req, res) => {
  const id = v.toId(req.params.id);
  const [[customer]] = await pool.query(
    "SELECT id, name, email, phone, address, created_at FROM users WHERE id = ? AND role = 'customer'", [id || 0]
  );
  if (!customer) throw new HttpError(404, 'Customer not found');
  res.json({ customer, orders: await Order.listForUser(id) });
};
