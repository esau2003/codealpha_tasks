const pool = require('../config/db');

const findByEmail = async (email) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0] || null;
};

const findById = async (id) => {
  const [rows] = await pool.query('SELECT id, name, email, created_at FROM users WHERE id = ?', [id]);
  return rows[0] || null;
};

const create = async ({ name, email, passwordHash }) => {
  const [r] = await pool.query('INSERT INTO users (name, email, password_hash) VALUES (?,?,?)', [name, email, passwordHash]);
  return r.insertId;
};

module.exports = { findByEmail, findById, create };
