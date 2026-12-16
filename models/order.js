const pool = require('../config/db');

// Shared by the customer ("my orders") and admin screens.
const findWithItems = async (orderId) => {
  const [[order]] = await pool.query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email
     FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?`,
    [orderId]
  );
  if (!order) return null;
  const [items] = await pool.query(
    `SELECT oi.id, oi.product_id, oi.product_name, oi.unit_price, oi.quantity, oi.line_total, p.image_url
     FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ? ORDER BY oi.id`,
    [orderId]
  );
  return { ...order, items };
};

const listForUser = async (userId) => {
  const [rows] = await pool.query(
    `SELECT o.id, o.status, o.total, o.created_at, COALESCE(SUM(oi.quantity), 0) AS item_count
     FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.user_id = ? GROUP BY o.id ORDER BY o.created_at DESC, o.id DESC`,
    [userId]
  );
  return rows.map((r) => ({ ...r, item_count: Number(r.item_count) }));
};

module.exports = { findWithItems, listForUser };
