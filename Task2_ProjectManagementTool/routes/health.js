const router = require('express').Router();
const pool = require('../config/db');
const { wrap } = require('../middleware/errors');

// Confirms the app can reach MySQL.
router.get('/', wrap(async (req, res) => {
  const [[row]] = await pool.query('SELECT COUNT(*) AS projects FROM projects');
  res.json({ status: 'ok', database: 'connected', projects: row.projects });
}));

module.exports = router;
