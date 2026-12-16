// Authorization is enforced here on the server; hiding links in the frontend is not security.
const { HttpError } = require('./errors');

const requireLogin = (req, res, next) =>
  req.session.user ? next() : next(new HttpError(401, 'Please log in to continue'));

const requireAdmin = (req, res, next) => {
  if (!req.session.user) return next(new HttpError(401, 'Please log in to continue'));
  if (req.session.user.role !== 'admin') return next(new HttpError(403, 'Administrator access required'));
  next();
};

module.exports = { requireLogin, requireAdmin };
