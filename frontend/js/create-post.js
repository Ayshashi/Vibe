// ─── State ────────────────────────────────────────────────
let selectedImageFile = null;
let selectedVideoFile = null;
let emojiPickerOpen = false;
let currentCatIdx = 0;

// ─── Emoji categories ──────────────────────────────────────
const EMOJI_CATS = [
  { icon: '😀', label: 'Smileys', emojis: ['😀', '😁', '😂', '🤣', '😃', '😄', '😅', '😆', '😇', '😉', '😊', '🙂', '🙃', '😋', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '🤩', '🥳', '😎', '🤓', '🧐', '🤨', '😐', '😑', '😶', '🙄', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥', '😬', '🙄', '😯', '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕'] },
  { icon: '👋', label: 'People', emojis: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '💪', '👶', '🧒', '👦', '👧', '🧑', '👱', '👨', '🧔', '👩', '🧓', '👴', '👵', '🙍', '🙎', '🙅', '🙆', '💁', '🙋', '🧏', '🙇', '🤦', '🤷'] },
  { icon: '🐶', label: 'Animals', emojis: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🐢', '🐍', '🦎', '🐙', '🦑', '🦐', '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🐋', '🦈', '🐊', '🐅', '🐆', '🦓', '🐘', '🦛', '🦏', '🐪', '🐫', '🦒', '🦘', '🐃', '🐂', '🐄', '🐎', '🐖', '🐏', '🐑', '🦙', '🐐', '🦌', '🐕', '🐩', '🐈', '🐓', '🦃', '🦚', '🦜', '🦢', '🦩', '🕊️', '🐇', '🦔'] },
  { icon: '🍔', label: 'Food', emojis: ['🍎', '🍊', '🍋', '🍇', '🍓', '🫐', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑', '🥦', '🥬', '🥒', '🌶️', '🧄', '🧅', '🥔', '🍠', '🥐', '🥯', '🍞', '🥖', '🥨', '🧀', '🥚', '🍳', '🥞', '🧇', '🥓', '🥩', '🍗', '🍖', '🌭', '🍔', '🍟', '🍕', '🥪', '🥙', '🧆', '🌮', '🌯', '🥗', '🥘', '🍲', '🍛', '🍜', '🍝', '🍣', '🍤', '🍦', '🍧', '🍨', '🍩', '🍪', '🎂', '🍰', '🧁', '🍫', '🍬', '🍭', '☕', '🍵', '🧃', '🥤', '🧋', '🍺', '🍻', '🥂', '🍷', '🥃', '🍸', '🍹', '🧉'] },
  { icon: '⚽', label: 'Sports', emojis: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🏓', '🏸', '🏒', '🥊', '🥋', '🎽', '🛹', '🛼', '🛷', '⛸️', '🥌', '🎿', '⛷️', '🏂', '🪂', '🏋️', '🤼', '🤸', '⛹️', '🤺', '🏇', '🧘', '🏄', '🏊', '🤽', '🚣', '🧗', '🚵', '🚴', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🎯', '🎳', '🎰', '🎲', '🧩', '🎭', '🎨', '🎤', '🎧', '🎼', '🎹', '🥁', '🎷', '🎺', '🎸', '🎻', '🎬', '🎮', '👾', '🕹️'] },
  { icon: '✈️', label: 'Travel', emojis: ['🚗', '🚕', '🚙', '🚌', '🏎️', '🚓', '🚑', '🚒', '🛻', '🚲', '🛴', '🛹', '⛽', '🚧', '⚓', '⛵', '🚤', '🛥️', '🛳️', '🚢', '✈️', '🛩️', '🪂', '💺', '🚁', '🚀', '🛸', '🌍', '🌎', '🌏', '🗺️', '🧭', '🏔️', '⛰️', '🌋', '🗻', '🏕️', '🏖️', '🏜️', '🏝️', '🏞️', '🏟️', '🏛️', '🏗️', '🏠', '🏡', '🏢', '🏥', '🏦', '🏨', '🏩', '🏪', '🏫', '🏬', '🏭', '🏯', '🏰', '💒', '🗼', '🗽', '🎌', '🏁', '🚩', '🎏'] },
  { icon: '💡', label: 'Objects', emojis: ['💌', '📦', '📫', '📬', '📭', '📮', '📝', '📄', '📃', '📑', '📊', '📈', '📉', '🗓️', '📆', '📅', '🗑️', '📁', '📂', '📓', '📔', '📒', '📕', '📗', '📘', '📙', '📚', '📖', '🔖', '🏷️', '💰', '🪙', '💸', '💳', '🧾', '🔑', '🗝️', '🔐', '🔒', '🔓', '💡', '🔦', '🕯️', '📡', '📱', '☎️', '📞', '📟', '📠', '🔋', '🔌', '💻', '🖥️', '🖨️', '⌨️', '🖱️', '💾', '💿', '📀', '📺', '📷', '📸', '📹', '🎥', '📽️', '🔍', '🔎'] },
  { icon: '❤️', label: 'Symbols', emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '❤️‍🔥', '❤️‍🩹', '💔', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️', '✡️', '☯️', '☦️', '⚛️', '☢️', '☣️', '✴️', '💯', '💢', '♨️', '🔞', '📵', '🔕', '✅', '❎', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '⚫', '⚪', '🔺', '🔻', '🔷', '🔶', '🔹', '🔸', '🔲', '🔳', '▪️', '▫️', '◾', '◽', '◼️', '◻️', '🟥', '🟧', '🟨', '🟩', '🟦', '🟪', '⬛', '⬜'] },
];

// ─── Boot ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();
  buildNav('create');
  const user = getUser();
  setAvatarEl(document.getElementById('create-avatar'), user, 'avatar-md');

  document.getElementById('submit-post').addEventListener('click', submitPost);
  document.getElementById('post-content').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.ctrlKey) submitPost();
  });
  document.getElementById('post-content').focus();

  buildEmojiCatTabs();
  renderEmojiGrid();

  // Close emoji picker when clicking outside
  document.addEventListener('click', e => {
    if (!emojiPickerOpen) return;
    const icon = document.getElementById('emoji-option-wrap');
    const picker = document.getElementById('emoji-picker');
    if (!icon.contains(e.target) && !picker.contains(e.target)) {
      closeEmojiPicker();
    }
  });

  // Reposition picker on scroll/resize
  window.addEventListener('scroll', repositionPicker, true);
  window.addEventListener('resize', () => { if (emojiPickerOpen) repositionPicker(); });

  // Confirmation modal button wiring
  document.getElementById('confirm-share-btn').addEventListener('click', confirmAndShare);
  document.getElementById('confirm-close-btn').addEventListener('click', closeConfirmModal);
  document.getElementById('confirm-cancel-btn').addEventListener('click', closeConfirmModal);
  document.getElementById('confirm-modal-overlay').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeConfirmModal();
  });
});

