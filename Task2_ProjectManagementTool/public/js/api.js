// Thin fetch wrapper: JSON in/out, CSRF header on every write, readable errors.
let csrfToken = null;

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details || null; // { field: message } from server-side validation
  }
}

const getCsrf = async (refresh = false) => {
  if (!csrfToken || refresh) {
    const res = await fetch('/api/csrf-token', { credentials: 'same-origin' });
    csrfToken = (await res.json()).csrfToken;
  }
  return csrfToken;
};

export const resetCsrf = () => { csrfToken = null; };

export async function api(path, { method = 'GET', body, form } = {}) {
  const options = { method, credentials: 'same-origin', headers: {} };
  const isWrite = method !== 'GET';
  if (isWrite) options.headers['X-CSRF-Token'] = await getCsrf();
  if (form) options.body = form; // FormData (image upload): browser sets the content type
  else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, options);
    // The session (and its token) may have changed, e.g. after logout: refresh once and retry.
    if (res.status === 403 && isWrite) {
      options.headers['X-CSRF-Token'] = await getCsrf(true);
      res = await fetch(`/api${path}`, options);
    }
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new ApiError(res.status, (data && data.error) || 'Something went wrong', data && data.details);
  return data;
}
