let pendingAvatarFile = null;

document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();
  buildNav('profile');
  const currentUser = getUser();
  const params = new URLSearchParams(window.location.search);
  const profileId = params.get('id') || currentUser?.id;
  const isOwn = String(profileId) === String(currentUser?.id);
  window.currentProfileId = profileId;

  try {
    const profile = await Users.getProfile(profileId);
    renderHeader(profile, isOwn);
    await loadPosts(profileId, isOwn, currentUser);
  } catch (err) {
    document.getElementById('profile-loader').innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
});

function renderHeader(profile, isOwn) {
  document.title = `Vibe — @${profile.username}`;
  document.getElementById('profile-loader').style.display = 'none';
  document.getElementById('profile-header').style.display = '';

  setAvatarEl(document.getElementById('p-avatar'), profile, 'avatar-xl');

  document.getElementById('p-username').textContent = profile.username;
  document.getElementById('p-posts').textContent = profile.posts_count ?? 0;
  document.getElementById('p-followers').textContent = profile.followers_count ?? 0;
  document.getElementById('p-following').textContent = profile.following_count ?? 0;
  document.getElementById('p-bio').textContent = profile.bio || '';

  if (isOwn) {
    const settBtn = document.getElementById('p-settings');
    settBtn.style.display = 'inline-block';
    settBtn.addEventListener('click', () => {
      const panel = document.getElementById('edit-panel');
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      document.getElementById('bio-input').value = profile.bio || '';
      document.getElementById('username-input').value = profile.username || '';
      document.getElementById('edit-panel-error').innerHTML = '';
    });

    document.getElementById('avatar-upload-input').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      pendingAvatarFile = file;
      const url = URL.createObjectURL(file);
      const headerAvatar = document.getElementById('p-avatar');
      headerAvatar.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
      const panelAvatar = document.getElementById('edit-panel-avatar');
      if (panelAvatar) panelAvatar.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
    });

    document.getElementById('save-bio-btn').addEventListener('click', async () => {
      const bio = document.getElementById('bio-input').value.trim();
      const username = document.getElementById('username-input').value.trim();
      const errBox = document.getElementById('edit-panel-error');
      errBox.innerHTML = '';
      if (!username) { errBox.innerHTML = '<div class="alert alert-error">Username can\'t be empty.</div>'; return; }
      try {
        const fd = new FormData();
        fd.append('bio', bio);
        fd.append('username', username);
        if (pendingAvatarFile) fd.append('avatar', pendingAvatarFile);
        const updated = await Users.updateProfile(fd);
        document.getElementById('p-bio').textContent = updated.bio || '';
        document.getElementById('p-username').textContent = updated.username;
        document.title = `Vibe — @${updated.username}`;
        profile.bio = updated.bio;
        profile.username = updated.username;
        if (pendingAvatarFile) {
          setAvatarEl(document.getElementById('p-avatar'), updated, 'avatar-xl');
          mergeUser({ avatar: updated.avatar });
          pendingAvatarFile = null;
        }
        mergeUser({ username: updated.username });
        document.getElementById('edit-panel').style.display = 'none';
        showToast('Profile updated!');
      } catch (err) {
        errBox.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
      }
    });

  } else {  // ← isOwn block ends here
    let following = profile.is_following;
    const actionDiv = document.getElementById('p-action');
    renderFollowBtn(actionDiv, profile.id, following, (state, count) => {
      following = state;
      document.getElementById('p-followers').textContent = count;
    });
  }
}

// ← all these are back at the top level
function renderFollowBtn(container, userId, isFollowing, onChange) {
  const btn = document.createElement('button');
  btn.className = isFollowing ? 'btn-gray' : 'btn-blue';
  btn.style.padding = '7px 20px';
  btn.style.fontSize = '14px';
  btn.textContent = isFollowing ? 'Following' : 'Follow';
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const data = isFollowing ? await Users.unfollow(userId) : await Users.follow(userId);
      isFollowing = data.is_following;
      btn.textContent = isFollowing ? 'Following' : 'Follow';
      btn.className = isFollowing ? 'btn-gray' : 'btn-blue';
      onChange(isFollowing, data.followers_count);
    } catch (err) { alert(err.message); }
    finally { btn.disabled = false; }
  });
  container.innerHTML = '';
  container.appendChild(btn);
}

async function loadPosts(userId, isOwn, currentUser) {
  const grid = document.getElementById('posts-grid');
  const loader = document.getElementById('posts-loader');
  try {
    const posts = await Posts.getUserPosts(userId);
    loader.style.display = 'none';
    if (!posts.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;" class="empty-state"><div class="ei">📷</div><p>${isOwn ? "Share your first post on the feed!" : "No posts yet."}</p></div>`;
      return;
    }
    grid.innerHTML = posts.map(p => `
      <a href="post.html?id=${p.id}" class="grid-post" title="${escapeHtml(p.content || '')}">
        ${p.image
        ? `<img src="${p.image}" class="grid-post-image" alt="Post image">`
        : `<div class="grid-post-text"><p>${escapeHtml(p.content || '')}</p></div>`
      }
      </a>
    `).join('');
    document.getElementById('p-posts').textContent = posts.length;
  } catch (err) {
    loader.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

async function deletePost(id) {
  if (!confirm('Delete this post?')) return;
  try {
    await Posts.delete(id);
    document.querySelector(`[onclick*="deletePost(${id})"]`)?.closest('.grid-post')?.remove();
    const el = document.getElementById('p-posts');
    el.textContent = parseInt(el.textContent) - 1;
  } catch (err) { alert(err.message); }
}

function escapeHtml(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function showToast(msg) {
  const t = Object.assign(document.createElement('div'), { className: 'alert alert-success', textContent: msg });
  Object.assign(t.style, { position: 'fixed', bottom: '24px', right: '24px', zIndex: '999', width: 'auto', padding: '10px 18px' });
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2500);
}