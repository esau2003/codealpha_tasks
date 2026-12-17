const pool = require('../config/db');
const Project = require('../models/project');

// Everything shown on the dashboard, limited to projects the user belongs to.
exports.get = async (req, res) => {
  const me = req.session.user.id;
  const [[projectCount]] = await pool.query('SELECT COUNT(*) AS n FROM project_members WHERE user_id = ?', [me]);
  const [[s]] = await pool.query(
    `SELECT ${Project.STATS_SQL} FROM tasks t JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = ?`, [me]
  );
  const [myTasks] = await pool.query(
    `SELECT t.id, t.project_id, t.title, t.priority, t.status, t.due_date, p.name AS project_name,
            (t.due_date < CURDATE() AND t.status <> 'completed') AS is_overdue
     FROM tasks t JOIN projects p ON p.id = t.project_id
     WHERE t.assignee_id = ? AND t.status <> 'completed'
     ORDER BY ISNULL(t.due_date), t.due_date ASC, FIELD(t.priority, 'high', 'medium', 'low') LIMIT 8`, [me]
  );
  const [[mine]] = await pool.query("SELECT COUNT(*) AS n FROM tasks WHERE assignee_id = ? AND status <> 'completed'", [me]);
  const projects = (await Project.listForUser(me, {})).slice(0, 6);
  res.json({
    projects: projectCount.n,
    tasks: Project.withPercent(s),
    my_open_tasks: mine.n,
    my_tasks: myTasks.map((t) => ({ ...t, is_overdue: !!t.is_overdue })),
    recent_projects: projects,
  });
};
