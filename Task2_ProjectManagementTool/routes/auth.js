const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { wrap } = require('../middleware/errors');
const auth = require('../controllers/auth');

// Slows down password guessing and mass sign-ups.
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

module.exports = router;
