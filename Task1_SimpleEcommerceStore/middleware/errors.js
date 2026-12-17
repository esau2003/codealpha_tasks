// Central error handling. Controllers throw HttpError for expected problems;
// anything else is logged and returned as a generic 500 so internals never leak.
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const notFound = (req, res, next) => {
  if (req.path.startsWith('/api/')) return next(new HttpError(404, 'Endpoint not found'));
  res.status(404).sendFile(require('path').join(__dirname, '..', 'public', '404.html'));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.code === 'EBADCSRFTOKEN') err = new HttpError(403, 'Invalid or missing CSRF token');
  if (err.code === 'LIMIT_FILE_SIZE') err = new HttpError(400, 'Image must be 2MB or smaller');
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    error: status === 500 ? 'Something went wrong. Please try again.' : err.message,
    ...(err.details ? { details: err.details } : {}),
  });
};

// Lets async route handlers forward rejected promises to errorHandler.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { HttpError, notFound, errorHandler, wrap };
