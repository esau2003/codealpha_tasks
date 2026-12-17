import { api } from './api.js';
import { ready, state } from './layout.js';
import { esc, query, initials, emptyState, skeletons, bar, statusPill, priorityPill, projectStatusPill, dueText, formatDate,
  STATUS_LABEL, clearFieldErrors, showFormError, withLoading, toast, confirmDialog } from './ui.js';

const $ = (id) => document.getElementById(id);
const pid = Number(query().id);
const taskForm = $('task-form');
const projectForm = $('project-form');
const taskModal = new window.bootstrap.Modal($('task-modal'));
const projectModal = new window.bootstrap.Modal($('project-modal'));

let project = null;
let members = [];
let editingTask = null;
const tasks = new Map();
let timer;

const isOwner = () => project.my_role === 'owner';

// ---------------------------------------------------------------- Header and statistics
function renderHeader(stats) {
  $('project-header').innerHTML = `<nav aria-label="breadcrumb"><ol class="breadcrumb mb-2"><li class="breadcrumb-item"><a href="/projects.html">Projects</a></li>
      <li class="breadcrumb-item active" aria-current="page">${esc(project.name)}</li></ol></nav>
    <div class="panel"><div class="d-flex flex-wrap justify-content-between gap-3">
      <div class="flex-fill"><div class="d-flex flex-wrap align-items-center gap-2 mb-1"><h1 class="h3 mb-0">${esc(project.name)}</h1>${projectStatusPill(project.status)}
        <span class="pill role-${project.my_role}">${project.my_role === 'owner' ? 'Owner' : 'Member'}</span></div>
        <p class="text-muted mb-2">${esc(project.description || 'No description')}</p>
        <div class="small text-muted">${project.deadline ? `<i class="bi bi-calendar-event me-1"></i>Deadline ${formatDate(project.deadline)}` : 'No project deadline'}</div></div>
      ${isOwner() ? `<div class="d-flex gap-2 align-self-start"><button class="btn btn-outline-primary btn-sm" id="edit-project"><i class="bi bi-pencil me-1"></i>Edit</button>
        <button class="btn btn-outline-danger btn-sm" id="delete-project"><i class="bi bi-trash me-1"></i>Delete</button></div>` : ''}</div>
      <div class="mt-3"><div class="d-flex justify-content-between small mb-1"><span>${stats.completed} of ${stats.total} tasks completed</span><span class="fw-semibold">${stats.percent}%</span></div>${bar(stats.percent, true)}</div></div>`;
  $('edit-project')?.addEventListener('click', openProjectForm);
  $('delete-project')?.addEventListener('click', deleteProject);

  const card = (icon, tone, label, value) => `<div class="col-6 col-lg"><div class="stat-card"><i class="bi bi-${icon} text-${tone}"></i><div class="label mt-1">${label}</div><div class="value">${value}</div></div></div>`;
  $('project-stats').innerHTML = card('list-task', 'secondary', 'Total tasks', stats.total) + card('circle', 'secondary', 'Pending', stats.pending) +
    card('hourglass-split', 'primary', 'In progress', stats.in_progress) + card('check-circle', 'success', 'Completed', stats.completed) +
    card('exclamation-triangle', 'danger', 'Overdue', stats.overdue);
}

async function loadProject() {
  const data = await api(`/projects/${pid}`);
  project = data.project;
  members = data.members;
  renderHeader(data.stats);
  renderMembers();
  fillAssigneeOptions();
}

