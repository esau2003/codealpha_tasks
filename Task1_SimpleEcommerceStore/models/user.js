const pool = require('../config/db');

const PUBLIC_FIELDS = 'id, name, email, phone, address, role, created_at';

const findByEmail = async (email) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0] || null;
};

const findById = async (id) => {
  const [rows] = await pool.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [id]);
  return rows[0] || null;
};

const create = async ({ name, email, passwordHash, phone }) => {
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, phone) VALUES (?, ?, ?, ?)',
    [name, email, passwordHash, phone || null]
  );
  return result.insertId;
};

const updateProfile = (id, { name, phone, address }) =>
  pool.query('UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?', [name, phone || null, address || null, id]);

module.exports = { findByEmail, findById, create, updateProfile };
