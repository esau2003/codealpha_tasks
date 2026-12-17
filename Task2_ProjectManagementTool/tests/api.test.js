// API integration tests. Requirements: MySQL running with the schema + seed loaded (npm run db:setup).
// Run with: npm test
process.env.AUTH_RATE_LIMIT = '1000'; // do not trip the login limiter during tests
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const pool = require('../config/db');
const app = require('../server');

let server;
let base;

// Minimal HTTP client that keeps the session cookie and CSRF token like a browser would.
class Client {
  constructor() { this.cookie = ''; this.csrf = null; }
  async request(method, path, body) {
    if (method !== 'GET' && !this.csrf) this.csrf = (await this.request('GET', '/api/csrf-token')).data.csrfToken;
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(this.cookie ? { Cookie: this.cookie } : {}),
        ...(method !== 'GET' && this.csrf ? { 'X-CSRF-Token': this.csrf } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.getSetCookie?.() || [];
    if (set.length) this.cookie = set.map((c) => c.split(';')[0]).join('; ');
    let data = null;
    try { data = await res.json(); } catch { /* no body */ }
    return { status: res.status, data };
  }
  get(p) { return this.request('GET', p); }
  post(p, b = {}) { return this.request('POST', p, b); }
  put(p, b = {}) { return this.request('PUT', p, b); }
  patch(p, b = {}) { return this.request('PATCH', p, b); }
  del(p) { return this.request('DELETE', p, {}); }
}

const uniqueEmail = () => `test_${crypto.randomBytes(4).toString('hex')}@example.com`;
const ymd = (offsetDays) => new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);

async function newUser(name = 'Test User') {
  const c = new Client();
  const email = uniqueEmail();
  const res = await c.post('/api/auth/register', { name, email, password: 'Passw0rd1' });
  assert.equal(res.status, 201);
  return { c, email, id: res.data.user.id };
}
async function newProject(c, extra = {}) {
  const res = await c.post('/api/projects', { name: `Test project ${crypto.randomBytes(3).toString('hex')}`, ...extra });
  assert.equal(res.status, 201);
  return res.data.id;
}

before(async () => {
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  await pool.query("DELETE FROM projects WHERE name LIKE 'Test project %'");
  await pool.query("DELETE FROM users WHERE email LIKE 'test\\_%@example.com'");
  server.close();
  await pool.end();
});

// ---------------------------------------------------------------- Database
test('database connectivity', async () => {
  const res = await new Client().get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.data.database, 'connected');
});

// ---------------------------------------------------------------- Authentication
test('registration stores a bcrypt hash, never the plain password', async () => {
  const { email } = await newUser();
  const [[row]] = await pool.query('SELECT password_hash FROM users WHERE email = ?', [email]);
  assert.match(row.password_hash, /^\$2[aby]\$/);
  assert.notEqual(row.password_hash, 'Passw0rd1');
});

test('registration validation and duplicate email', async () => {
  const bad = await new Client().post('/api/auth/register', { name: 'A', email: 'bad', password: 'short' });
  assert.equal(bad.status, 400);
  assert.ok(bad.data.details.name && bad.data.details.email && bad.data.details.password);
  const { email } = await newUser();
  const dup = await new Client().post('/api/auth/register', { name: 'Other', email: email.toUpperCase(), password: 'Passw0rd1' });
  assert.equal(dup.status, 409);
});

test('login, session, logout; wrong credentials share one generic message', async () => {
  const { email } = await newUser();
  const c = new Client();
  assert.equal((await c.get('/api/auth/me')).data.user, null);
  assert.equal((await c.post('/api/auth/login', { email, password: 'Passw0rd1' })).status, 200);
  assert.equal((await c.get('/api/auth/me')).data.user.email, email);
  assert.equal((await c.post('/api/auth/logout')).status, 200);
  c.csrf = null;
  assert.equal((await c.get('/api/auth/me')).data.user, null);
  const wrong = await new Client().post('/api/auth/login', { email, password: 'Wrong1234' });
  const unknown = await new Client().post('/api/auth/login', { email: uniqueEmail(), password: 'Wrong1234' });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.data.error, unknown.data.error);
});

test('state-changing requests without a CSRF token are rejected', async () => {
  const res = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(res.status, 403);
});

