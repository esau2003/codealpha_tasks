const fs = require('fs');
const path = require('path');
const Product = require('../models/product');
const Category = require('../models/category');
const { HttpError } = require('../middleware/errors');
const v = require('../utils/validate');

const MAX_PRICE = 100000000;

// Validates and normalizes the product form used for both create and update.
const parseProduct = async (body) => {
  const name = v.text(body.name);
  const description = v.text(body.description);
  const price = Number(body.price);
  const stock = Number(body.stock);
  const categoryId = body.category_id === '' || body.category_id == null ? null : v.toId(body.category_id);

  v.assertValid({
    name: name.length < 2 || name.length > 150 ? 'Name must be 2-150 characters' : null,
    description: !description || description.length > 2000 ? 'Description is required (max 2000 characters)' : null,
    price: !Number.isInteger(price) || price < 0 || price > MAX_PRICE ? 'Price must be a whole number of UGX' : null,
    stock: !Number.isInteger(stock) || stock < 0 || stock > 100000 ? 'Stock must be a whole number, 0 or more' : null,
    category_id: body.category_id && !categoryId ? 'Invalid category' : null,
  });
  if (categoryId && !(await Category.findById(categoryId))) {
    throw new HttpError(400, 'Please correct the highlighted fields', { category_id: 'Category does not exist' });
  }
  return {
    category_id: categoryId, name, description, price, stock,
    is_available: body.is_available === false || body.is_available === 0 || body.is_available === 'false' ? 0 : 1,
    is_featured: body.is_featured === true || body.is_featured === 1 || body.is_featured === 'true' ? 1 : 0,
  };
};

exports.list = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const isAdmin = req.session.user && req.session.user.role === 'admin';
  const { items, total } = await Product.list({
    search: v.text(req.query.search || '').slice(0, 100),
    categoryId: v.toId(req.query.category),
    sort: req.query.sort,
    featured: req.query.featured === '1',
    includeHidden: isAdmin && req.query.includeHidden === '1',
    page, limit,
  });
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
};

exports.get = async (req, res) => {
  const id = v.toId(req.params.id);
  const product = id && (await Product.findById(id));
  const isAdmin = req.session.user && req.session.user.role === 'admin';
  if (!product || (!product.is_available && !isAdmin)) throw new HttpError(404, 'Product not found');
  res.json({ product, related: await Product.related(product) });
};

exports.create = async (req, res) => {
  const id = await Product.create(await parseProduct(req.body));
  res.status(201).json({ product: await Product.findById(id) });
};

exports.update = async (req, res) => {
  const id = v.toId(req.params.id);
  if (!id || !(await Product.findById(id))) throw new HttpError(404, 'Product not found');
  await Product.update(id, await parseProduct(req.body));
  res.json({ product: await Product.findById(id) });
};

exports.remove = async (req, res) => {
  const id = v.toId(req.params.id);
  const product = id && (await Product.findById(id));
  if (!product) throw new HttpError(404, 'Product not found');
  await Product.remove(id);
  deleteUploadedFile(product.image_url);
  res.json({ message: 'Product deleted' });
};

exports.uploadImage = async (req, res) => {
  const id = v.toId(req.params.id);
  const product = id && (await Product.findById(id));
  if (!product) { if (req.file) fs.unlink(req.file.path, () => {}); throw new HttpError(404, 'Product not found'); }
  if (!req.file) throw new HttpError(400, 'Choose an image to upload (JPG, PNG or WebP, max 2MB)');
  deleteUploadedFile(product.image_url);
  await Product.setImage(id, `/uploads/${req.file.filename}`);
  res.json({ product: await Product.findById(id) });
};

// Only files in /uploads are ever deleted; bundled seed images are left alone.
function deleteUploadedFile(url) {
  if (!url || !url.startsWith('/uploads/')) return;
  fs.unlink(path.join(__dirname, '..', 'public', 'uploads', path.basename(url)), () => {});
}
