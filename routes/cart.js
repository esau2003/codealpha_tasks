const router = require('express').Router();
const { wrap } = require('../middleware/errors');
const { requireLogin } = require('../middleware/auth');
const cart = require('../controllers/cart');

router.use(requireLogin); // the cart is stored per user in MySQL, so login is required

router.get('/', wrap(cart.get));
router.post('/items', wrap(cart.add));
router.put('/items/:id', wrap(cart.update));
router.delete('/items/:id', wrap(cart.remove));

module.exports = router;
