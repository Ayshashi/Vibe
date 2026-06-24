// ─── Stories — connected to real backend API ──────────────
const SLIDE_MS = 5000;
const STORY_COLORS = ['#405DE6', '#dc2743', '#56ab2f', '#f5576c', '#222222'];
// ── API helpers ───────────────────────────────────────────
const StoriesAPI = {
    async markViewed(id) { return apiFetch(`/users/stories/${id}/view/`, { method: 'POST' }); },
    async getFeed() { return apiFetch('/users/stories/'); },
    async getUserStories(uid) { return apiFetch(`/users/${uid}/stories/`); },
    async create(formData) { return apiFetch('/users/stories/', { method: 'POST', body: formData }); },
    async delete(id) { return apiFetch(`/users/stories/${id}/`, { method: 'DELETE' }); },
};

// ── Stories bar ───────────────────────────────────────────
async function initStoriesBar(user) {
    if (!user) return;
    await renderStoriesBar(user);
}

async function renderStoriesBar(user) {
    const bar = document.getElementById('stories-bar');
    if (!bar) return;

    // ← Fetch full profile to get avatar URL
    let fullProfile = user;
    try {
        fullProfile = await Users.getProfile(user.id);
    } catch (_) { }

    let stories = [];
    try { stories = await StoriesAPI.getFeed(); } catch (_) { }

    const byAuthor = {};
    for (const s of stories) {
        const aid = s.author.id;
        if (!byAuthor[aid]) byAuthor[aid] = { author: s.author, items: [] };
        byAuthor[aid].items.push(s);
    }

    const myGroup = byAuthor[user.id];
    const hasMine = !!myGroup;

    // ← Use fullProfile instead of user for avatar
    const avatarInner = fullProfile.avatar
        ? `<img src="${fullProfile.avatar}" alt="" />`
        : avatarLetter(fullProfile.username);

    // My story bubble
    let html = `
  <div class="story-item">
    <div class="story-ring ${hasMine ? '' : 'story-ring-muted'}"
         onclick="${hasMine ? `Stories.openViewer(${user.id})` : 'Stories.openCreator()'}">
      <div class="story-ring-inner">
        <div class="avatar avatar-lg ${gradClass(user.username)}" style="position:relative">
          ${avatarInner}
          <button class="story-add-btn" title="Add to story"
                  onclick="event.stopPropagation();Stories.openCreator()">+</button>
        </div>
      </div>
    </div>
    <span>Your story</span>
  </div>`;
    // Other people's story bubbles
    for (const [uid, group] of Object.entries(byAuthor)) {
        if (String(uid) === String(user.id)) continue;
        const a = group.author;
        const allViewed = group.items.every(s => s.is_viewed);
        html += `
       <div class="story-item">
       <div class="story-ring ${allViewed ? 'story-ring-muted' : ''}" onclick="Stories.openViewer(${a.id})">
            <div class="story-ring-inner">
              ${avatarHtml(a, 'avatar-lg')}
            </div>
          </div>
          <span>${escapeHtml(a.username)}</span>
        </div>`;
    }

    bar.innerHTML = html;
    // Store fetched stories for viewer use
    window._storiesFeed = byAuthor;
}

// ── Creator modal ─────────────────────────────────────────
let creatorState = { type: 'photo', imageFile: null, text: '', bg: STORY_COLORS[0] };

function openCreator() {
    creatorState = { type: 'photo', imageFile: null, text: '', bg: STORY_COLORS[0] };
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'story-creator-overlay';
    overlay.innerHTML = `
    <div class="modal-box story-creator-box">
      <div class="modal-header">
        <span>Create story</span>
        <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">×</button>
      </div>
      <div class="story-type-tabs">
        <div class="story-type-tab active" id="tab-photo" onclick="Stories.switchTab('photo')">Photo</div>
        <div class="story-type-tab" id="tab-text" onclick="Stories.switchTab('text')">Aa Text</div>
      </div>
      <div class="story-creator-body" id="story-creator-body"></div>
      <div style="padding:0 18px 18px;display:flex;justify-content:flex-end;gap:8px;">
        <div id="story-create-error" style="font-size:13px;color:var(--red);align-self:center;"></div>
        <button class="btn-blue" id="story-share-btn" onclick="Stories.shareStory()">Share to story</button>
      </div>
    </div>`;
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
    switchTab('photo');
}

