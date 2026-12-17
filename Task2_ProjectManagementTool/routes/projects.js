const router = require('express').Router();
const { wrap } = require('../middleware/errors');
const { requireLogin, loadProject, requireOwner } = require('../middleware/auth');
const projects = require('../controllers/projects');
const tasks = require('../controllers/tasks');

router.use(requireLogin);

router.get('/', wrap(projects.list));
router.post('/', wrap(projects.create));

// Everything below needs the user to be a member of project :id (checked in loadProject).
router.use('/:id', loadProject);
router.get('/:id', wrap(projects.get));
router.put('/:id', requireOwner, wrap(projects.update));
router.delete('/:id', requireOwner, wrap(projects.remove));

router.get('/:id/members', wrap(projects.members));
router.post('/:id/members', requireOwner, wrap(projects.addMember));
router.delete('/:id/members/:userId', wrap(projects.removeMember));

router.get('/:id/tasks', wrap(tasks.list));
router.post('/:id/tasks', wrap(tasks.create));

module.exports = router;
