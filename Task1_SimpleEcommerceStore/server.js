require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const pool = require('./config/db');
const csrfProtection = require('./middleware/csrf');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();

app.disable('x-powered-by');
// Strict Content Security Policy: only our own scripts/styles/fonts run, so injected markup cannot execute.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https://images.unsplash.com'],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"],
      formAction: ["'self'"],
      upgradeInsecureRequests: null,
    },
  },
}));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false }));
// Bootstrap and Bootstrap Icons are served locally (no CDN needed, works offline).
app.use('/vendor/bootstrap', express.static(path.join(__dirname, 'node_modules/bootstrap/dist')));
app.use('/vendor/icons', express.static(path.join(__dirname, 'node_modules/bootstrap-icons/font')));
app.use(express.static(path.join(__dirname, 'public')));

if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1); // behind a reverse proxy (HTTPS)

if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET is missing. Copy .env.example to .env and set it.');

// Sessions are stored in MySQL so logins survive server restarts.
app.use(session({
  name: 'sid',
  secret: process.env.SESSION_SECRET,
  store: new MySQLStore({ createDatabaseTable: true }, pool),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,                                  // not readable from JavaScript (limits XSS damage)
    sameSite: 'lax',                                 // not sent on cross-site POSTs
    secure: process.env.NODE_ENV === 'production',   // HTTPS only in production
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
}));

app.use('/api/health', require('./routes/health'));

// Every route below needs a valid CSRF token on POST/PUT/DELETE.
app.use('/api', csrfProtection);
app.get('/api/csrf-token', (req, res) => res.json({ csrfToken: req.session.csrfToken }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/admin', require('./routes/admin'));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  pool.query('SELECT 1')
    .then(() => app.listen(PORT, () => console.log(`Store running at http://localhost:${PORT}`)))
    .catch((err) => {
      console.error('Cannot connect to MySQL:', err.message);
      console.error('Check DB_* values in your .env file and that MySQL is running.');
      process.exit(1);
    });
}

module.exports = app;
