let currentTab = 'all';

document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();
  buildNav('home');

  const params = new URLSearchParams(window.location.search);
  if (params.has('tab')) {
    const tab = params.get('tab');
    if (tab === 'feed' || tab === 'all') currentTab = tab;
  }

  document.getElementById('tab-feed').className = currentTab === 'feed' ? 'btn-blue' : 'btn-gray';
  document.getElementById('tab-all').className = currentTab === 'all' ? 'btn-blue' : 'btn-gray';

  const user = getUser();
  document.getElementById('sidebar-name').textContent = user?.username || '';
  document.getElementById('sidebar-handle').textContent = `@${user?.username || ''}`;
  setAvatarEl(document.getElementById('sidebar-avatar'), user, 'avatar-lg');
  document.getElementById('sidebar-avatar-link').href = `profile.html?id=${user?.id}`;
  Stories.initStoriesBar(user);

  loadSidebarStats(user?.id);
  loadSuggestions();
  await loadPosts();

  // Delete modal wiring
  document.getElementById('feed-delete-confirm-btn').addEventListener('click', confirmFeedDelete);
  document.getElementById('feed-delete-cancel-btn').addEventListener('click', closeFeedDeleteModal);
  document.getElementById('feed-delete-close-btn').addEventListener('click', closeFeedDeleteModal);
  document.getElementById('feed-delete-modal-overlay').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeFeedDeleteModal();
  });
});

// ─── Delete Modal ──────────────────────────────────────────
let _feedDeleteCallback = null;

