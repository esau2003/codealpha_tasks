const router = require('express').Router();
const { wrap } = require('../middleware/errors');
const { requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');
const products = require('../controllers/products');

router.get('/', wrap(products.list));
router.get('/:id', wrap(products.get));
router.post('/', requireAdmin, wrap(products.create));
router.put('/:id', requireAdmin, wrap(products.update));
router.delete('/:id', requireAdmin, wrap(products.remove));
router.post('/:id/image', requireAdmin, upload, wrap(products.uploadImage));

module.exports = router;
