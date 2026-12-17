const Task = require('../models/task');
const Project = require('../models/project');
const { HttpError } = require('../middleware/errors');
const v = require('../utils/validate');

const PRIORITIES = ['low', 'medium', 'high'];
const STATUSES = ['pending', 'in_progress', 'completed'];

// Validates the task form. The assignee must belong to the same project.
const parseTask = async (b, projectId) => {
  const title = v.text(b.title);
  const description = v.text(b.description);
  const priority = b.priority || 'medium';
  const status = b.status || 'pending';
  const dueDate = b.due_date || null;
  const assigneeId = b.assignee_id === '' || b.assignee_id == null ? null : v.toId(b.assignee_id);

  v.assertValid({
    title: v.checkName(title, 'Title', 2, 150),
    description: description.length > 2000 ? 'Description must be 2000 characters or fewer' : null,
    priority: v.checkEnum(priority, PRIORITIES, 'Priority'),
    status: v.checkEnum(status, STATUSES, 'Status'),
    due_date: v.checkDate(dueDate),
    assignee_id: b.assignee_id && !assigneeId ? 'Invalid assignee' : null,
  });
  if (assigneeId && !(await Project.isMember(projectId, assigneeId))) {
    throw new HttpError(400, 'Please correct the highlighted fields', { assignee_id: 'Assignee must be a member of this project' });
  }
  return { title, description: description || null, priority, status, due_date: dueDate, assignee_id: assigneeId };
};

exports.list = async (req, res) => {
  const q = req.query;
  const assignee = q.assignee === 'me' ? req.session.user.id : q.assignee === 'unassigned' ? 'unassigned' : v.toId(q.assignee);
  const items = await Task.listForProject(req.project.id, {
    search: v.text(q.search || '').slice(0, 100),
    status: STATUSES.includes(q.status) ? q.status : null,
    priority: PRIORITIES.includes(q.priority) ? q.priority : null,
    assignee, overdue: q.overdue === '1', sort: q.sort,
  });
  res.json({ items });
};

exports.create = async (req, res) => {
  const id = await Task.create(req.project.id, req.session.user.id, await parseTask(req.body, req.project.id));
  res.status(201).json({ task: await Task.findById(id) });
};

// Loads the task for :id and confirms the user belongs to its project (404 otherwise).
exports.loadTask = async (req, res, next) => {
  try {
    const task = await Task.findForUser(v.toId(req.params.id) || 0, req.session.user.id);
    if (!task) throw new HttpError(404, 'Task not found');
    req.task = task;
    next();
  } catch (err) { next(err); }
};

exports.update = async (req, res) => {
  await Task.update(req.task.id, await parseTask(req.body, req.task.project_id));
  res.json({ task: await Task.findById(req.task.id) });
};

exports.setStatus = async (req, res) => {
  v.assertValid({ status: v.checkEnum(req.body.status, STATUSES, 'Status') });
  await Task.setStatus(req.task.id, req.body.status);
  res.json({ task: await Task.findById(req.task.id) });
};

// Only the project owner or the person who created the task may delete it.
exports.remove = async (req, res) => {
  if (req.task.my_role !== 'owner' && req.task.created_by !== req.session.user.id) {
    throw new HttpError(403, 'Only the project owner or the task creator can delete this task');
  }
  await Task.remove(req.task.id);
  res.json({ message: 'Task deleted' });
};
