import { api } from './api.js';
import { ready } from './layout.js';
import { esc, emptyState, skeletons, bar, projectStatusPill, formatDate, clearFieldErrors, showFormError, withLoading } from './ui.js';

const $ = (id) => document.getElementById(id);
const form = $('project-form');
const modal = new window.bootstrap.Modal($('project-modal'));
let timer;

function card(p) {
  return `<div class="col-md-6 col-xl-4"><a class="project-card" href="/project.html?id=${p.id}">
    <div class="d-flex justify-content-between align-items-start gap-2 mb-2"><h3>${esc(p.name)}</h3>${projectStatusPill(p.status)}</div>
    <p class="text-muted small clamp mb-3">${esc(p.description || 'No description')}</p>
    <div class="mt-auto"><div class="d-flex justify-content-between small mb-1"><span>${p.completed} of ${p.total} tasks done</span><span class="fw-semibold">${p.percent}%</span></div>${bar(p.percent)}
      <div class="d-flex justify-content-between small text-muted mt-3"><span><i class="bi bi-people me-1"></i>${p.member_count} member${p.member_count === 1 ? '' : 's'}</span>
      <span>${p.deadline ? `<i class="bi bi-calendar-event me-1"></i>${formatDate(p.deadline)}` : 'No deadline'}</span></div></div></a></div>`;
}

let request = 0; // only the newest request may update the screen (see project.js)
async function load() {
  const mine = ++request;
  $('grid').innerHTML = skeletons(3);
  const p = new URLSearchParams();
  if ($('search').value.trim()) p.set('search', $('search').value.trim());
  if ($('status').value) p.set('status', $('status').value);
  try {
    const { items } = await api(`/projects?${p}`);
    if (mine !== request) return;
    const filtering = p.toString() !== '';
    $('grid').innerHTML = items.length ? items.map(card).join('')
      : `<div class="col-12">${filtering ? emptyState('search', 'No projects match your filters', 'Try a different search or clear the filters.')
        : emptyState('kanban', 'No projects yet', 'Create your first project to start organising tasks.', '<button class="btn btn-primary" id="empty-new">New project</button>')}</div>`;
    $('empty-new')?.addEventListener('click', openForm);
  } catch (err) {
    if (mine !== request) return;
    $('grid').innerHTML = `<div class="col-12">${emptyState('wifi-off', 'Could not load projects', err.message, '<button class="btn btn-outline-primary btn-sm" id="retry">Try again</button>')}</div>`;
    $('retry').addEventListener('click', load);
  }
}

function openForm() { clearFieldErrors(form); form.reset(); modal.show(); }

$('new-project').addEventListener('click', openForm);
$('search').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 300); });
$('status').addEventListener('change', load);
$('filters').addEventListener('submit', (e) => { e.preventDefault(); load(); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors(form);
  const body = { name: form.name.value, description: form.description.value, status: form.status.value, deadline: form.deadline.value };
  try {
    const { id } = await withLoading($('save-project'), () => api('/projects', { method: 'POST', body }));
    location.href = `/project.html?id=${id}`;
  } catch (err) { showFormError(form, err); }
});

ready.then(load);
