import { ready } from './layout.js';
// Landing page: the header adapts to the login state. Logged-in visitors go straight to their dashboard.
ready.then((s) => { if (s.user) location.replace('/dashboard.html'); });