test('protected endpoints require login', async () => {
  const c = new Client();
  for (const path of ['/api/projects', '/api/dashboard', '/api/projects/1', '/api/projects/1/tasks']) {
    assert.equal((await c.get(path)).status, 401, path);
  }
  assert.equal((await c.post('/api/projects', { name: 'X project' })).status, 401);
});

// ---------------------------------------------------------------- Projects
test('create, read, edit and delete a project', async () => {
  const { c } = await newUser();
  const id = await newProject(c, { description: 'About it', deadline: ymd(10) });
  const got = (await c.get(`/api/projects/${id}`)).data;
  assert.equal(got.project.my_role, 'owner');
  assert.equal(got.members.length, 1);
  assert.equal(got.stats.total, 0);
  const upd = await c.put(`/api/projects/${id}`, { name: 'Test project renamed', status: 'on_hold', deadline: ymd(20) });
  assert.equal(upd.status, 200);
  assert.equal((await c.get(`/api/projects/${id}`)).data.project.status, 'on_hold');
  assert.equal((await c.del(`/api/projects/${id}`)).status, 200);
  assert.equal((await c.get(`/api/projects/${id}`)).status, 404);
});

test('project validation rejects bad input', async () => {
  const { c } = await newUser();
  const res = await c.post('/api/projects', { name: 'A', status: 'nope', deadline: '2026-13-45' });
  assert.equal(res.status, 400);
  assert.ok(res.data.details.name && res.data.details.status && res.data.details.deadline);
});

test('project search and status filter only return my projects', async () => {
  const { c } = await newUser();
  const id = await newProject(c, { name: 'Test project zebra-unique' });
  const found = (await c.get('/api/projects?search=zebra-unique')).data.items;
  assert.equal(found.length, 1);
  assert.equal(found[0].id, id);
  assert.equal((await c.get('/api/projects?search=zebra-unique&status=completed')).data.items.length, 0);
  assert.equal((await c.get('/api/projects?search=Website')).data.items.length, 0); // other users' seed projects are invisible
});

// ---------------------------------------------------------------- Authorization
test('non-members cannot see or change a project (404)', async () => {
  const { c: owner } = await newUser();
  const { c: stranger } = await newUser();
  const id = await newProject(owner);
  assert.equal((await stranger.get(`/api/projects/${id}`)).status, 404);
  assert.equal((await stranger.get(`/api/projects/${id}/tasks`)).status, 404);
  assert.equal((await stranger.put(`/api/projects/${id}`, { name: 'Hacked name' })).status, 404);
  assert.equal((await stranger.del(`/api/projects/${id}`)).status, 404);
  assert.equal((await stranger.post(`/api/projects/${id}/tasks`, { title: 'Sneaky' })).status, 404);
});

test('members cannot edit/delete the project or add members (403)', async () => {
  const { c: owner } = await newUser();
  const { c: member, email } = await newUser('Member One');
  const id = await newProject(owner);
  assert.equal((await owner.post(`/api/projects/${id}/members`, { email })).status, 201);
  assert.equal((await member.get(`/api/projects/${id}`)).status, 200);
  assert.equal((await member.put(`/api/projects/${id}`, { name: 'Nope nope' })).status, 403);
  assert.equal((await member.del(`/api/projects/${id}`)).status, 403);
  assert.equal((await member.post(`/api/projects/${id}/members`, { email: uniqueEmail() })).status, 403);
});

// ---------------------------------------------------------------- Team members
test('add member by email, errors for unknown/duplicate, remove and leave', async () => {
  const { c: owner, id: ownerId } = await newUser();
  const { c: member, email, id: memberId } = await newUser('Member Two');
  const id = await newProject(owner);

  assert.equal((await owner.post(`/api/projects/${id}/members`, { email: uniqueEmail() })).status, 404);
  const added = await owner.post(`/api/projects/${id}/members`, { email });
  assert.equal(added.status, 201);
  assert.equal(added.data.items.length, 2);
  assert.equal((await owner.post(`/api/projects/${id}/members`, { email })).status, 409);
  assert.equal((await owner.post(`/api/projects/${id}/members`, { email: 'not-an-email' })).status, 400);

  assert.equal((await owner.del(`/api/projects/${id}/members/${ownerId}`)).status, 400); // owner cannot be removed
  assert.equal((await member.del(`/api/projects/${id}/members/${ownerId}`)).status, 400);
  assert.equal((await member.del(`/api/projects/${id}/members/${memberId}`)).status, 200); // leave
  assert.equal((await member.get(`/api/projects/${id}`)).status, 404);
});

