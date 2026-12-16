// Small server-side validation helpers. Each returns an error message string, or null when valid.
const { HttpError } = require('../middleware/errors');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9 ]{9,15}$/;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const checkName = (v) => (v.length < 2 || v.length > 100 ? 'Name must be 2-100 characters' : null);
const checkEmail = (v) => (!EMAIL_RE.test(v) || v.length > 150 ? 'Enter a valid email address' : null);
const checkPassword = (v) =>
  typeof v !== 'string' || v.length < 8 || v.length > 72 || !/[A-Za-z]/.test(v) || !/[0-9]/.test(v)
    ? 'Password must be 8-72 characters and include a letter and a number'
    : null;
const checkPhone = (v) => (!PHONE_RE.test(v) ? 'Enter a valid phone number' : null);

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

module.exports = { text, checkName, checkEmail, checkPassword, checkPhone, assertValid, toId };
