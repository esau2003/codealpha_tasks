const Project = require('../models/project');
const User = require('../models/user');
const { HttpError } = require('../middleware/errors');
const v = require('../utils/validate');

const PROJECT_STATUSES = ['active', 'on_hold', 'completed'];

const parseProject = (b) => {
  const name = v.text(b.name);
  const description = v.text(b.description);
  const status = b.status || 'active';
  const deadline = b.deadline || null;
  v.assertValid({
    name: v.checkName(name, 'Project name'),
    description: description.length > 1000 ? 'Description must be 1000 characters or fewer' : null,
    status: v.checkEnum(status, PROJECT_STATUSES, 'Status'),
    deadline: v.checkDate(deadline),
  });
  return { name, description: description || null, status, deadline };
};

exports.list = async (req, res) => {
  const status = PROJECT_STATUSES.includes(req.query.status) ? req.query.status : null;
  const items = await Project.listForUser(req.session.user.id, { search: v.text(req.query.search || '').slice(0, 100), status });
  res.json({ items });
};

exports.create = async (req, res) => {
  const id = await Project.create(req.session.user.id, parseProject(req.body));
  res.status(201).json({ id });
};

// req.project is loaded (and membership verified) by the loadProject middleware.
exports.get = async (req, res) => {
  const { id, name, description, status, deadline, owner_id, my_role, created_at } = req.project;
  res.json({
    project: { id, name, description, status, deadline, owner_id, my_role, created_at },
    members: await Project.members(id),
    stats: await Project.stats(id),
  });
};

exports.update = async (req, res) => {
  await Project.update(req.project.id, parseProject(req.body));
  res.json({ message: 'Project updated' });
};

exports.remove = async (req, res) => {
  await Project.remove(req.project.id); // tasks and memberships are removed by ON DELETE CASCADE
  res.json({ message: 'Project deleted' });
};

exports.members = async (req, res) => res.json({ items: await Project.members(req.project.id) });

exports.addMember = async (req, res) => {
  const email = v.text(req.body.email).toLowerCase();
  v.assertValid({ email: v.checkEmail(email) });
  const user = await User.findByEmail(email);
  if (!user) throw new HttpError(404, 'No registered user has that email. Ask them to create an account first.', { email: 'User not found' });
  if (await Project.isMember(req.project.id, user.id)) throw new HttpError(409, `${user.name} is already on this project`, { email: 'Already a member' });
  await Project.addMember(req.project.id, user.id);
  res.status(201).json({ items: await Project.members(req.project.id) });
};

// The owner can remove anyone except themselves; any member may remove themselves (leave).
exports.removeMember = async (req, res) => {
  const userId = v.toId(req.params.userId);
  const me = req.session.user.id;
  if (userId === req.project.owner_id) throw new HttpError(400, 'The project owner cannot be removed. Delete the project instead.');
  if (req.project.my_role !== 'owner' && userId !== me) throw new HttpError(403, 'Only the project owner can remove other members');
  if (!(await Project.isMember(req.project.id, userId))) throw new HttpError(404, 'Member not found');
  await Project.removeMember(req.project.id, userId);
  res.json({ message: userId === me ? 'You left the project' : 'Member removed' });
};