// ---------------------------------------------------------------- Tasks
function taskRow(t) {
  const done = t.status === 'completed';
  const canDelete = isOwner() || t.created_by === state.user.id;
  return `<div class="task-row ${done ? 'is-done' : ''}" data-id="${t.id}">
    <div><div class="task-title">${esc(t.title)}</div>${t.description ? `<div class="small text-muted clamp">${esc(t.description)}</div>` : ''}</div>
    <div class="d-flex flex-lg-column gap-2 align-items-lg-start align-items-center flex-wrap">${priorityPill(t.priority)}<span class="small">${dueText(t.due_date, t.status, t.is_overdue)}</span></div>
    <div>${t.assignee_name ? `<span class="d-inline-flex align-items-center gap-2"><span class="avatar">${esc(initials(t.assignee_name))}</span><span class="small">${esc(t.assignee_name)}</span></span>` : '<span class="small text-muted">Unassigned</span>'}</div>
    <div class="d-flex gap-2 justify-content-lg-end align-items-center">
      <select class="form-select form-select-sm status-select w-auto" data-act="status" aria-label="Status for ${esc(t.title)}">
        ${Object.entries(STATUS_LABEL).map(([v, l]) => `<option value="${v}" ${t.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn btn-sm btn-outline-primary" data-act="edit" aria-label="Edit task"><i class="bi bi-pencil"></i></button>
      ${canDelete ? '<button class="btn btn-sm btn-outline-danger" data-act="delete" aria-label="Delete task"><i class="bi bi-trash"></i></button>' : ''}</div></div>`;
}

const filters = () => {
  const p = new URLSearchParams({ sort: $('f-sort').value });
  if ($('f-search').value.trim()) p.set('search', $('f-search').value.trim());
  if ($('f-status').value) p.set('status', $('f-status').value);
  if ($('f-priority').value) p.set('priority', $('f-priority').value);
  if ($('f-assignee').value) p.set('assignee', $('f-assignee').value);
  if ($('f-overdue').checked) p.set('overdue', '1');
  return p;
};

// Each request gets a number; only the newest request may update the screen. This stops a slow older
// response (for example from the previous filter) from overwriting the list the user is looking at.
let taskRequest = 0;
async function loadTasks() {
  const mine = ++taskRequest;
  try {
    const p = filters();
    const { items } = await api(`/projects/${pid}/tasks?${p}`);
    if (mine !== taskRequest) return;
    tasks.clear(); items.forEach((t) => tasks.set(t.id, t));
    const filtering = [...p.keys()].some((k) => k !== 'sort');
    $('tasks').innerHTML = items.length ? items.map(taskRow).join('')
      : (filtering ? emptyState('funnel', 'No tasks match your filters', 'Try changing or clearing the filters.')
        : emptyState('list-check', 'No tasks yet', 'Add the first task to get this project moving.', '<button class="btn btn-primary btn-sm" id="empty-add">Add task</button>'));
    $('empty-add')?.addEventListener('click', () => openTaskForm(null));
  } catch (err) {
    if (mine !== taskRequest) return;
    $('tasks').innerHTML = emptyState('wifi-off', 'Could not load tasks', err.message, '<button class="btn btn-outline-primary btn-sm" id="retry">Try again</button>');
    $('retry').addEventListener('click', loadTasks);
  }
}

// Refreshes statistics, members and tasks after any change.
const refreshAll = async () => { await loadProject(); await loadTasks(); };

function fillAssigneeOptions() {
  const opts = members.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('');
  const current = $('f-assignee').value;
  $('f-assignee').innerHTML = `<option value="">Anyone</option><option value="me">Assigned to me</option><option value="unassigned">Unassigned</option>${opts}`;
  $('f-assignee').value = current;
  taskForm.assignee_id.innerHTML = `<option value="">Unassigned</option>${opts}`;
}

function openTaskForm(task) {
  editingTask = task;
  clearFieldErrors(taskForm);
  taskForm.reset();
  $('task-modal-title').textContent = task ? 'Edit task' : 'Add task';
  if (task) {
    taskForm.title.value = task.title; taskForm.description.value = task.description || '';
    taskForm.priority.value = task.priority; taskForm.status.value = task.status;
    taskForm.due_date.value = task.due_date || ''; taskForm.assignee_id.value = task.assignee_id || '';
  }
  taskModal.show();
}

taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors(taskForm);
  const body = Object.fromEntries(new FormData(taskForm));
  try {
    await withLoading($('save-task'), () => editingTask
      ? api(`/tasks/${editingTask.id}`, { method: 'PUT', body })
      : api(`/projects/${pid}/tasks`, { method: 'POST', body }));
    taskModal.hide();
    toast(editingTask ? 'Task updated' : 'Task added');
    await refreshAll();
  } catch (err) { showFormError(taskForm, err); }
});

$('add-task').addEventListener('click', () => openTaskForm(null));

$('tasks').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn || btn.tagName === 'SELECT') return;
  const task = tasks.get(Number(btn.closest('.task-row').dataset.id));
  if (btn.dataset.act === 'edit') openTaskForm(task);
  if (btn.dataset.act === 'delete') {
    if (!(await confirmDialog(`Delete the task "${task.title}"?`))) return;
    try { await api(`/tasks/${task.id}`, { method: 'DELETE' }); toast('Task deleted'); await refreshAll(); }
    catch (err) { toast(err.message, 'error'); }
  }
});

// Quick progress tracking straight from the list.
$('tasks').addEventListener('change', async (e) => {
  if (e.target.dataset.act !== 'status') return;
  const task = tasks.get(Number(e.target.closest('.task-row').dataset.id));
  try { await api(`/tasks/${task.id}/status`, { method: 'PATCH', body: { status: e.target.value } }); toast(`Marked ${STATUS_LABEL[e.target.value].toLowerCase()}`); await refreshAll(); }
  catch (err) { toast(err.message, 'error'); await loadTasks(); }
});

['f-status', 'f-priority', 'f-assignee', 'f-sort', 'f-overdue'].forEach((id) => $(id).addEventListener('change', loadTasks));
$('f-search').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(loadTasks, 300); });
$('task-filters').addEventListener('submit', (e) => { e.preventDefault(); loadTasks(); });
$('clear-filters').addEventListener('click', () => {
  $('f-search').value = ''; $('f-status').value = ''; $('f-priority').value = ''; $('f-assignee').value = ''; $('f-sort').value = 'due'; $('f-overdue').checked = false;
  loadTasks();
});

// ---------------------------------------------------------------- Team
function renderMembers() {
  $('add-member-card').classList.toggle('d-none', !isOwner());
  $('members').innerHTML = members.map((m) => {
    const me = m.id === state.user.id;
    const action = m.role === 'owner' ? '' : isOwner()
      ? `<button class="btn btn-sm btn-outline-danger" data-remove="${m.id}">Remove</button>`
      : me ? `<button class="btn btn-sm btn-outline-danger" data-remove="${m.id}">Leave project</button>` : '';
    return `<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 py-2 border-bottom">
      <div class="d-flex align-items-center gap-3"><span class="avatar">${esc(initials(m.name))}</span>
        <div><div class="fw-semibold">${esc(m.name)}${me ? ' <span class="text-muted fw-normal">(you)</span>' : ''}</div><div class="small text-muted">${esc(m.email)}</div></div></div>
      <div class="d-flex align-items-center gap-3"><span class="small text-muted">${m.open_tasks} open task${m.open_tasks === 1 ? '' : 's'}</span>
        <span class="pill role-${m.role}">${m.role === 'owner' ? 'Owner' : 'Member'}</span>${action}</div></div>`;
  }).join('');
}

$('members').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-remove]');
  if (!btn) return;
  const m = members.find((x) => x.id === Number(btn.dataset.remove));
  const leaving = m.id === state.user.id;
  if (!(await confirmDialog(leaving ? 'Leave this project? You will lose access to it.' : `Remove ${m.name} from this project? Their tasks will become unassigned.`, leaving ? 'Leave' : 'Remove'))) return;
  try {
    await api(`/projects/${pid}/members/${m.id}`, { method: 'DELETE' });
    if (leaving) { location.href = '/projects.html'; return; }
    toast('Member removed');
    await refreshAll();
  } catch (err) { toast(err.message, 'error'); }
});

$('member-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  clearFieldErrors(form);
  try {
    await withLoading(form.querySelector('button[type=submit]'), () => api(`/projects/${pid}/members`, { method: 'POST', body: { email: form.email.value } }));
    form.reset();
    toast('Member added');
    await refreshAll();
  } catch (err) { showFormError(form, err); }
});

// ---------------------------------------------------------------- Edit / delete project
function openProjectForm() {
  clearFieldErrors(projectForm);
  projectForm.name.value = project.name; projectForm.description.value = project.description || '';
  projectForm.status.value = project.status; projectForm.deadline.value = project.deadline || '';
  projectModal.show();
}

projectForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors(projectForm);
  const body = { name: projectForm.name.value, description: projectForm.description.value, status: projectForm.status.value, deadline: projectForm.deadline.value };
  try {
    await withLoading($('save-project'), () => api(`/projects/${pid}`, { method: 'PUT', body }));
    projectModal.hide();
    toast('Project updated');
    await loadProject();
  } catch (err) { showFormError(projectForm, err); }
});

async function deleteProject() {
  if (!(await confirmDialog(`Delete "${project.name}" and all of its tasks? This cannot be undone.`))) return;
  try { await api(`/projects/${pid}`, { method: 'DELETE' }); location.href = '/projects.html'; }
  catch (err) { toast(err.message, 'error'); }
}

// ---------------------------------------------------------------- Start
(async () => {
  await ready;
  if (!Number.isInteger(pid) || pid < 1) { $('project-header').innerHTML = emptyState('question-circle', 'Project not found', '', '<a class="btn btn-primary" href="/projects.html">Back to projects</a>'); return; }
  try {
    await loadProject();
    document.title = `${project.name} | TeamTrack`;
    await loadTasks();
  } catch (err) {
    $('project-header').innerHTML = emptyState('question-circle', err.status === 404 ? 'Project not found' : 'Could not load project',
      err.status === 404 ? 'It may have been deleted, or you are not a member.' : err.message, '<a class="btn btn-primary" href="/projects.html">Back to projects</a>');
    $('project-stats').innerHTML = ''; $('tasks').innerHTML = '';
  }
})();