function switchTab(type) {
    creatorState.type = type;
    document.getElementById('tab-photo').classList.toggle('active', type === 'photo');
    document.getElementById('tab-text').classList.toggle('active', type === 'text');
    const body = document.getElementById('story-creator-body');

    if (type === 'photo') {
        body.innerHTML = creatorState.imageFile
            ? `<div class="story-img-drop" style="padding:0;border:none;">
                 <img src="${URL.createObjectURL(creatorState.imageFile)}" style="max-width:100%;border-radius:10px;" />
               </div>
               <input type="file" accept="image/*" style="margin-top:10px;font-size:12px;" onchange="Stories.handleImage(this)" />`
            : `<label class="story-img-drop">
                 <input type="file" accept="image/*" style="display:none;" onchange="Stories.handleImage(this)" />
                 📷 Click to upload a photo
               </label>`;
    } else {
        body.innerHTML = `
      <textarea class="story-text-area" id="story-text-input" placeholder="Type something..."
                style="background:${creatorState.bg}">${creatorState.text}</textarea>
      <div class="story-color-swatches">
        ${STORY_COLORS.map(c => `
          <div class="story-color-swatch ${creatorState.bg === c ? 'active' : ''}"
               style="background:${c}" onclick="Stories.setColor('${c}')"></div>`).join('')}
      </div>`;
        document.getElementById('story-text-input')
            .addEventListener('input', e => { creatorState.text = e.target.value; });
    }
}

function setColor(c) {
    creatorState.bg = c;

    const textarea = document.getElementById('story-text-input');
    if (textarea) {
        textarea.style.background = c;
    }

    document.querySelectorAll('.story-color-swatch').forEach(el => {
        el.classList.toggle('active', el.style.background === c);
    });
}

function handleImage(input) {
    const file = input.files[0];
    if (!file) return;
    creatorState.imageFile = file;
    switchTab('photo');
}

async function shareStory() {
    const user = getUser();
    const errEl = document.getElementById('story-create-error');
    const btn = document.getElementById('story-share-btn');
    errEl.textContent = '';

    const fd = new FormData();
    if (creatorState.type === 'photo') {
        if (!creatorState.imageFile) { errEl.textContent = 'Choose a photo first.'; return; }
        fd.append('image', creatorState.imageFile);
    } else {
        if (!creatorState.text.trim()) { errEl.textContent = 'Write something first.'; return; }
        fd.append('text', creatorState.text.trim());
        fd.append('bg_color', creatorState.bg);
    }

    btn.disabled = true; btn.textContent = 'Sharing…';
    try {
        await StoriesAPI.create(fd);
        document.getElementById('story-creator-overlay')?.remove();
        await renderStoriesBar(user);
        showToast('Added to your story!');
    } catch (err) {
        errEl.textContent = err.message || 'Failed to share story.';
    } finally {
        btn.disabled = false; btn.textContent = 'Share to story';
    }
}

// ── Full-screen viewer ────────────────────────────────────
let viewerState = { stories: [], index: 0, timer: null, username: '', userId: null };

async function openViewer(userId) {
    let list = [];
    try {
        // Use cached feed data if available, otherwise fetch
        if (window._storiesFeed && window._storiesFeed[userId]) {
            list = window._storiesFeed[userId].items;
        } else {
            list = await StoriesAPI.getUserStories(userId);
        }
    } catch (err) {
        showToast(err.message || 'Could not load stories.');
        return;
    }
    if (!list.length) { showToast('No active stories.'); return; }

    const author = list[0].author;
    viewerState = { stories: list, index: 0, timer: null, username: author.username, userId, author };
    renderViewerShell();
    showSlide(0);
}

