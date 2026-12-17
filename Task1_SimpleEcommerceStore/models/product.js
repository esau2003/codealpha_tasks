const pool = require('../config/db');

const COLUMNS = `p.id, p.category_id, c.name AS category_name, p.name, p.description, p.price, p.stock,
  p.image_url, p.is_available, p.is_featured, p.created_at,
  (p.is_available = 1 AND p.stock > 0) AS in_stock`;
const FROM = 'FROM products p LEFT JOIN categories c ON c.id = p.category_id';

const SORTS = {
  newest: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id ASC',
  price_desc: 'p.price DESC, p.id ASC',
  name: 'p.name ASC',
};

// Escape LIKE wildcards so a search for "100%" matches literally.
const likeTerm = (s) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;

const normalize = (row) => ({ ...row, in_stock: !!row.in_stock, is_available: !!row.is_available, is_featured: !!row.is_featured });

// Builds the filtered list used by both the storefront and the admin table.
const list = async ({ search, categoryId, sort, page, limit, featured, includeHidden }) => {
  const where = [];
  const params = [];
  if (!includeHidden) where.push('p.is_available = 1');
  if (search) {
    where.push('(p.name LIKE ? OR p.description LIKE ?)');
    params.push(likeTerm(search), likeTerm(search));
  }
  if (categoryId) { where.push('p.category_id = ?'); params.push(categoryId); }
  if (featured) where.push('p.is_featured = 1');
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${FROM} ${whereSql}`, params);
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} ${FROM} ${whereSql} ORDER BY ${SORTS[sort] || SORTS.newest} LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  );
  return { items: rows.map(normalize), total };
};

const findById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} ${FROM} WHERE p.id = ?`, [id]);
  return rows[0] ? normalize(rows[0]) : null;
};

const related = async (product, limit = 4) => {
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} ${FROM} WHERE p.is_available = 1 AND p.id <> ? AND p.category_id <=> ?
     ORDER BY p.is_featured DESC, p.created_at DESC LIMIT ?`,
    [product.id, product.category_id, limit]
  );
  return rows.map(normalize);
};

const create = async (d) => {
  const [r] = await pool.query(
    'INSERT INTO products (category_id, name, description, price, stock, is_available, is_featured) VALUES (?,?,?,?,?,?,?)',
    [d.category_id, d.name, d.description, d.price, d.stock, d.is_available, d.is_featured]
  );
  return r.insertId;
};

const update = (id, d) =>
  pool.query(
    'UPDATE products SET category_id=?, name=?, description=?, price=?, stock=?, is_available=?, is_featured=? WHERE id=?',
    [d.category_id, d.name, d.description, d.price, d.stock, d.is_available, d.is_featured, id]
  );

const setImage = (id, url) => pool.query('UPDATE products SET image_url = ? WHERE id = ?', [url, id]);
const remove = (id) => pool.query('DELETE FROM products WHERE id = ?', [id]);

module.exports = { list, findById, related, create, update, setImage, remove };