// ─── Image preview ─────────────────────────────────────────
function previewImage(input) {
  const file = input.files[0];
  if (!file) return;
  selectedImageFile = file;
  const url = URL.createObjectURL(file);
  document.getElementById('img-preview-area').innerHTML = `
    <div class="img-preview-wrap">
      <img src="${url}" alt="Preview" />
      <button class="img-preview-remove" onclick="removeImage()" title="Remove">×</button>
    </div>`;
}

function removeImage() {
  selectedImageFile = null;
  document.getElementById('img-preview-area').innerHTML = '';
  document.getElementById('post-image-input').value = '';
}

// ─── Video preview ─────────────────────────────────────────
function previewVideo(input) {
  const file = input.files[0];
  if (!file) return;
  selectedVideoFile = file;
  const url = URL.createObjectURL(file);
  const area = document.getElementById('video-preview-area');
  const vid = document.getElementById('video-preview-el');
  vid.src = url;
  area.style.display = 'block';
  document.getElementById('video-icon').style.stroke = 'var(--blue)';
}

function removeVideo() {
  selectedVideoFile = null;
  document.getElementById('video-preview-area').style.display = 'none';
  document.getElementById('video-preview-el').src = '';
  document.getElementById('post-video-input').value = '';
  document.getElementById('video-icon').style.stroke = '';
}

// ─── Emoji picker ──────────────────────────────────────────
function buildEmojiCatTabs() {
  const tabs = document.getElementById('emoji-cat-tabs');
  EMOJI_CATS.forEach((cat, i) => {
    const btn = document.createElement('button');
    btn.className = 'emoji-cat-tab' + (i === 0 ? ' active' : '');
    btn.textContent = cat.icon;
    btn.title = cat.label;
    btn.onclick = () => {
      currentCatIdx = i;
      document.querySelectorAll('.emoji-cat-tab').forEach((b, j) => b.classList.toggle('active', j === i));
      document.getElementById('emoji-search').value = '';
      renderEmojiGrid();
    };
    tabs.appendChild(btn);
  });
}

function renderEmojiGrid(emojis) {
  const grid = document.getElementById('emoji-grid');
  const list = emojis || EMOJI_CATS[currentCatIdx].emojis;
  grid.innerHTML = list.map(e =>
    `<button class="emoji-btn" onclick="insertEmoji('${e}')">${e}</button>`
  ).join('');
}

