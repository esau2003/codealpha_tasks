const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { wrap } = require('../middleware/errors');
const { requireLogin } = require('../middleware/auth');
const auth = require('../controllers/auth');

// Slows down password guessing and mass sign-ups. Failed AND successful attempts count.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please wait 15 minutes and try again.' },
});

router.post('/register', authLimiter, wrap(auth.register));
router.post('/login', authLimiter, wrap(auth.login));
router.post('/logout', wrap(auth.logout));
router.get('/me', wrap(auth.me));
router.put('/profile', requireLogin, wrap(auth.updateProfile));

module.exports = router;