test('removing a member unassigns their tasks', async () => {
  const { c: owner } = await newUser();
  const { email, id: memberId } = await newUser('Member Three');
  const id = await newProject(owner);
  await owner.post(`/api/projects/${id}/members`, { email });
  const task = (await owner.post(`/api/projects/${id}/tasks`, { title: 'Assigned task', assignee_id: memberId })).data.task;
  assert.equal(task.assignee_id, memberId);
  await owner.del(`/api/projects/${id}/members/${memberId}`);
  const after = (await owner.get(`/api/projects/${id}/tasks`)).data.items[0];
  assert.equal(after.assignee_id, null);
});

// ---------------------------------------------------------------- Tasks
test('create task with priority, deadline and assignee; defaults applied', async () => {
  const { c, id: uid } = await newUser();
  const pid = await newProject(c);
  const res = await c.post(`/api/projects/${pid}/tasks`, { title: 'Write docs', priority: 'high', due_date: ymd(5), assignee_id: uid, description: 'Details' });
  assert.equal(res.status, 201);
  const t = res.data.task;
  assert.equal(t.priority, 'high');
  assert.equal(t.due_date, ymd(5));
  assert.equal(t.status, 'pending');
  assert.equal(t.assignee_name, 'Test User');
  const dflt = (await c.post(`/api/projects/${pid}/tasks`, { title: 'Defaults only' })).data.task;
  assert.equal(dflt.priority, 'medium');
  assert.equal(dflt.assignee_id, null);
});

test('task validation: title, priority, status, date and assignee membership', async () => {
  const { c } = await newUser();
  const { id: outsider } = await newUser();
  const pid = await newProject(c);
  const bad = await c.post(`/api/projects/${pid}/tasks`, { title: 'x', priority: 'urgent', status: 'done', due_date: '31/12/2026' });
  assert.equal(bad.status, 400);
  assert.ok(bad.data.details.title && bad.data.details.priority && bad.data.details.status && bad.data.details.due_date);
  const notMember = await c.post(`/api/projects/${pid}/tasks`, { title: 'Valid title', assignee_id: outsider });
  assert.equal(notMember.status, 400);
  assert.ok(notMember.data.details.assignee_id);
});

test('update task and track progress through all three statuses', async () => {
  const { c } = await newUser();
  const pid = await newProject(c);
  const t = (await c.post(`/api/projects/${pid}/tasks`, { title: 'Progress task' })).data.task;
  const upd = await c.put(`/api/tasks/${t.id}`, { title: 'Progress task v2', priority: 'low', status: 'pending', due_date: ymd(3) });
  assert.equal(upd.data.task.title, 'Progress task v2');
  assert.equal((await c.patch(`/api/tasks/${t.id}/status`, { status: 'in_progress' })).data.task.status, 'in_progress');
  const done = (await c.patch(`/api/tasks/${t.id}/status`, { status: 'completed' })).data.task;
  assert.equal(done.status, 'completed');
  assert.ok(done.completed_at);
  const reopened = (await c.patch(`/api/tasks/${t.id}/status`, { status: 'pending' })).data.task;
  assert.equal(reopened.completed_at, null);
  assert.equal((await c.patch(`/api/tasks/${t.id}/status`, { status: 'finished' })).status, 400);
});

test('task filters: status, priority, assignee, overdue, search; sorting', async () => {
  const { c, id: uid } = await newUser();
  const pid = await newProject(c);
  const mk = (b) => c.post(`/api/projects/${pid}/tasks`, b);
  await mk({ title: 'Alpha report', priority: 'high', due_date: ymd(9), assignee_id: uid });
  await mk({ title: 'Bravo overdue', priority: 'low', due_date: ymd(-3) });
  await mk({ title: 'Charlie done', priority: 'medium', status: 'completed', due_date: ymd(-10) });
  const list = async (q) => (await c.get(`/api/projects/${pid}/tasks?${q}`)).data.items.map((t) => t.title);

  assert.equal((await list('')).length, 3);
  assert.deepEqual(await list('status=completed'), ['Charlie done']);
  assert.deepEqual(await list('priority=high'), ['Alpha report']);
  assert.deepEqual(await list('assignee=me'), ['Alpha report']);
  assert.deepEqual(await list('assignee=unassigned'), ['Charlie done', 'Bravo overdue'].sort((a, b) => (a === 'Charlie done' ? -1 : 1)));
  assert.deepEqual(await list('overdue=1'), ['Bravo overdue']); // completed tasks are never "overdue"
  assert.deepEqual(await list('search=alpha'), ['Alpha report']);
  assert.deepEqual((await list('sort=priority'))[0], 'Alpha report');
});

