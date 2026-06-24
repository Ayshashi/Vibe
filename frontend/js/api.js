// ─── Config ──────────────────────────────────────────────
const API_BASE = 'http://localhost:8000/api';

// ─── Dark mode (persists across pages) ───────────────────
function initTheme() {
  const saved = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  // update icon if present
  const icon = document.getElementById('theme-icon');
  if (icon) icon.innerHTML = next === 'dark' ? moonIcon() : sunIcon();
}
function moonIcon() {
  return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
}
function sunIcon() {
  return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
}
initTheme();

// ─── Auth helpers ─────────────────────────────────────────
function getToken() { return localStorage.getItem('token'); }
function getUser() { const u = localStorage.getItem('user'); return u ? JSON.parse(u) : null; }
function setAuth(token, user) { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); }
function clearAuth() { localStorage.removeItem('token'); localStorage.removeItem('user'); }
function isLoggedIn() { return !!getToken(); }
function requireAuth() { if (!isLoggedIn()) window.location.href = 'login.html'; }

// ─── Base fetch wrapper ───────────────────────────────────
async function apiFetch(endpoint, options = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Token ${token}`;

  // Don't set Content-Type if sending FormData (browser sets it with boundary)
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: { ...headers, ...options.headers },
  });

  if (response.status === 401) { clearAuth(); window.location.href = 'login.html'; return; }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg = data.detail || data.non_field_errors?.[0] || Object.values(data)?.[0]?.[0] || 'Something went wrong.';
    throw new Error(msg);
  }
  return data;
}

// ─── Auth ─────────────────────────────────────────────────
const Auth = {
  async register(username, email, password, password2) {
    return apiFetch('/auth/register/', { method: 'POST', body: JSON.stringify({ username, email, password, password2 }) });
  },
  async login(username, password) {
    return apiFetch('/auth/login/', { method: 'POST', body: JSON.stringify({ username, password }) });
  },
  async logout() {
    await apiFetch('/auth/logout/', { method: 'POST' }).catch(() => { });
    clearAuth();
    window.location.href = 'login.html';
  },
};

// ─── Posts ────────────────────────────────────────────────
const Posts = {
  async getAll() { return apiFetch('/posts/'); },
  async getFeed() { return apiFetch('/posts/feed/'); },
  async getOne(id) { return apiFetch(`/posts/${id}/`); },
  async getUserPosts(uid) { return apiFetch(`/posts/?author=${uid}`); },
  async create(content, imageFile, videoFile, bgColor) {
    if (imageFile || videoFile || bgColor) {
      const fd = new FormData();
      fd.append('content', content);
      if (imageFile) fd.append('image', imageFile);
      if (videoFile) fd.append('video', videoFile);
      if (bgColor) fd.append('bg_color', bgColor);
      return apiFetch('/posts/', { method: 'POST', body: fd });
    }
    return apiFetch('/posts/', { method: 'POST', body: JSON.stringify({ content }) });
  },
  async delete(id) { return apiFetch(`/posts/${id}/`, { method: 'DELETE' }); },
  async like(id) { return apiFetch(`/posts/${id}/like/`, { method: 'POST' }); },
  async getLikes(id) { return apiFetch(`/posts/${id}/likes/`); },
};

// ─── Comments ─────────────────────────────────────────────
const Comments = {
  async getForPost(postId) { return apiFetch(`/comments/?post=${postId}`); },
  async create(postId, content) { return apiFetch('/comments/', { method: 'POST', body: JSON.stringify({ post: postId, content }) }); },
  async delete(id) { return apiFetch(`/comments/${id}/`, { method: 'DELETE' }); },
};

// ─── Users ────────────────────────────────────────────────
const Users = {
  async getProfile(userId) { return apiFetch(`/users/${userId}/`); },
  async updateProfile(data) {
    if (data instanceof FormData) {
      return apiFetch('/users/me/', { method: 'PATCH', body: data });
    }
    return apiFetch('/users/me/', { method: 'PATCH', body: JSON.stringify(data) });
  },
  async updateBio(bio) { return apiFetch('/users/me/', { method: 'PATCH', body: JSON.stringify({ bio }) }); },
  async follow(userId) { return apiFetch(`/users/${userId}/follow/`, { method: 'POST' }); },
  async unfollow(userId) { return apiFetch(`/users/${userId}/unfollow/`, { method: 'POST' }); },
  async removeFollower(userId) { return apiFetch(`/users/${userId}/remove-follower/`, { method: 'POST' }); },
  async search(q) { return apiFetch(`/users/search/?q=${encodeURIComponent(q)}`); },
  async getFollowers(userId) { return apiFetch(`/users/${userId}/followers/`); },
  async getFollowing(userId) { return apiFetch(`/users/${userId}/following/`); },
};

// ─── UI helpers ───────────────────────────────────────────
function showAlert(containerId, message, type = 'error') {
  const el = document.getElementById(containerId);
  if (el) el.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
}
function clearAlert(containerId) {
  const el = document.getElementById(containerId);
  if (el) el.innerHTML = '';
}
function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
function avatarLetter(username) { return (username || '?')[0].toUpperCase(); }

// Renders an avatar as HTML: real photo if user.avatar is set, otherwise the letter circle.
function avatarHtml(u, sizeClass) {
  const username = u?.username || '';
  const cls = `avatar ${sizeClass} ${gradClass(username)}`;
  if (u?.avatar) {
    return `<div class="${cls}"><img src="${u.avatar}" alt="${escapeHtml(username)}" /></div>`;
  }
  return `<div class="${cls}">${avatarLetter(username)}</div>`;
}
// Same thing, but updates an existing DOM element in place.
function setAvatarEl(el, u, sizeClass) {
  if (!el) return;
  el.className = `avatar ${sizeClass} ${gradClass(u?.username || '')}`;
  el.innerHTML = u?.avatar ? `<img src="${u.avatar}" alt="" />` : avatarLetter(u?.username);
}
// Patches the cached user in localStorage (e.g. after username/avatar changes) without re-login.
function mergeUser(patch) {
  const merged = { ...(getUser() || {}), ...patch };
  localStorage.setItem('user', JSON.stringify(merged));
  return merged;
}
function escapeHtml(s) {
  if (!s) return '';
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2500);
}

// ─── Likes modal ──────────────────────────────────────────
function showLikesModal(postId) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <span>Likes</span>
        <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">×</button>
      </div>
      <div class="modal-body" id="likes-modal-body">
        <div class="loader"><div class="spinner"></div></div>
      </div>
    </div>`;
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);

  Posts.getLikes(postId).then(data => {
    const body = document.getElementById('likes-modal-body');
    const users = Array.isArray(data) ? data : (data.users || data.results || []);
    if (!users.length) {
      body.innerHTML = '<div class="empty-state" style="padding:20px;"><p>No likes yet.</p></div>';
      return;
    }
    body.innerHTML = users.map(u => `
      <a href="profile.html?id=${u.id}" class="modal-user-row" onclick="document.querySelector('.modal-overlay').remove()">
        ${avatarHtml(u, 'avatar-sm')}
        <span class="modal-user-name">${escapeHtml(u.username)}</span>
      </a>`).join('');
  }).catch(() => {
    const body = document.getElementById('likes-modal-body');
    if (body) body.innerHTML = '<div style="padding:16px;color:var(--muted);font-size:13px;text-align:center;">Could not load likes.</div>';
  });
}

