// Small server-side validation helpers. Each check returns an error message, or null when valid.
const { HttpError } = require('../middleware/errors');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const checkName = (v, label = 'Name', min = 2, max = 100) =>
  v.length < min || v.length > max ? `${label} must be ${min}-${max} characters` : null;
const checkEmail = (v) => (!EMAIL_RE.test(v) || v.length > 150 ? 'Enter a valid email address' : null);
const checkPassword = (v) =>
  typeof v !== 'string' || v.length < 8 || v.length > 72 || !/[A-Za-z]/.test(v) || !/[0-9]/.test(v)
    ? 'Password must be 8-72 characters and include a letter and a number'
    : null;

// Optional date in YYYY-MM-DD form that must be a real calendar date. Empty string/null means "no date".
const checkDate = (v) => {
  if (v === '' || v == null) return null;
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Use the format YYYY-MM-DD';
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? 'Enter a valid date' : null;
};

const checkEnum = (v, allowed, label) => (allowed.includes(v) ? null : `${label} must be one of: ${allowed.join(', ')}`);

// Throws a 400 HttpError listing every failed field: { field: message }
const assertValid = (errors) => {
  const failed = Object.fromEntries(Object.entries(errors).filter(([, msg]) => msg));
  if (Object.keys(failed).length) throw new HttpError(400, 'Please correct the highlighted fields', failed);
};

// Positive integer or null
const toId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

module.exports = { text, checkName, checkEmail, checkPassword, checkDate, checkEnum, assertValid, toId };