function filterEmojis(query) {
  if (!query.trim()) { renderEmojiGrid(); return; }
  renderEmojiGrid(EMOJI_CATS.flatMap(c => c.emojis));
}

function insertEmoji(emoji) {
  const ta = document.getElementById('post-content');
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  ta.value = ta.value.slice(0, start) + emoji + ta.value.slice(end);
  ta.selectionStart = ta.selectionEnd = start + emoji.length;
  ta.focus();
  ta.dispatchEvent(new Event('input'));
}

function toggleEmojiPicker() {
  emojiPickerOpen ? closeEmojiPicker() : openEmojiPicker();
}

function openEmojiPicker() {
  emojiPickerOpen = true;
  const picker = document.getElementById('emoji-picker');
  picker.classList.add('open');
  repositionPicker();
  document.getElementById('emoji-search').focus();
}

function closeEmojiPicker() {
  emojiPickerOpen = false;
  document.getElementById('emoji-picker').classList.remove('open');
}

function repositionPicker() {
  const icon = document.getElementById('emoji-icon');
  const picker = document.getElementById('emoji-picker');
  if (!icon || !picker) return;

  const iconRect = icon.getBoundingClientRect();
  const pickerH = picker.offsetHeight || 320;
  const pickerW = picker.offsetWidth || 280;
  const margin = 10;
  const topbarH = 56;

  let top = iconRect.top - pickerH - 8;
  if (top < topbarH + margin) top = iconRect.bottom + 8;

  let left = iconRect.left;
  if (left + pickerW > window.innerWidth - margin) left = window.innerWidth - pickerW - margin;
  if (left < margin) left = margin;

  picker.style.top = top + 'px';
  picker.style.left = left + 'px';
}

// ─── Confirmation Modal ────────────────────────────────────
function openConfirmModal() {
  const content = document.getElementById('post-content').value.trim();
  const user = getUser();

  // Build avatar HTML for preview
  const avatarEl = document.getElementById('create-avatar');
  const avatarClone = avatarEl.cloneNode(true);
  avatarClone.id = '';
  avatarClone.className = avatarClone.className.replace('avatar-md', 'avatar-sm');
  avatarClone.style.flexShrink = '0';
  const confirmAvatarSlot = document.getElementById('confirm-avatar');
  confirmAvatarSlot.innerHTML = '';
  confirmAvatarSlot.replaceWith(avatarClone);
  avatarClone.id = 'confirm-avatar';

  // Username
  document.getElementById('confirm-username').textContent = user?.username || '';

  // Content preview
  const contentEl = document.getElementById('confirm-content');
  contentEl.style = '';
  contentEl.textContent = content || '';

  // Image preview in modal
  const imgPreviewSrc = document.querySelector('#img-preview-area img')?.src || null;
  const modalImgWrap = document.getElementById('confirm-image-wrap');
  if (imgPreviewSrc) {
    modalImgWrap.innerHTML = `<img src="${imgPreviewSrc}" alt="Preview" style="width:100%;border-radius:10px;margin-top:10px;display:block;" />`;
  } else {
    modalImgWrap.innerHTML = '';
  }

  // Video indicator
  const videoIndicator = document.getElementById('confirm-video-indicator');
  videoIndicator.style.display = selectedVideoFile ? 'flex' : 'none';

  // Show modal
  document.getElementById('confirm-modal-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeConfirmModal() {
  document.getElementById('confirm-modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

// ─── Submit ────────────────────────────────────────────────
async function submitPost() {
  const content = document.getElementById('post-content').value.trim();
  const errBox = document.getElementById('post-error');
  errBox.innerHTML = '';

  if (!content && !selectedImageFile && !selectedVideoFile) {
    errBox.innerHTML = '<div class="alert alert-error">Write something or add an image / video first.</div>';
    return;
  }

  // Show confirmation modal instead of posting immediately
  openConfirmModal();
}

async function confirmAndShare() {
  const content = document.getElementById('post-content').value.trim();
  const errBox = document.getElementById('post-error');

  closeConfirmModal();

  const btn = document.getElementById('submit-post');
  btn.disabled = true;
  btn.textContent = 'Sharing…';

  try {
    const post = await Posts.create(content, selectedImageFile, selectedVideoFile);
    showToast('Post shared!');

    const target = post && post.id
      ? `index.html?tab=all#post-${post.id}`
      : 'index.html?tab=all';

    window.location.href = target;

  } catch (err) {
    console.error('Failed to create post:', err);
    errBox.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
    btn.disabled = false;
    btn.textContent = 'Share post';
  }
}