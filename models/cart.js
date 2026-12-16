const pool = require('../config/db');

const getOrCreateCartId = async (userId) => {
  await pool.query('INSERT IGNORE INTO carts (user_id) VALUES (?)', [userId]);
  const [[cart]] = await pool.query('SELECT id FROM carts WHERE user_id = ?', [userId]);
  return cart.id;
};

const getItems = async (userId) => {
  const [rows] = await pool.query(
    `SELECT ci.id, ci.product_id, ci.quantity, p.name, p.price, p.stock, p.image_url,
            (p.is_available = 1 AND p.stock > 0) AS in_stock, (ci.quantity * p.price) AS line_total
     FROM carts c
     JOIN cart_items ci ON ci.cart_id = c.id
     JOIN products p ON p.id = ci.product_id
     WHERE c.user_id = ? ORDER BY ci.id`,
    [userId]
  );
  return rows.map((r) => ({ ...r, in_stock: !!r.in_stock }));
};

const findItemQuantity = async (cartId, productId) => {
  const [rows] = await pool.query('SELECT quantity FROM cart_items WHERE cart_id = ? AND product_id = ?', [cartId, productId]);
  return rows[0] ? rows[0].quantity : 0;
};

// Adds to an existing line or creates it (UNIQUE cart_id+product_id makes this atomic).
const upsertItem = (cartId, productId, quantity) =>
  pool.query(
    `INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?,?,?)
     ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)`,
    [cartId, productId, quantity]
  );

// Joins through carts so a user can only touch their own lines.
const findOwnedItem = async (itemId, userId) => {
  const [rows] = await pool.query(
    `SELECT ci.id, ci.product_id, p.stock, p.is_available
     FROM cart_items ci JOIN carts c ON c.id = ci.cart_id JOIN products p ON p.id = ci.product_id
     WHERE ci.id = ? AND c.user_id = ?`,
    [itemId, userId]
  );
  return rows[0] || null;
};

const setQuantity = (itemId, quantity) => pool.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [quantity, itemId]);
const removeItem = (itemId) => pool.query('DELETE FROM cart_items WHERE id = ?', [itemId]);

module.exports = { getOrCreateCartId, getItems, findItemQuantity, upsertItem, findOwnedItem, setQuantity, removeItem };
