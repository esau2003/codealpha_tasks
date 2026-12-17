const router = require('express').Router();
const { wrap } = require('../middleware/errors');
const { requireLogin } = require('../middleware/auth');
const tasks = require('../controllers/tasks');

router.use(requireLogin);
router.use('/:id', tasks.loadTask); // 404 unless the task exists and the user belongs to its project

router.put('/:id', wrap(tasks.update));
router.patch('/:id/status', wrap(tasks.setStatus));
router.delete('/:id', wrap(tasks.remove));

module.exports = router;
