// Authorization is enforced on the server; hiding buttons in the UI is not security.
const pool = require('../config/db');
const { HttpError, wrap } = require('./errors');
const { toId } = require('../utils/validate');

const requireLogin = (req, res, next) =>
  req.session.user ? next() : next(new HttpError(401, 'Please log in to continue'));

// Loads the project from :id and confirms the logged-in user is a member of it.
// Non-members get 404 so the existence of other people's projects is not revealed.
const loadProject = wrap(async (req, res, next) => {
  const id = toId(req.params.id);
  const [rows] = await pool.query(
    `SELECT p.*, pm.role AS my_role FROM projects p
     JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ? WHERE p.id = ?`,
    [req.session.user.id, id || 0]
  );
  if (!rows[0]) throw new HttpError(404, 'Project not found');
  req.project = rows[0];
  next();
});

const requireOwner = (req, res, next) =>
  req.project.my_role === 'owner' ? next() : next(new HttpError(403, 'Only the project owner can do this'));

module.exports = { requireLogin, loadProject, requireOwner };
