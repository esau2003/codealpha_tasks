const pool = require('../config/db');

const likeTerm = (s) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;

// Progress numbers used by project cards, the project page and the dashboard.
const STATS_SQL = `COUNT(t.id) AS total,
  COALESCE(SUM(t.status = 'completed'), 0) AS completed,
  COALESCE(SUM(t.status = 'in_progress'), 0) AS in_progress,
  COALESCE(SUM(t.status = 'pending'), 0) AS pending,
  COALESCE(SUM(t.due_date < CURDATE() AND t.status <> 'completed'), 0) AS overdue`;

const withPercent = (s) => {
  const n = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Number(v)]));
  return { ...n, percent: n.total ? Math.round((n.completed / n.total) * 100) : 0 };
};

const listForUser = async (userId, { search, status }) => {
  const where = ['pm.user_id = ?'];
  const params = [userId];
  if (search) { where.push('(p.name LIKE ? OR p.description LIKE ?)'); params.push(likeTerm(search), likeTerm(search)); }
  if (status) { where.push('p.status = ?'); params.push(status); }
  const [rows] = await pool.query(
    `SELECT p.id, p.name, p.description, p.status, p.deadline, p.updated_at, pm.role AS my_role, u.name AS owner_name,
            (SELECT COUNT(*) FROM project_members x WHERE x.project_id = p.id) AS member_count,
            (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS total,
            (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'completed') AS completed
     FROM projects p
     JOIN project_members pm ON pm.project_id = p.id
     JOIN users u ON u.id = p.owner_id
     WHERE ${where.join(' AND ')} ORDER BY p.updated_at DESC, p.id DESC`,
    params
  );
  return rows.map((r) => ({ ...r, percent: r.total ? Math.round((r.completed / r.total) * 100) : 0 }));
};

const stats = async (projectId) => {
  const [[row]] = await pool.query(`SELECT ${STATS_SQL} FROM tasks t WHERE t.project_id = ?`, [projectId]);
  return withPercent(row);
};

const members = async (projectId) => {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, pm.role, pm.joined_at,
            (SELECT COUNT(*) FROM tasks t WHERE t.project_id = pm.project_id AND t.assignee_id = u.id AND t.status <> 'completed') AS open_tasks
     FROM project_members pm JOIN users u ON u.id = pm.user_id
     WHERE pm.project_id = ? ORDER BY pm.role = 'owner' DESC, u.name`,
    [projectId]
  );
  return rows;
};

// Creates the project and makes the creator its owner, atomically.
const create = async (ownerId, d) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.query('INSERT INTO projects (owner_id, name, description, status, deadline) VALUES (?,?,?,?,?)',
      [ownerId, d.name, d.description, d.status, d.deadline]);
    await conn.query("INSERT INTO project_members (project_id, user_id, role) VALUES (?,?, 'owner')", [r.insertId, ownerId]);
    await conn.commit();
    return r.insertId;
  } catch (err) { await conn.rollback(); throw err; } finally { conn.release(); }
};

const update = (id, d) =>
  pool.query('UPDATE projects SET name = ?, description = ?, status = ?, deadline = ? WHERE id = ?', [d.name, d.description, d.status, d.deadline, id]);

const remove = (id) => pool.query('DELETE FROM projects WHERE id = ?', [id]);

const addMember = (projectId, userId) =>
  pool.query("INSERT INTO project_members (project_id, user_id, role) VALUES (?,?, 'member')", [projectId, userId]);

// Removing someone also unassigns their tasks in this project.
const removeMember = async (projectId, userId) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('UPDATE tasks SET assignee_id = NULL WHERE project_id = ? AND assignee_id = ?', [projectId, userId]);
    await conn.query('DELETE FROM project_members WHERE project_id = ? AND user_id = ?', [projectId, userId]);
    await conn.commit();
  } catch (err) { await conn.rollback(); throw err; } finally { conn.release(); }
};

const isMember = async (projectId, userId) => {
  const [rows] = await pool.query('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?', [projectId, userId]);
  return rows.length > 0;
};

module.exports = { listForUser, stats, withPercent, STATS_SQL, members, create, update, remove, addMember, removeMember, isMember };
