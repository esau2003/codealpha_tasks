const Cart = require('../models/cart');
const Product = require('../models/product');
const { HttpError } = require('../middleware/errors');
const { shippingFor } = require('../utils/money');
const v = require('../utils/validate');

const MAX_PER_LINE = 99;

const parseQuantity = (value) => {
  const q = Number(value);
  if (!Number.isInteger(q) || q < 1 || q > MAX_PER_LINE) throw new HttpError(400, `Quantity must be between 1 and ${MAX_PER_LINE}`);
  return q;
};

const cartPayload = async (userId) => {
  const items = await Cart.getItems(userId);
  const subtotal = items.reduce((sum, i) => sum + i.line_total, 0);
  const shipping = shippingFor(subtotal);
  return { items, count: items.reduce((n, i) => n + i.quantity, 0), subtotal, shipping, total: subtotal + shipping };
};

exports.get = async (req, res) => res.json(await cartPayload(req.session.user.id));

exports.add = async (req, res) => {
  const productId = v.toId(req.body.product_id);
  const quantity = parseQuantity(req.body.quantity ?? 1);
  const product = productId && (await Product.findById(productId));
  if (!product || !product.is_available) throw new HttpError(404, 'Product not found');
  if (product.stock < 1) throw new HttpError(409, `${product.name} is out of stock`);

  const userId = req.session.user.id;
  const cartId = await Cart.getOrCreateCartId(userId);
  const newQty = (await Cart.findItemQuantity(cartId, productId)) + quantity;
  if (newQty > product.stock) {
    throw new HttpError(409, `Only ${product.stock} of ${product.name} in stock (you already have ${newQty - quantity} in your cart)`);
  }
  await Cart.upsertItem(cartId, productId, newQty);
  res.status(201).json(await cartPayload(userId));
};

exports.update = async (req, res) => {
  const userId = req.session.user.id;
  const item = await Cart.findOwnedItem(v.toId(req.params.id), userId);
  if (!item) throw new HttpError(404, 'Cart item not found');
  const quantity = parseQuantity(req.body.quantity);
  if (!item.is_available || quantity > item.stock) throw new HttpError(409, `Only ${item.stock} left in stock`);
  await Cart.setQuantity(item.id, quantity);
  res.json(await cartPayload(userId));
};

exports.remove = async (req, res) => {
  const userId = req.session.user.id;
  const item = await Cart.findOwnedItem(v.toId(req.params.id), userId);
  if (!item) throw new HttpError(404, 'Cart item not found');
  await Cart.removeItem(item.id);
  res.json(await cartPayload(userId));
};
