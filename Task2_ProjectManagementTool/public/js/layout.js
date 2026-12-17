// Injects the navbar/footer, loads the signed-in user and enforces page access:
//   <body data-auth="required"> redirects guests to the login page,
//   <body data-auth="guest">    redirects logged-in users to the dashboard.
import { api, resetCsrf } from './api.js';
import { esc, initials, toast } from './ui.js';

export const state = { user: null };
const auth = document.body.dataset.auth;
const path = location.pathname;
const active = (href) => (path === href ? 'active' : '');

function header() {
  const u = state.user;
  const nav = u
    ? `<ul class="navbar-nav me-auto ms-lg-3">
         <li class="nav-item"><a class="nav-link ${active('/dashboard.html')}" href="/dashboard.html"><i class="bi bi-speedometer2 me-1"></i>Dashboard</a></li>
         <li class="nav-item"><a class="nav-link ${active('/projects.html') || active('/project.html')}" href="/projects.html"><i class="bi bi-kanban me-1"></i>Projects</a></li></ul>
       <div class="dropdown">
         <button class="btn btn-outline-primary btn-sm dropdown-toggle d-flex align-items-center gap-2" data-bs-toggle="dropdown" aria-expanded="false">
           <span class="avatar">${esc(initials(u.name))}</span>${esc(u.name.split(' ')[0])}</button>
         <ul class="dropdown-menu dropdown-menu-end"><li class="dropdown-item-text small text-muted">${esc(u.email)}</li><li><hr class="dropdown-divider"></li>
           <li><button class="dropdown-item" id="logout-btn">Log out</button></li></ul></div>`
    : `<div class="ms-auto d-flex gap-2"><a class="btn btn-outline-primary btn-sm" href="/login.html">Log in</a><a class="btn btn-primary btn-sm" href="/register.html">Sign up</a></div>`;
  return `<header class="site-header"><nav class="navbar navbar-expand-lg py-2"><div class="container">
    <a class="brand" href="${u ? '/dashboard.html' : '/'}"><span class="brand-mark"><i class="bi bi-check2-square"></i></span>TeamTrack</a>
    ${u ? '<button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#nav" aria-controls="nav" aria-label="Toggle menu"><span class="navbar-toggler-icon"></span></button>' : ''}
    <div class="${u ? 'collapse navbar-collapse' : 'd-flex flex-fill'}" id="nav">${nav}</div></div></nav></header>`;
}

const footer = () => `<footer class="site-footer"><div class="container d-flex flex-wrap justify-content-between gap-2">
  <span>&copy; ${new Date().getFullYear()} TeamTrack. Built for the CodeAlpha Full Stack Development Internship.</span><span>Project management made simple.</span></div></footer>`;

async function logout() {
  try { await api('/auth/logout', { method: 'POST', body: {} }); resetCsrf(); location.href = '/login.html'; }
  catch (err) { toast(err.message, 'error'); }
}

export const ready = (async () => {
  try { state.user = (await api('/auth/me')).user; } catch { /* treated as logged out */ }
  if (auth === 'required' && !state.user) {
    location.replace(`/login.html?next=${encodeURIComponent(location.pathname + location.search)}`);
    return new Promise(() => {}); // stop the page script while redirecting
  }
  if (auth === 'guest' && state.user) { location.replace('/dashboard.html'); return new Promise(() => {}); }
  document.body.insertAdjacentHTML('afterbegin', header());
  document.body.insertAdjacentHTML('beforeend', footer());
  document.getElementById('logout-btn')?.addEventListener('click', logout);
  return state;
})();
