const router = require('express').Router();
const pool = require('../config/db');
const { wrap } = require('../middleware/errors');

// Confirms the app can reach MySQL.
router.get('/', wrap(async (req, res) => {
  const [[row]] = await pool.query('SELECT COUNT(*) AS products FROM products');
  res.json({ status: 'ok', database: 'connected', products: row.products });
}));

module.exports = router;
