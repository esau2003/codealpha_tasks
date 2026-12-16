const router = require('express').Router();
const { wrap } = require('../middleware/errors');
const { requireAdmin } = require('../middleware/auth');
const categories = require('../controllers/categories');

router.get('/', wrap(categories.list));
router.post('/', requireAdmin, wrap(categories.create));
router.put('/:id', requireAdmin, wrap(categories.update));
router.delete('/:id', requireAdmin, wrap(categories.remove));

module.exports = router;
