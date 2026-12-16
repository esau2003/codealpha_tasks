const router = require('express').Router();
const { wrap } = require('../middleware/errors');
const { requireLogin } = require('../middleware/auth');
const orders = require('../controllers/orders');

router.use(requireLogin);

router.post('/', wrap(orders.create));
router.get('/', wrap(orders.list));
router.get('/:id', wrap(orders.get));

module.exports = router;
