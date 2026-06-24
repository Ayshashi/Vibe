// gradClass() and avatarLetter() are already defined globally in api.js

// ─── Trash icon SVG (reusable) ─────────────────────────────
const TRASH_SVG = `<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>`;

// ─── Delete Modal State ────────────────────────────────────
let _deleteCallback = null;

function openDeleteModal(title, desc, onConfirm) {
  _deleteCallback = onConfirm;
  document.getElementById('delete-modal-title').textContent = title;
  document.getElementById('delete-modal-desc').textContent = desc;
  document.getElementById('delete-modal-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeDeleteModal() {
  _deleteCallback = null;
  document.getElementById('delete-modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

function confirmDelete() {
  const cb = _deleteCallback;
  closeDeleteModal();
  if (cb) cb();
}

// ─── Boot ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();
  buildNav('');
  const params = new URLSearchParams(window.location.search);
  const postId = params.get('id');
  if (!postId) { window.location.href = 'index.html'; return; }
  const user = getUser();
  setAvatarEl(document.getElementById('comment-avatar'), user, 'avatar-sm');


  document.getElementById('delete-confirm-btn').addEventListener('click', confirmDelete);
  document.getElementById('delete-cancel-btn').addEventListener('click', closeDeleteModal);
  document.getElementById('delete-close-btn').addEventListener('click', closeDeleteModal);
  document.getElementById('delete-modal-overlay').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeDeleteModal();
  });

  document.getElementById('submit-comment').addEventListener('click', () => submitComment(postId, user));
  document.getElementById('comment-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitComment(postId, user); }
  });

  await loadPost(postId, user);
  await loadComments(postId, user);
});

async function loadPost(postId, user) {
  const loader = document.getElementById('post-loader');
  const detail = document.getElementById('post-detail');
  const wrap = document.getElementById('comments-wrap');
  try {
    const post = await Posts.getOne(postId);
    document.title = `Vibe — @${post.author.username}`;
    const isOwner = user && post.author.id === user.id;

    detail.innerHTML = `
      <div class="post-header">
        ${avatarHtml(post.author, 'avatar-md')}
        <div style="flex:1;margin-left:2px;">
          <a href="profile.html?id=${post.author.id}" class="post-username">${post.author.username}</a>
          <div class="post-time">${timeAgo(post.created_at)}</div>
        </div>
        ${isOwner ? `<button class="btn-icon-delete" onclick="deleteThisPost(${post.id})" title="Delete post">${TRASH_SVG}</button>` : ''}
      </div>
      <div class="post-text-content" style="font-size:15px;line-height:1.6;">${escapeHtml(post.content)}</div>
      ${post.image ? `
      <div class="post-image">
        <img src="${post.image}" alt="Post image">
      </div>` : ''}
      <div class="post-actions-bar">
        <button class="action-icon ${post.liked_by_user ? 'liked' : ''}" id="like-btn" onclick="likePost(${post.id}, this)">
          <svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </button>
        <button class="action-icon" onclick="document.getElementById('comment-input').focus()">
          <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </button>
      </div>
      <div class="post-likes" id="like-count">${post.likes_count} like${post.likes_count !== 1 ? 's' : ''}</div>
      <div class="post-time-bottom">${new Date(post.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</div>`;

    loader.style.display = 'none';
    detail.style.display = '';
    wrap.style.display = '';
  } catch (err) {
    loader.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

async function loadComments(postId, user) {
  const list = document.getElementById('comments-list');
  const title = document.getElementById('comments-title');
  try {
    const comments = await Comments.getForPost(postId);
    title.textContent = `${comments.length} comment${comments.length !== 1 ? 's' : ''}`;
    if (!comments.length) {
      list.innerHTML = '<div class="empty-state" style="padding:20px;"><p>No comments yet.</p></div>';
      return;
    }
    list.innerHTML = comments.map(c => renderComment(c, user)).join('');
  } catch (err) {
    list.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

function renderComment(c, user) {
  const isOwner = user && c.author.id === user.id;
  return `
    <div class="comment-row" id="comment-${c.id}">
      ${avatarHtml(c.author, 'avatar-sm')}
      <div class="comment-body">
        <span class="comment-author"><a href="profile.html?id=${c.author.id}" style="color:var(--text)">${c.author.username}</a></span>
        <span class="comment-text"> ${escapeHtml(c.content)}</span>
        <div class="comment-meta">
          <span>${timeAgo(c.created_at)}</span>
          ${isOwner ? `<button class="comment-del-icon" onclick="deleteComment(${c.id})" title="Delete comment">${TRASH_SVG}</button>` : ''}
        </div>
      </div>
    </div>
    <div class="comments-divider"></div>`;
}

async function submitComment(postId, user) {
  const input = document.getElementById('comment-input');
  const content = input.value.trim();
  if (!content) return;
  const btn = document.getElementById('submit-comment');
  btn.disabled = true;
  try {
    const c = await Comments.create(postId, content);
    input.value = ''; input.style.height = 'auto';
    const list = document.getElementById('comments-list');
    const empty = list.querySelector('.empty-state');
    if (empty) list.innerHTML = '';
    list.insertAdjacentHTML('afterbegin', renderComment(c, user));
    const title = document.getElementById('comments-title');
    const count = list.querySelectorAll('.comment-row').length;
    title.textContent = `${count} comment${count !== 1 ? 's' : ''}`;
  } catch (err) { alert(err.message); }
  finally { btn.disabled = false; }
}

async function deleteComment(id) {
  openDeleteModal(
    'Delete comment?',
    'This comment will be permanently removed.',
    async () => {
      try {
        await Comments.delete(id);
        document.getElementById(`comment-${id}`)?.nextElementSibling?.remove();
        document.getElementById(`comment-${id}`)?.remove();
        const count = document.querySelectorAll('.comment-row').length;
        document.getElementById('comments-title').textContent = `${count} comment${count !== 1 ? 's' : ''}`;
      } catch (err) { alert(err.message); }
    }
  );
}

async function deleteThisPost(id) {
  openDeleteModal(
    'Delete this post?',
    "This can't be undone. The post will be gone for everyone on Vibe.",
    async () => {
      try { await Posts.delete(id); window.location.href = 'index.html'; }
      catch (err) { alert(err.message); }
    }
  );
}

async function likePost(id, btn) {
  try {
    const data = await Posts.like(id);
    btn.classList.toggle('liked', data.liked);
    document.getElementById('like-count').textContent = `${data.likes_count} like${data.likes_count !== 1 ? 's' : ''}`;
  } catch (err) { console.error(err); }
}

function escapeHtml(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }