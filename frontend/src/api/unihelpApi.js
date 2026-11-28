const API_BASE = '/api';

function readCookie(name) {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const prefix = `${name}=`;
  const match = document.cookie
    .split(';')
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(prefix));
  return match ? decodeURIComponent(match.slice(prefix.length)) : null;
}

async function parseJsonSafe(response) {
  if (response.status === 204 || response.status === 205) return null;
  if (typeof response.text === 'function') {
    const raw = await response.text();
    if (!raw || !raw.trim()) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (typeof response.json === 'function') {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }
  return null;
}

async function apiRequest(path, { method = 'GET', body, headers = {}, isMultipart = false } = {}) {
  const finalHeaders = { ...headers };
  if (!isMultipart && body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }
  if (method !== 'GET' && method !== 'HEAD') {
    const csrfToken = readCookie('XSRF-TOKEN');
    if (csrfToken) {
      finalHeaders['X-XSRF-TOKEN'] = csrfToken;
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers: finalHeaders,
    body: isMultipart ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    const problem = await parseJsonSafe(response);
    if (problem && typeof problem === 'object') {
      detail = problem.detail || problem.message || detail;
    }
    const error = new Error(detail);
    error.status = response.status;
    error.problem = problem;
    throw error;
  }

  return parseJsonSafe(response);
}

function buildPostFormData(postWriteRequest, imageFile) {
  const formData = new FormData();
  formData.append(
    'post',
    new Blob([JSON.stringify(postWriteRequest)], { type: 'application/json' }),
  );
  if (imageFile) {
    formData.append('image', imageFile);
  }
  return formData;
}

// Session & CSRF bootstrap
export const initCsrf = () => apiRequest('/auth/csrf');

export const getCurrentUser = () => apiRequest('/auth/me');

// UC1: Authentication & Verification (§2.3.1, FR-01..FR-05)
export const register = (registerRequest) =>
  apiRequest('/auth/register', { method: 'POST', body: registerRequest });

export const verifyEmail = (token) =>
  apiRequest(`/auth/verify?${new URLSearchParams({ token }).toString()}`);

export const login = (loginRequest) =>
  apiRequest('/auth/login', { method: 'POST', body: loginRequest });

export const logout = () =>
  apiRequest('/auth/logout', { method: 'POST' });

// UC2 & UC3: Posts, Feed & Search (§2.3.2, FR-09..FR-17)
export function searchPosts(criteria = {}) {
  const params = new URLSearchParams();
  const { keyword, category, subtype, status = 'ACTIVE', from, to, page = 0 } = criteria;
  if (keyword) params.set('keyword', keyword);
  if (category) params.set('category', category);
  if (subtype) params.set('subtype', subtype);
  if (status) params.set('status', status);
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  params.set('page', String(page));
  return apiRequest(`/posts?${params.toString()}`);
}

export const getPostDetail = (postId) =>
  apiRequest(`/posts/${encodeURIComponent(postId)}`);

export const createPost = (postWriteRequest, imageFile = null) =>
  apiRequest('/posts', {
    method: 'POST',
    body: buildPostFormData(postWriteRequest, imageFile),
    isMultipart: true,
  });

export const updatePost = (postId, postWriteRequest, imageFile = null) =>
  apiRequest(`/posts/${encodeURIComponent(postId)}`, {
    method: 'PUT',
    body: buildPostFormData(postWriteRequest, imageFile),
    isMultipart: true,
  });

export const deletePost = (postId) =>
  apiRequest(`/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });

export const resolvePost = (postId) =>
  apiRequest(`/posts/${encodeURIComponent(postId)}/resolve`, { method: 'PATCH' });

// UC3: Anonymous In-App Messaging (§2.3.3, FR-19..FR-21)
export const startConversation = (postId, startConversationRequest) =>
  apiRequest(`/posts/${encodeURIComponent(postId)}/conversations`, {
    method: 'POST',
    body: startConversationRequest,
  });

export const listConversations = () =>
  apiRequest('/conversations');

export const getConversationMessages = (conversationId) =>
  apiRequest(`/conversations/${encodeURIComponent(conversationId)}/messages`);

export const sendMessage = (conversationId, sendMessageRequest) =>
  apiRequest(`/conversations/${encodeURIComponent(conversationId)}/messages`, {
    method: 'POST',
    body: sendMessageRequest,
  });

// UC4: Reporting & Admin Moderation (§2.3.4, FR-25..FR-28)
export const submitReport = (postId, createReportRequest) =>
  apiRequest(`/posts/${encodeURIComponent(postId)}/reports`, {
    method: 'POST',
    body: createReportRequest,
  });

export const listReportedPosts = (page = 0) =>
  apiRequest(`/admin/reports?${new URLSearchParams({ page: String(page) }).toString()}`);

export const listAuditLog = (page = 0) =>
  apiRequest(`/admin/audit-log?${new URLSearchParams({ page: String(page) }).toString()}`);

export const moderatePost = (postId, action) =>
  apiRequest(`/admin/posts/${encodeURIComponent(postId)}`, {
    method: 'PATCH',
    body: { action },
  });

export const setUserSuspension = (userId, suspended) =>
  apiRequest(`/admin/users/${encodeURIComponent(userId)}/suspension`, {
    method: 'PATCH',
    body: { suspended },
  });