function renderViewerShell() {
    const currentUser = getUser();
    const isOwn = String(viewerState.author.id) === String(currentUser.id);

    const overlay = document.createElement('div');
    overlay.className = 'story-viewer-overlay';
    overlay.id = 'story-viewer-overlay';
    overlay.innerHTML = `
    <div class="story-viewer-card">
      <div class="story-progress-row" id="story-progress-row">
        ${viewerState.stories.map((_, i) => `
          <div class="story-progress-seg"><div class="story-progress-fill" id="seg-fill-${i}"></div></div>`).join('')}
      </div>
      <div class="story-viewer-header">
        ${avatarHtml(viewerState.author, 'avatar-sm')}
        <span class="uname">${escapeHtml(viewerState.username)}</span>
        <span class="tago" id="story-tago"></span>
        <button class="story-viewer-close" onclick="Stories.closeViewer()">×</button>
      </div>
      <div class="story-viewer-content" id="story-viewer-content"></div>
      <div class="story-tap-zone left" onclick="Stories.prevSlide()"></div>
      <div class="story-tap-zone right" onclick="Stories.nextSlide()"></div>
      ${isOwn ? `
      <button onclick="Stories.confirmDeleteStory()" title="Delete story"
        style="position:absolute;bottom:20px;right:16px;z-index:20;background:rgba(0,0,0,0.5);border:none;border-radius:50%;width:38px;height:38px;display:flex;align-items:center;justify-content:center;cursor:pointer;backdrop-filter:blur(4px);">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
          <path d="M10 11v6"/><path d="M14 11v6"/>
          <path d="M9 6V4h6v2"/>
        </svg>
      </button>` : ''}
    </div>`;
    document.body.appendChild(overlay);
}

