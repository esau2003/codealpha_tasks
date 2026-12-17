const router = require('express').Router();
const { wrap } = require('../middleware/errors');
const { requireAdmin } = require('../middleware/auth');
const admin = require('../controllers/admin');

router.use(requireAdmin); // every /api/admin route requires the admin role

router.get('/dashboard', wrap(admin.dashboard));
router.get('/orders', wrap(admin.listOrders));
router.get('/orders/:id', wrap(admin.getOrder));
router.put('/orders/:id/status', wrap(admin.updateOrderStatus));
router.get('/customers', wrap(admin.listCustomers));
router.get('/customers/:id', wrap(admin.getCustomer));

module.exports = router;