test('task deletion: creator or owner only', async () => {
  const { c: owner } = await newUser();
  const { c: m1, email: e1 } = await newUser('Member A');
  const { c: m2, email: e2 } = await newUser('Member B');
  const pid = await newProject(owner);
  await owner.post(`/api/projects/${pid}/members`, { email: e1 });
  await owner.post(`/api/projects/${pid}/members`, { email: e2 });
  const t = (await m1.post(`/api/projects/${pid}/tasks`, { title: 'Made by member A' })).data.task;
  assert.equal((await m2.del(`/api/tasks/${t.id}`)).status, 403); // another member
  assert.equal((await m1.del(`/api/tasks/${t.id}`)).status, 200); // creator
  const t2 = (await m1.post(`/api/projects/${pid}/tasks`, { title: 'Second task' })).data.task;
  assert.equal((await owner.del(`/api/tasks/${t2.id}`)).status, 200); // owner
});

test("a stranger cannot read, change or delete another project's task", async () => {
  const { c: owner } = await newUser();
  const { c: stranger } = await newUser();
  const pid = await newProject(owner);
  const t = (await owner.post(`/api/projects/${pid}/tasks`, { title: 'Private task' })).data.task;
  assert.equal((await stranger.put(`/api/tasks/${t.id}`, { title: 'Hijacked' })).status, 404);
  assert.equal((await stranger.patch(`/api/tasks/${t.id}/status`, { status: 'completed' })).status, 404);
  assert.equal((await stranger.del(`/api/tasks/${t.id}`)).status, 404);
});

// ---------------------------------------------------------------- Dashboard and statistics
test('project statistics and percent complete', async () => {
  const { c } = await newUser();
  const pid = await newProject(c);
  await c.post(`/api/projects/${pid}/tasks`, { title: 'Done one', status: 'completed' });
  await c.post(`/api/projects/${pid}/tasks`, { title: 'Working', status: 'in_progress' });
  await c.post(`/api/projects/${pid}/tasks`, { title: 'Late task', due_date: ymd(-2) });
  await c.post(`/api/projects/${pid}/tasks`, { title: 'Waiting' });
  const s = (await c.get(`/api/projects/${pid}`)).data.stats;
  assert.deepEqual([s.total, s.completed, s.in_progress, s.pending, s.overdue, s.percent], [4, 1, 1, 2, 1, 25]);
  const card = (await c.get('/api/projects')).data.items.find((p) => p.id === pid);
  assert.equal(card.percent, 25);
});

test('dashboard aggregates only my projects and my open tasks', async () => {
  const { c, id: uid } = await newUser();
  const empty = (await c.get('/api/dashboard')).data;
  assert.equal(empty.projects, 0);
  assert.equal(empty.tasks.total, 0);
  const pid = await newProject(c);
  await c.post(`/api/projects/${pid}/tasks`, { title: 'Mine open', assignee_id: uid, due_date: ymd(2) });
  await c.post(`/api/projects/${pid}/tasks`, { title: 'Mine done', assignee_id: uid, status: 'completed' });
  const d = (await c.get('/api/dashboard')).data;
  assert.equal(d.projects, 1);
  assert.equal(d.tasks.total, 2);
  assert.equal(d.my_open_tasks, 1);
  assert.equal(d.my_tasks[0].title, 'Mine open');
  assert.equal(d.recent_projects[0].id, pid);
});

test('seeded demo account sees its demo projects', async () => {
  const c = new Client();
  assert.equal((await c.post('/api/auth/login', { email: 'grace@teamtrack.test', password: 'Demo@12345' })).status, 200);
  const names = (await c.get('/api/projects')).data.items.map((p) => p.name);
  assert.ok(names.includes('Website Redesign') && names.includes('Mobile App Launch'));
});
