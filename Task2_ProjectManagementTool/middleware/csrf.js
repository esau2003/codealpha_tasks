// CSRF protection (synchronizer token). A random token lives in the session;
// the frontend fetches it from GET /api/csrf-token and sends it in the X-CSRF-Token header
// on every POST/PUT/DELETE. A cross-site form cannot read or set that header.
const crypto = require('crypto');
const { HttpError } = require('./errors');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const csrfProtection = (req, res, next) => {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(24).toString('hex');
  if (SAFE_METHODS.has(req.method)) return next();

  const sent = Buffer.from(String(req.get('x-csrf-token') || ''));
  const expected = Buffer.from(req.session.csrfToken);
  if (sent.length !== expected.length || !crypto.timingSafeEqual(sent, expected)) {
    return next(new HttpError(403, 'Invalid or missing CSRF token. Refresh the page and try again.'));
  }
  next();
};

module.exports = csrfProtection;
