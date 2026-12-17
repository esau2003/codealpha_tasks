const pool = require('../config/db');

const likeTerm = (s) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;

const COLUMNS = `t.id, t.project_id, t.title, t.description, t.priority, t.status, t.due_date, t.completed_at, t.created_at,
  t.created_by, t.assignee_id, a.name AS assignee_name, c.name AS creator_name,
  (t.due_date < CURDATE() AND t.status <> 'completed') AS is_overdue`;
const FROM = 'FROM tasks t LEFT JOIN users a ON a.id = t.assignee_id JOIN users c ON c.id = t.created_by';

const SORTS = {
  due: 'ISNULL(t.due_date), t.due_date ASC, t.id ASC',
  priority: "FIELD(t.priority, 'high', 'medium', 'low'), ISNULL(t.due_date), t.due_date ASC",
  newest: 't.created_at DESC, t.id DESC',
  status: "FIELD(t.status, 'in_progress', 'pending', 'completed'), ISNULL(t.due_date), t.due_date ASC",
};

const normalize = (r) => ({ ...r, is_overdue: !!r.is_overdue });

const listForProject = async (projectId, f) => {
  const where = ['t.project_id = ?'];
  const params = [projectId];
  if (f.search) { where.push('(t.title LIKE ? OR t.description LIKE ?)'); params.push(likeTerm(f.search), likeTerm(f.search)); }
  if (f.status) { where.push('t.status = ?'); params.push(f.status); }
  if (f.priority) { where.push('t.priority = ?'); params.push(f.priority); }
  if (f.assignee === 'unassigned') where.push('t.assignee_id IS NULL');
  else if (f.assignee) { where.push('t.assignee_id = ?'); params.push(f.assignee); }
  if (f.overdue) where.push("t.due_date < CURDATE() AND t.status <> 'completed'");
  const [rows] = await pool.query(`SELECT ${COLUMNS} ${FROM} WHERE ${where.join(' AND ')} ORDER BY ${SORTS[f.sort] || SORTS.due}`, params);
  return rows.map(normalize);
};

// A task plus the viewer's role in its project; null when the task does not exist or the user is not a member.
const findForUser = async (taskId, userId) => {
  const [rows] = await pool.query(
    `SELECT ${COLUMNS}, pm.role AS my_role, p.owner_id
     ${FROM} JOIN projects p ON p.id = t.project_id
     JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = ?
     WHERE t.id = ?`,
    [userId, taskId]
  );
  return rows[0] ? normalize(rows[0]) : null;
};

const findById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} ${FROM} WHERE t.id = ?`, [id]);
  return rows[0] ? normalize(rows[0]) : null;
};

const create = async (projectId, userId, d) => {
  const [r] = await pool.query(
    `INSERT INTO tasks (project_id, created_by, assignee_id, title, description, priority, status, due_date, completed_at)
     VALUES (?,?,?,?,?,?,?,?, ${d.status === 'completed' ? 'NOW()' : 'NULL'})`,
    [projectId, userId, d.assignee_id, d.title, d.description, d.priority, d.status, d.due_date]
  );
  return r.insertId;
};

// completed_at is set when a task becomes completed and cleared when it is re-opened.
const update = (id, d) =>
  pool.query(
    `UPDATE tasks SET assignee_id = ?, title = ?, description = ?, priority = ?, status = ?, due_date = ?,
       completed_at = CASE WHEN ? = 'completed' THEN COALESCE(completed_at, NOW()) ELSE NULL END WHERE id = ?`,
    [d.assignee_id, d.title, d.description, d.priority, d.status, d.due_date, d.status, id]
  );

const setStatus = (id, status) =>
  pool.query(
    "UPDATE tasks SET status = ?, completed_at = CASE WHEN ? = 'completed' THEN COALESCE(completed_at, NOW()) ELSE NULL END WHERE id = ?",
    [status, status, id]
  );

const remove = (id) => pool.query('DELETE FROM tasks WHERE id = ?', [id]);

module.exports = { listForProject, findForUser, findById, create, update, setStatus, remove };
