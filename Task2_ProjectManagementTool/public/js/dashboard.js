import { api } from './api.js';
import { ready } from './layout.js';
import { esc, emptyState, bar, stackedBar, statusPill, priorityPill, dueText } from './ui.js';

const $ = (id) => document.getElementById(id);
const stat = (icon, tone, label, value) => `<div class="col-6 col-lg"><div class="stat-card"><i class="bi bi-${icon} text-${tone}"></i><div class="label mt-1">${label}</div><div class="value">${value}</div></div></div>`;

(async () => {
  const { user } = await ready;
  $('greeting').textContent = `Welcome back, ${user.name.split(' ')[0]}`;
  try {
    const d = await api('/dashboard');
    const t = d.tasks;
    $('stats').innerHTML = stat('kanban', 'primary', 'Projects', d.projects) + stat('list-task', 'secondary', 'Total tasks', t.total) +
      stat('hourglass-split', 'primary', 'In progress', t.in_progress) + stat('check-circle', 'success', 'Completed', t.completed) +
      stat('exclamation-triangle', 'danger', 'Overdue', t.overdue);

    $('overall').innerHTML = t.total
      ? `<div class="d-flex justify-content-between mb-2"><span class="fw-semibold">${t.percent}% complete</span><span class="text-muted">${t.completed} of ${t.total} tasks</span></div>${stackedBar(t)}
         <div class="d-flex flex-wrap gap-3 mt-3 small"><span><span class="legend-dot completed"></span>Completed ${t.completed}</span>
         <span><span class="legend-dot in_progress"></span>In progress ${t.in_progress}</span><span><span class="legend-dot pending"></span>Pending ${t.pending}</span></div>`
      : emptyState('graph-up', 'No tasks yet', 'Create a project and add tasks to see progress here.');

    $('my-tasks').innerHTML = d.my_tasks.length
      ? d.my_tasks.map((x) => `<a class="d-flex flex-wrap justify-content-between align-items-center gap-2 py-2 border-bottom text-decoration-none text-body" href="/project.html?id=${x.project_id}">
          <div><div class="fw-semibold">${esc(x.title)}</div><div class="small text-muted">${esc(x.project_name)}</div></div>
          <div class="d-flex flex-wrap align-items-center gap-2">${priorityPill(x.priority)}${statusPill(x.status)}<span class="small">${dueText(x.due_date, x.status, x.is_overdue)}</span></div></a>`).join('')
        + (d.my_open_tasks > d.my_tasks.length ? `<div class="small text-muted pt-2">Showing ${d.my_tasks.length} of ${d.my_open_tasks} open tasks, soonest deadline first.</div>` : '')
      : emptyState('check2-circle', 'Nothing assigned to you', 'Tasks assigned to you will appear here.');

    $('project-progress').innerHTML = d.recent_projects.length
      ? d.recent_projects.map((p) => `<a class="d-block text-decoration-none text-body mb-3" href="/project.html?id=${p.id}">
          <div class="d-flex justify-content-between mb-1"><span class="fw-semibold">${esc(p.name)}</span><span class="small text-muted">${p.percent}%</span></div>${bar(p.percent)}</a>`).join('')
      : emptyState('kanban', 'No projects yet', 'Create your first project to get started.', '<a class="btn btn-primary btn-sm" href="/projects.html">Create a project</a>');
  } catch (err) {
    $('stats').innerHTML = `<div class="col-12">${emptyState('wifi-off', 'Could not load the dashboard', err.message, '<button class="btn btn-outline-primary btn-sm" id="retry">Try again</button>')}</div>`;
    $('retry').addEventListener('click', () => location.reload());
  }
})();
