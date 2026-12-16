const bcrypt = require('bcrypt');
const User = require('../models/user');
const { HttpError } = require('../middleware/errors');
const v = require('../utils/validate');

const BCRYPT_ROUNDS = 10;
// Compared against when an email is unknown so login timing does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-1', BCRYPT_ROUNDS);

// Session holds only what the server needs to authorize requests.
const sessionUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

// Regenerating the session on login prevents session fixation.
const startSession = (req, user) =>
  new Promise((resolve, reject) => {
    const csrfToken = req.session.csrfToken;
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.user = sessionUser(user);
      req.session.csrfToken = csrfToken;
      resolve();
    });
  });

exports.register = async (req, res) => {
  const name = v.text(req.body.name);
  const email = v.text(req.body.email).toLowerCase();
  const phone = v.text(req.body.phone);
  const { password } = req.body;

  v.assertValid({
    name: v.checkName(name),
    email: v.checkEmail(email),
    password: v.checkPassword(password),
    phone: phone ? v.checkPhone(phone) : null,
  });

  if (await User.findByEmail(email)) throw new HttpError(409, 'An account with this email already exists', { email: 'Email already registered' });

  let id;
  try {
    id = await User.create({ name, email, passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS), phone });
  } catch (err) {
    // Two simultaneous sign-ups can pass the check above; the UNIQUE index is the real guard.
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'An account with this email already exists', { email: 'Email already registered' });
    throw err;
  }
  const user = await User.findById(id);
  await startSession(req, user);
  res.status(201).json({ user: sessionUser(user) });
};

exports.login = async (req, res) => {
  const email = v.text(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const user = await User.findByEmail(email);
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Incorrect email or password');

  await startSession(req, user);
  res.json({ user: sessionUser(user) });
};

exports.logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('sid');
    res.json({ message: 'Logged out' });
  });
};

// Returns 200 with user:null for guests so page loads do not log console errors.
exports.me = async (req, res) => {
  if (!req.session.user) return res.json({ user: null });
  const user = await User.findById(req.session.user.id);
  if (!user) return req.session.destroy(() => res.json({ user: null }));
  res.json({ user });
};

exports.updateProfile = async (req, res) => {
  const name = v.text(req.body.name);
  const phone = v.text(req.body.phone);
  const address = v.text(req.body.address);

  v.assertValid({
    name: v.checkName(name),
    phone: phone ? v.checkPhone(phone) : null,
    address: address.length > 255 ? 'Address is too long' : null,
  });

  await User.updateProfile(req.session.user.id, { name, phone, address });
  req.session.user.name = name;
  res.json({ user: await User.findById(req.session.user.id) });
};
