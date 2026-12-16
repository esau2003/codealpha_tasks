const Category = require('../models/category');
const { HttpError } = require('../middleware/errors');
const v = require('../utils/validate');

const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const parse = (body) => {
  const name = v.text(body.name);
  const description = v.text(body.description);
  v.assertValid({
    name: name.length < 2 || name.length > 80 ? 'Name must be 2-80 characters' : null,
    description: description.length > 255 ? 'Description is too long' : null,
  });
  return { name, slug: slugify(name), description };
};

const duplicate = (err) => {
  if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'A category with this name already exists', { name: 'Name already used' });
  throw err;
};

exports.list = async (req, res) => res.json({ items: await Category.list() });

exports.create = async (req, res) => {
  try {
    const id = await Category.create(parse(req.body));
    res.status(201).json({ category: await Category.findById(id) });
  } catch (err) { duplicate(err); }
};

exports.update = async (req, res) => {
  const id = v.toId(req.params.id);
  if (!id || !(await Category.findById(id))) throw new HttpError(404, 'Category not found');
  try {
    await Category.update(id, parse(req.body));
    res.json({ category: await Category.findById(id) });
  } catch (err) { duplicate(err); }
};

// Products in a deleted category are kept and become "uncategorised" (ON DELETE SET NULL).
exports.remove = async (req, res) => {
  const id = v.toId(req.params.id);
  if (!id || !(await Category.findById(id))) throw new HttpError(404, 'Category not found');
  await Category.remove(id);
  res.json({ message: 'Category deleted' });
};