function showSlide(i) {
    if (i < 0) i = 0;
    if (i >= viewerState.stories.length) { closeViewer(); return; }
    viewerState.index = i;
    const story = viewerState.stories[i];

    viewerState.stories.forEach((_, idx) => {
        const f = document.getElementById(`seg-fill-${idx}`);
        if (!f) return;
        f.style.transition = 'none';
        f.style.width = idx < i ? '100%' : '0%';
    });

    document.getElementById('story-tago').textContent = timeAgo(story.created_at);
    // Mark as viewed (fire and forget — don't block the UI)
    const currentUser = getUser();
    if (story.author.id !== currentUser.id) {
        StoriesAPI.markViewed(story.id).then(() => {
            // Update local cache so ring turns gray without a page refresh
            story.is_viewed = true;
        }).catch(() => { });
    }
    const content = document.getElementById('story-viewer-content');
    // Show viewer count for your own stories
    const viewerCountEl = document.getElementById('story-viewer-count');
    if (viewerCountEl) viewerCountEl.remove();   // clear previous

    if (story.author.id === currentUser.id && story.views_count !== undefined) {
        const countEl = document.createElement('span');
        countEl.id = 'story-viewer-count';
        countEl.innerHTML = `👁 ${story.views_count}`;
        countEl.title = story.viewers?.map(v => v.username).join(', ') || 'No viewers yet';
        countEl.onclick = () => showViewersList(story);
        document.querySelector('.story-viewer-card').appendChild(countEl);
    }
    if (story.image) {
        content.innerHTML = `<img src="${story.image}" alt="story" />`;
    } else {
        const bg = story.bg_color || STORY_COLORS[0]; // text stories from backend don't carry color yet
        content.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:30px;background:${bg};">
            <p style="color:#fff;font-size:22px;font-weight:600;text-align:center;line-height:1.4;">${escapeHtml(story.text)}</p>
        </div>`;
    }

    clearTimeout(viewerState.timer);
    const fill = document.getElementById(`seg-fill-${i}`);
    requestAnimationFrame(() => {
        fill.style.transition = `width ${SLIDE_MS}ms linear`;
        fill.style.width = '100%';
    });
    viewerState.timer = setTimeout(() => showSlide(i + 1), SLIDE_MS);
}

function nextSlide() { clearTimeout(viewerState.timer); showSlide(viewerState.index + 1); }
function prevSlide() { clearTimeout(viewerState.timer); showSlide(Math.max(0, viewerState.index - 1)); }
function closeViewer() {
    clearTimeout(viewerState.timer);
    document.getElementById('story-viewer-overlay')?.remove();
    renderStoriesBar(getUser());
}
function showViewersList(story) {
    const existing = document.getElementById('viewers-popup');
    if (existing) { existing.remove(); return; }

    const popup = document.createElement('div');
    popup.id = 'viewers-popup';
    popup.style.cssText = `
        position:absolute; bottom:60px; left:50%; transform:translateX(-50%);
        background:rgba(0,0,0,0.85); color:#fff; border-radius:12px;
        padding:12px 18px; min-width:180px; max-height:200px; overflow-y:auto;
        z-index:9999; font-size:14px;
    `;
    const viewers = story.viewers || [];
    popup.innerHTML = `<strong>👁 ${story.views_count} viewer${story.views_count !== 1 ? 's' : ''}</strong><hr style="margin:6px 0;border-color:#555;">` +
        (viewers.length ? viewers.map(v => `<div style="padding:3px 0">@${escapeHtml(v.username)}</div>`).join('') : '<div>No viewers yet</div>');
    document.querySelector('.story-viewer-card').appendChild(popup);
}

function showMyStoryMenu(event, userId) {
    event.stopPropagation();
    const existing = document.getElementById('my-story-menu');
    if (existing) { existing.remove(); return; }

    const menu = document.createElement('div');
    menu.id = 'my-story-menu';
    menu.style.cssText = `
    position:fixed;
    top:${event.clientY + 8}px;
    left:${event.clientX}px;
    background:var(--card);
    border:1px solid var(--border);
    border-radius:12px;
    box-shadow:0 8px 32px rgba(0,0,0,0.15);
    z-index:9999;
    overflow:hidden;
    min-width:160px;
  `;
    menu.innerHTML = `
    <button onclick="document.getElementById('my-story-menu').remove();Stories.openViewer(${userId})"
      style="width:100%;padding:12px 16px;border:none;background:none;text-align:left;font-size:14px;font-family:var(--font);cursor:pointer;color:var(--text);display:flex;align-items:center;gap:10px;">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
      View story
    </button>
    <div style="height:1px;background:var(--border2);"></div>
    <button onclick="document.getElementById('my-story-menu').remove();Stories.confirmDeleteStory()"
      style="width:100%;padding:12px 16px;border:none;background:none;text-align:left;font-size:14px;font-family:var(--font);cursor:pointer;color:var(--red);display:flex;align-items:center;gap:10px;">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
      Delete story
    </button>`;

    document.body.appendChild(menu);

    // Close on outside click
    setTimeout(() => {
        document.addEventListener('click', () => menu.remove(), { once: true });
    }, 0);
}

async function confirmDeleteStory() {
    const user = getUser();
    const myGroup = window._storiesFeed?.[user.id];
    if (!myGroup) return;

    closeViewer();

    openFeedDeleteModal(async () => {
        try {
            await Promise.all(myGroup.items.map(s => StoriesAPI.delete(s.id)));
            showToast('Story deleted.');
            await renderStoriesBar(user);
        } catch (err) {
            showToast(err.message || 'Failed to delete story.');
        }
    });
}
window.Stories = {
    initStoriesBar, renderStoriesBar, openCreator, switchTab, setColor,
    handleImage, shareStory, openViewer, nextSlide, prevSlide, closeViewer,
    showViewersList, confirmDeleteStory,
};