// ─── Gradient helper ──────────────────────────────────────
const GRAD_CLASSES = ['', 'grad-b', 'grad-g', 'grad-p', 'grad-t'];
function gradClass(u) { let h = 0; for (let c of (u || '')) h = (h * 31 + c.charCodeAt(0)) & 0xff; return GRAD_CLASSES[h % GRAD_CLASSES.length]; }

// ─── Build left nav ───────────────────────────────────────
function buildNav(activePage) {
  const user = getUser();
  const nav = document.getElementById('left-nav');
  if (!nav) return;
  const theme = localStorage.getItem('theme') || 'light';

  nav.innerHTML = `
    <a class="nav-logo" href="index.html">Vibe</a>
    <div class="nav-items">
      <a href="index.html" class="nav-item ${activePage === 'home' ? 'active' : ''}">
        <svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        <span>Home</span>
      </a>
      <a href="search.html" class="nav-item ${activePage === 'search' ? 'active' : ''}">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <span>Search</span>
      </a>
      <a href="create-post.html" class="nav-item ${activePage === 'create' ? 'active' : ''}">
        <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19" stroke-width="2" stroke-linecap="round"/><line x1="5" y1="12" x2="19" y2="12" stroke-width="2" stroke-linecap="round"/></svg>
        <span>Create</span>
      </a>
      <button class="nav-item" id="theme-toggle-btn" onclick="toggleTheme()">
        <span id="theme-icon">${theme === 'dark' ? moonIcon() : sunIcon()}</span>
        <span>${theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
      </button>
    </div>
    <div class="nav-bottom">
      <a href="profile.html?id=${user?.id}" class="nav-item ${activePage === 'profile' ? 'active' : ''}">
        <svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        <span>Profile</span>
      </a>
      <button class="nav-item" onclick="Auth.logout()">
        <svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        <span>Log out</span>
      </button>
    </div>`;
}
function showFollowListModal(title, fetchFn) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <span>${escapeHtml(title)}</span>
        <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">×</button>
      </div>
      <div class="modal-body" id="follow-modal-body">
        <div class="loader"><div class="spinner"></div></div>
      </div>
    </div>`;
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);

  fetchFn().then(users => {
    const body = document.getElementById('follow-modal-body');
    const currentUser = getUser();
    const isOwnFollowers = title === 'Followers' && window.currentProfileId && String(window.currentProfileId) === String(currentUser?.id);
    if (!users.length) {
      body.innerHTML = '<div class="empty-state" style="padding:20px;"><p>Nobody here yet.</p></div>';
      return;
    }
    body.innerHTML = users.map(u => `
    <div class="modal-user-row" id="follower-row-${u.id}">
      <a href="profile.html?id=${u.id}" onclick="document.querySelector('.modal-overlay').remove()">
        ${avatarHtml(u, 'avatar-sm')}
      </a>
      <a href="profile.html?id=${u.id}" class="modal-user-name" onclick="document.querySelector('.modal-overlay').remove()">
        ${escapeHtml(u.username)}
      </a>
      ${isOwnFollowers ? `
        <button class="btn-gray" style="font-size:12px;padding:4px 10px;margin-left:auto;"
          onclick="removeFollower(${u.id}, this)">Remove</button>` : ''}
    </div>`).join('');
  });
}
async function removeFollower(userId, btn) {
  btn.disabled = true;
  btn.textContent = 'Removing…';
  try {
    await Users.removeFollower(userId);
    document.getElementById(`follower-row-${userId}`)?.remove();
    const el = document.getElementById('p-followers');
    if (el) el.textContent = Math.max(0, parseInt(el.textContent) - 1);
  } catch (err) {
    alert(err.message);
    btn.disabled = false;
    btn.textContent = 'Remove';
  }
}
// Wire up logout buttons on any page
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('#logout-btn').forEach(btn => btn.addEventListener('click', Auth.logout));
});