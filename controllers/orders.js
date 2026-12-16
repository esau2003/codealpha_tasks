const pool = require('../config/db');
const Order = require('../models/order');
const { HttpError } = require('../middleware/errors');
const { shippingFor } = require('../utils/money');
const v = require('../utils/validate');

// Places an order. Everything happens in ONE transaction: either the order, its items, the stock
// reductions and the cart clearing all succeed, or none of them do.
exports.create = async (req, res) => {
  const userId = req.session.user.id;
  const shipName = v.text(req.body.ship_name);
  const shipPhone = v.text(req.body.ship_phone);
  const shipAddress = v.text(req.body.ship_address);

  v.assertValid({
    ship_name: v.checkName(shipName),
    ship_phone: v.checkPhone(shipPhone),
    ship_address: shipAddress.length < 5 || shipAddress.length > 255 ? 'Enter your delivery address (5-255 characters)' : null,
  });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // FOR UPDATE locks these product rows until commit, so two shoppers cannot both buy the last item.
    // Ordering by product id keeps lock order consistent and avoids deadlocks.
    const [lines] = await conn.query(
      `SELECT ci.id AS cart_item_id, ci.quantity, p.id AS product_id, p.name, p.price, p.stock, p.is_available
       FROM carts c JOIN cart_items ci ON ci.cart_id = c.id JOIN products p ON p.id = ci.product_id
       WHERE c.user_id = ? ORDER BY p.id FOR UPDATE`,
      [userId]
    );
    if (!lines.length) throw new HttpError(400, 'Your cart is empty');

    const problems = lines
      .filter((l) => !l.is_available || l.stock < l.quantity)
      .map((l) => (!l.is_available || l.stock === 0 ? `${l.name} is no longer available` : `Only ${l.stock} of ${l.name} left (you requested ${l.quantity})`));
    if (problems.length) throw new HttpError(409, 'Some items in your cart are not available in the requested quantity', { items: problems });

    const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
    const shipping = shippingFor(subtotal);

    const [order] = await conn.query(
      `INSERT INTO orders (user_id, subtotal, shipping_cost, total, ship_name, ship_phone, ship_address)
       VALUES (?,?,?,?,?,?,?)`,
      [userId, subtotal, shipping, subtotal + shipping, shipName, shipPhone, shipAddress]
    );

    for (const l of lines) {
      // Name and price are copied so later product edits never change this order.
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, line_total) VALUES (?,?,?,?,?,?)',
        [order.insertId, l.product_id, l.name, l.price, l.quantity, l.price * l.quantity]
      );
      const [upd] = await conn.query('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?', [l.quantity, l.product_id, l.quantity]);
      if (upd.affectedRows !== 1) throw new HttpError(409, `${l.name} just sold out`); // safety net; locks should prevent this
    }

    await conn.query('DELETE FROM cart_items WHERE id IN (?)', [lines.map((l) => l.cart_item_id)]);
    await conn.commit();
    res.status(201).json({ order: await Order.findWithItems(order.insertId) });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

exports.list = async (req, res) => res.json({ items: await Order.listForUser(req.session.user.id) });

// Customers can only open their own orders; anything else is reported as "not found".
exports.get = async (req, res) => {
  const order = await Order.findWithItems(v.toId(req.params.id));
  if (!order || order.user_id !== req.session.user.id) throw new HttpError(404, 'Order not found');
  res.json({ order });
};