function openFeedDeleteModal(onConfirm) {
  _feedDeleteCallback = onConfirm;
  document.getElementById('feed-delete-modal-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeFeedDeleteModal() {
  _feedDeleteCallback = null;
  document.getElementById('feed-delete-modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

function confirmFeedDelete() {
  const cb = _feedDeleteCallback;
  closeFeedDeleteModal();
  if (cb) cb();
}

async function loadSidebarStats(userId) {
  if (!userId) return;
  try {
    const profile = await Users.getProfile(userId);
    document.getElementById('s-posts').textContent = profile.posts_count ?? 0;
    document.getElementById('s-followers').textContent = profile.followers_count ?? 0;
    document.getElementById('s-following').textContent = profile.following_count ?? 0;
    setAvatarEl(document.getElementById('sidebar-avatar'), profile, 'avatar-lg');
    document.getElementById('sidebar-name').textContent = profile.username || '';
    document.getElementById('sidebar-handle').textContent = `@${profile.username || ''}`;
  } catch (_) { }
}

async function loadSuggestions() {
  const container = document.getElementById('suggestions-list');
  try {
    const user = getUser();
    const users = await Users.search('');
    const filtered = users
      .filter(u => String(u.id) !== String(user?.id) && !u.is_following);

    // Shuffle randomly then pick 3
    const shuffled = filtered.sort(() => Math.random() - 0.5).slice(0, 3);

    if (!shuffled.length) {
      container.innerHTML = '<p style="font-size:13px;color:var(--muted);text-align:center;">No suggestions yet</p>';
      return;
    }
    container.innerHTML = shuffled.map(u => `
      <div class="suggest-item">
        <a href="profile.html?id=${u.id}">${avatarHtml(u, 'avatar-sm')}</a>
        <div class="sug-info">
          <div class="sug-name"><a href="profile.html?id=${u.id}" style="color:var(--text)">${escapeHtml(u.username)}</a></div>
          <div class="sug-sub">Suggested for you</div>
        </div>
        <button class="btn-text" style="font-size:12px;" onclick="quickFollow(${u.id}, this)">Follow</button>
      </div>`).join('');
  } catch (_) { container.innerHTML = ''; }
}

async function quickFollow(id, btn) {
  try {
    const data = await Users.follow(id);
    btn.textContent = data.is_following ? 'Following' : 'Follow';
    btn.style.color = data.is_following ? 'var(--muted)' : '';
  } catch (_) { }
}

function switchTab(tab) {
  currentTab = tab;
  document.getElementById('tab-feed').className = tab === 'feed' ? 'btn-blue' : 'btn-gray';
  document.getElementById('tab-all').className = tab === 'all' ? 'btn-blue' : 'btn-gray';
  loadPosts();
}

async function loadPosts() {
  const container = document.getElementById('posts-container');
  container.innerHTML = '<div class="loader"><div class="spinner"></div></div>';
  try {
    const posts = currentTab === 'feed' ? await Posts.getFeed() : await Posts.getAll();
    if (!posts.length) {
      container.innerHTML = `<div class="empty-state"><div class="ei">📭</div><p>${currentTab === 'feed' ? 'Follow people to see their posts here.' : 'No posts yet — be the first!'}</p></div>`;
      return;
    }
    container.innerHTML = posts.map(renderPost).join('');

    const hash = window.location.hash;
    if (hash && hash.startsWith('#post-')) {
      const el = document.querySelector(hash);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
        el.style.outline = '2px solid var(--blue)';
        el.style.borderRadius = 'var(--radius)';
        setTimeout(() => { el.style.outline = ''; }, 2500);
      }
      history.replaceState(null, '', window.location.pathname);
    }
  } catch (err) {
    container.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

const TRASH_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>`;

function renderPost(post) {
  const user = getUser();
  const isOwner = user && post.author.id === user.id;
  const hasImage = post.image;
  const hasBg = post.bg_color && post.content;

  return `
    <div class="post-card" id="post-${post.id}" onclick="navigateToPost(event, ${post.id})" style="cursor:pointer;">
      <div class="post-header">
        <a href="profile.html?id=${post.author.id}" onclick="event.stopPropagation()">${avatarHtml(post.author, 'avatar-sm')}</a>
        <div style="flex:1;margin-left:6px;">
          <a href="profile.html?id=${post.author.id}" class="post-username" onclick="event.stopPropagation()">${escapeHtml(post.author.username)}</a>
          <div class="post-time">${timeAgo(post.created_at)}</div>
        </div>
        ${isOwner ? `
        <button class="btn-icon-delete" onclick="event.stopPropagation();deletePost(${post.id})" title="Delete post" style="width:30px;height:30px;border-radius:8px;">
          ${TRASH_SVG}
        </button>` : ''}
      </div>

      ${hasImage ? `<div class="post-image"><img src="${post.image}" alt="Post image" loading="lazy" /></div>` : ''}

      ${hasBg
      ? `<div class="post-text-content post-text-bg" style="background:${post.bg_color};">${escapeHtml(post.content)}</div>`
      : `<div class="post-text-content">${escapeHtml(post.content)}</div>`
    }

      <div class="post-actions-bar">
        <button class="action-icon ${post.liked_by_user ? 'liked' : ''}" onclick="event.stopPropagation();likePost(${post.id}, this)" aria-label="Like">
          <svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </button>
        <a href="post.html?id=${post.id}" class="action-icon" aria-label="Comment" onclick="event.stopPropagation()">
          <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </a>
      
      </div>

      <div class="post-likes" onclick="event.stopPropagation();showLikesModal(${post.id})" id="likes-${post.id}">
        ${post.likes_count} like${post.likes_count !== 1 ? 's' : ''}
      </div>

      ${post.comments_count > 0 ? `<a href="post.html?id=${post.id}" class="view-comments" onclick="event.stopPropagation()">View all ${post.comments_count} comment${post.comments_count !== 1 ? 's' : ''}</a>` : ''}
      <div class="post-time-bottom">${timeAgo(post.created_at)}</div>

      <div class="inline-comment" onclick="event.stopPropagation()">
        ${avatarHtml(user, 'avatar-sm')}
        <input placeholder="Add a comment…" onkeydown="if(event.key==='Enter'){quickComment(${post.id},this)}" />
        <button class="btn-text" onclick="quickComment(${post.id},this.previousElementSibling)">Post</button>
      </div>
    </div>`;
}
function openStoryDeleteModal(onConfirm) {
  openFeedDeleteModal(onConfirm);
}
function navigateToPost(event, postId) {
  // Don't navigate if user was interacting with something inside
  if (event.target.closest('a, button, input')) return;
  window.location.href = `post.html?id=${postId}`;
}

async function deletePost(id) {
  openFeedDeleteModal(async () => {
    try {
      await Posts.delete(id);
      showToast('Post deleted.');
      await new Promise(res => setTimeout(res, 1000));
      document.getElementById(`post-${id}`)?.remove();
    } catch (err) { alert(err.message); }
  });
}

async function likePost(id, btn) {
  try {
    const data = await Posts.like(id);
    btn.classList.toggle('liked', data.liked);
    const el = document.getElementById(`likes-${id}`);
    if (el) el.textContent = `${data.likes_count} like${data.likes_count !== 1 ? 's' : ''}`;
  } catch (err) { console.error(err); }
}

async function quickComment(postId, input) {
  const content = input.value.trim();
  if (!content) return;
  try {
    await Comments.create(postId, content);
    input.value = '';
    const vc = document.querySelector(`#post-${postId} .view-comments`);
    if (vc) {
      const m = vc.textContent.match(/\d+/);
      if (m) { const n = parseInt(m[0]) + 1; vc.textContent = `View all ${n} comment${n !== 1 ? 's' : ''}`; }
    } else {
      const card = document.getElementById(`post-${postId}`);
      const tb = card?.querySelector('.post-time-bottom');
      if (tb) tb.insertAdjacentHTML('beforebegin', `<a href="post.html?id=${postId}" class="view-comments">View all 1 comment</a>`);
    }
  } catch (err) { console.error(err); }
}

function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function openCreatePanel() {
  const user = getUser();
  setAvatarEl(document.getElementById('cp-avatar'), user, 'avatar-md');
  document.getElementById('cp-content').value = '';
  document.getElementById('cp-img-preview').innerHTML = '';
  document.getElementById('cp-error').innerHTML = '';
  document.getElementById('cp-image-input').value = '';
  document.getElementById('create-panel-overlay').style.display = 'block';
  document.getElementById('create-panel').style.transform = 'translateX(0)';
  document.body.style.overflow = 'hidden';
  setTimeout(() => document.getElementById('cp-content').focus(), 300);
}

function closeCreatePanel() {
  document.getElementById('create-panel').style.transform = 'translateX(100%)';
  document.getElementById('create-panel-overlay').style.display = 'none';
  document.body.style.overflow = '';
}

function cpPreviewImage(input) {
  const file = input.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  document.getElementById('cp-img-preview').innerHTML = `
    <div style="position:relative;border-radius:10px;overflow:hidden;">
      <img src="${url}" style="width:100%;max-height:260px;object-fit:cover;display:block;border-radius:10px;" />
      <button onclick="cpRemoveImage()" style="position:absolute;top:8px;right:8px;background:rgba(0,0,0,0.6);border:none;color:#fff;border-radius:50%;width:28px;height:28px;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;">×</button>
    </div>`;
}

function cpRemoveImage() {
  document.getElementById('cp-image-input').value = '';
  document.getElementById('cp-img-preview').innerHTML = '';
}

async function cpSubmit() {
  const content = document.getElementById('cp-content').value.trim();
  const imageFile = document.getElementById('cp-image-input').files[0];
  const errBox = document.getElementById('cp-error');
  errBox.innerHTML = '';
  if (!content && !imageFile) {
    errBox.innerHTML = '<div class="alert alert-error">Write something or add a photo.</div>';
    return;
  }
  const btn = document.getElementById('cp-submit-btn');
  btn.disabled = true;
  btn.textContent = 'Sharing…';
  try {
    await Posts.create(content, imageFile || null, null, null);
    closeCreatePanel();
    showToast('Post shared!');
    await loadPosts();
  } catch (err) {
    errBox.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Share post';
  }
}