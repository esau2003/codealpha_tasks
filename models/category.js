const pool = require('../config/db');

const list = async () => {
  const [rows] = await pool.query(
    `SELECT c.id, c.name, c.slug, c.description, COUNT(p.id) AS product_count
     FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.is_available = 1
     GROUP BY c.id ORDER BY c.name`
  );
  return rows;
};

const findById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
  return rows[0] || null;
};

const create = async ({ name, slug, description }) => {
  const [r] = await pool.query('INSERT INTO categories (name, slug, description) VALUES (?,?,?)', [name, slug, description || null]);
  return r.insertId;
};

const update = (id, { name, slug, description }) =>
  pool.query('UPDATE categories SET name=?, slug=?, description=? WHERE id=?', [name, slug, description || null, id]);

const remove = (id) => pool.query('DELETE FROM categories WHERE id = ?', [id]);

module.exports = { list, findById, create, update, remove };
