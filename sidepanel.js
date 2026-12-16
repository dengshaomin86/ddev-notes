import {
  load,
  mutate,
  subscribe,
  normalizeState,
  uid,
  noteTitle,
  plainText,
  countWords,
  colorValue,
  WORKSPACE_COLORS,
  INBOX_ID,
  ALL_WORKSPACES
} from './lib/store.js';
import { renderMarkdown, escapeHtml } from './lib/markdown.js';
import {
  directoriesSupported,
  watchersSupported,
  loadDirectories,
  saveDirectory,
  removeDirectory,
  pickDirectory,
  accessState,
  askPermission,
  scanDirectory,
  readEntry,
  isMarkdown,
  fileTitle,
  splitHeading,
  watchDirectory
} from './lib/dirs.js';

/* ============================================================
   图标
   ============================================================ */

const ICONS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  dots: '<circle cx="12" cy="5.2" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="18.8" r="1.3" fill="currentColor" stroke="none"/>',
  chevron: '<path d="m9 5.5 6.5 6.5L9 18.5"/>',
  close: '<path d="m6.5 6.5 11 11m0-11-11 11"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  pin: '<path d="M9 3.5h6M10.2 3.5v6.2L6.6 13.5h10.8l-3.6-3.8V3.5M12 13.5V21"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
  move: '<path d="M3 7.5A2 2 0 0 1 5 5.5h3.8l2 2H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  trash: '<path d="M4 7h16M9.5 7V4.8h5V7M6.2 7l.9 12.2h9.8L17.8 7"/><path d="M10 11v4.8M14 11v4.8"/>',
  download: '<path d="M12 4v11M7.2 10.2 12 15l4.8-4.8M4.5 20h15"/>',
  upload: '<path d="M12 20V9M7.2 13.8 12 9l4.8 4.8M4.5 4h15"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4"/>',
  moon: '<path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8z"/>',
  auto: '<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8v16.4a8.2 8.2 0 0 0 0-16.4z" fill="currentColor" stroke="none"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 6.5"/>',
  pencil: '<path d="M4 20h4.2L19.5 8.7a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8z"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.2"/><circle cx="12" cy="8" r="0.9" fill="currentColor" stroke="none"/>',
  doc: '<path d="M6 3.5h7.5L18.5 9v11.5h-12.5z"/><path d="M13.5 3.5V9h5"/>',
  folder: '<path d="M3 7.5A2 2 0 0 1 5 5.5h3.8l2 2H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  refresh: '<path d="M20 11.5a8 8 0 1 0-2.4 6.7"/><path d="M20 5.5v6h-6"/>'
};

function icon(name) {
  const body = ICONS[name] || '';
  return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
}

function hydrateIcons(root) {
  for (const el of root.querySelectorAll('[data-icon]')) {
    el.innerHTML = icon(el.dataset.icon);
  }
}

/* ============================================================
   元素与状态
   ============================================================ */

const $ = (id) => document.getElementById(id);

const els = {
  app: $('app'),
  listView: $('listView'),
  editorView: $('editorView'),
  list: $('list'),
  wsChip: $('wsChip'),
  wsDot: $('wsDot'),
  wsName: $('wsName'),
  wsCount: $('wsCount'),
  btnSearch: $('btnSearch'),
  btnTheme: $('btnTheme'),
  btnMenu: $('btnMenu'),
  searchbar: $('searchbar'),
  searchInput: $('searchInput'),
  searchScope: $('searchScope'),
  btnCloseSearch: $('btnCloseSearch'),
  titleInput: $('titleInput'),
  bodyInput: $('bodyInput'),
  previewBody: $('previewBody'),
  btnBack: $('btnBack'),
  btnPreview: $('btnPreview'),
  btnNoteMenu: $('btnNoteMenu'),
  editorDot: $('editorDot'),
  editorWsName: $('editorWsName'),
  saveState: $('saveState'),
  wordCount: $('wordCount'),
  fab: $('fab'),
  scrim: $('scrim'),
  drawer: $('drawer'),
  drawerList: $('drawerList'),
  btnCloseDrawer: $('btnCloseDrawer'),
  wsForm: $('wsForm'),
  wsInput: $('wsInput'),
  swatches: $('swatches'),
  btnAddWs: $('btnAddWs'),
  btnAddDir: $('btnAddDir'),
  readerView: $('readerView'),
  btnReaderBack: $('btnReaderBack'),
  btnReaderRefresh: $('btnReaderRefresh'),
  readerPath: $('readerPath'),
  readerTitle: $('readerTitle'),
  readerMeta: $('readerMeta'),
  readerBody: $('readerBody'),
  btnCancelWs: $('btnCancelWs'),
  btnCreateWs: $('btnCreateWs'),
  menu: $('menu'),
  dialogWrap: $('dialogWrap'),
  dialogTitle: $('dialogTitle'),
  dialogMessage: $('dialogMessage'),
  dialogInput: $('dialogInput'),
  dialogCancel: $('dialogCancel'),
  dialogConfirm: $('dialogConfirm'),
  toast: $('toast')
};

let snapshot = null;
let view = 'list';
let selectedId = null;
let draft = null;
let dirty = false;
let saveTimer = null;
let saving = false;
let previewMode = false;
let searchOpen = false;
let searchQuery = '';
let searchAll = false;
let pendingHandled = null;
let listSignature = '';
let menuState = null;
let dialogState = null;
let toastTimer = null;
let drawerPrevFocus = null;
let dialogPrevFocus = null;
let lastListFocusId = null;
let wsFormOpen = false;
let wsFormColor = WORKSPACE_COLORS[0].id;

/* 本地目录：句柄存在 IndexedDB，文件内容只在内存里 */
let directories = [];
let activeDirId = null;
let dirState = { status: 'idle', files: [], truncated: false };
let activeFile = null;
let dirScanToken = 0;
let stopDirWatch = null;
let dirPollTimer = null;
let dirListSignature = '';

const overlayTimers = new WeakMap();

/* ============================================================
   工具
   ============================================================ */

const pad = (n) => String(n).padStart(2, '0');

function formatTime(ts) {
  const date = new Date(ts);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  if (diff >= 0 && diff < 60000) return '刚刚';
  if (diff >= 0 && diff < 3600000) return `${Math.floor(diff / 60000)}分钟`;
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();
  if (isYesterday) return '昨天';
  if (date.getFullYear() === now.getFullYear()) return `${date.getMonth() + 1}月${date.getDate()}日`;
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

function formatFull(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function stamp() {
  const d = new Date();
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

function sanitizeFilename(name) {
  return String(name || '未命名').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || '未命名';
}

function workspaceById(id) {
  return snapshot.workspaces.find((w) => w.id === id) || null;
}

function wsInfo(id) {
  return workspaceById(id) || { id: INBOX_ID, name: '收集箱', color: 'slate' };
}

function toast(message, ms = 2000) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.hidden = false;
  requestAnimationFrame(() => els.toast.classList.add('is-on'));
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('is-on');
    setTimeout(() => {
      if (!els.toast.classList.contains('is-on')) els.toast.hidden = true;
    }, 200);
  }, ms);
}

function highlight(text, query) {
  const escaped = escapeHtml(text);
  const q = query.trim();
  if (!q) return escaped;
  const pattern = escapeHtml(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  try {
    return escaped.replace(new RegExp(pattern, 'gi'), (match) => `<mark>${match}</mark>`);
  } catch {
    return escaped;
  }
}

function snippetAround(note, query) {
  const body = plainText(note.body);
  const q = query.trim().toLowerCase();
  if (q) {
    const index = body.toLowerCase().indexOf(q);
    if (index >= 0) {
      const start = Math.max(0, index - 36);
      const end = Math.min(body.length, index + q.length + 80);
      return `${start > 0 ? '…' : ''}${body.slice(start, end)}${end < body.length ? '…' : ''}`;
    }
  }
  return body.slice(0, 140);
}

function trapFocus(container, event) {
  if (event.key !== 'Tab') return;
  const items = [...container.querySelectorAll('button:not([disabled]), input, textarea, [tabindex]:not([tabindex="-1"])')].filter(
    (el) => !el.hidden && el.offsetParent !== null
  );
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function isNote(note) {
  return Boolean(note && typeof note.id === 'string');
}

/* ============================================================
   主题
   ============================================================ */

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function resolvedTheme() {
  const theme = snapshot ? snapshot.settings.theme : 'auto';
  if (theme === 'auto') return darkQuery.matches ? 'dark' : 'light';
  return theme;
}

function applyTheme() {
  const theme = snapshot ? snapshot.settings.theme : 'auto';
  document.documentElement.dataset.theme = resolvedTheme();
  const next = { auto: '浅色', light: '深色', dark: '自动' }[theme];
  els.btnTheme.innerHTML = icon(theme === 'auto' ? 'auto' : theme === 'light' ? 'sun' : 'moon');
  els.btnTheme.title = `主题：${{ auto: '跟随系统', light: '浅色', dark: '深色' }[theme]}（点击切换为${next}）`;
}

darkQuery.addEventListener('change', () => {
  if (snapshot && snapshot.settings.theme === 'auto') applyTheme();
});

async function cycleTheme() {
  if (!snapshot) return;
  const order = ['auto', 'light', 'dark'];
  const current = snapshot.settings.theme;
  const next = order[(order.indexOf(current) + 1) % order.length];
  await mutate((state) => {
    state.settings.theme = next;
  });
  toast(`主题：${{ auto: '跟随系统', light: '浅色', dark: '深色' }[next]}`);
}

/* ============================================================
   列表
   ============================================================ */

function scopeIsAll() {
  if (!snapshot) return false;
  if (snapshot.settings.activeWorkspaceId === ALL_WORKSPACES) return true;
  return searchOpen && searchAll;
}

function visibleNotes() {
  const active = snapshot.settings.activeWorkspaceId;
  const q = searchQuery.trim().toLowerCase();
  return snapshot.notes
    .filter((note) => {
      if (!scopeIsAll() && note.workspaceId !== active) return false;
      if (!q) return true;
      return `${note.title}\n${note.body}`.toLowerCase().includes(q);
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
}

function listSignatureFor(notes) {
  return JSON.stringify({
    q: searchQuery,
    all: searchAll,
    searching: searchOpen,
    ws: snapshot.settings.activeWorkspaceId,
    sel: selectedId,
    view,
    wsNames: snapshot.workspaces.map((w) => [w.id, w.name, w.color]),
    notes: notes.map((n) => [n.id, n.workspaceId, n.title, n.body, n.updatedAt, n.pinned])
  });
}

function rowHtml(note) {
  const active = note.id === selectedId;
  const info = wsInfo(note.workspaceId);
  const showWs = scopeIsAll();
  const title = noteTitle(note);
  const snippet = snippetAround(note, searchQuery);
  const titleMarkup = highlight(title, searchQuery);
  const snippetMarkup = highlight(snippet, searchQuery);
  return `
    <button class="row${active ? ' is-selected' : ''}" type="button" data-id="${escapeHtml(note.id)}"
      style="--row-ws:${note.pinned ? 'var(--amber)' : colorValue(info.color)}"
      aria-current="${active ? 'true' : 'false'}" title="${escapeHtml(formatFull(note.updatedAt))}">
      <span class="row-head">
        <span class="row-title">${titleMarkup}</span>
        ${note.pinned ? `<span class="pin-mark" title="已置顶">${icon('pin')}</span>` : ''}
        <span class="row-time">${formatTime(note.updatedAt)}</span>
      </span>
      ${snippetMarkup ? `<span class="row-snippet">${snippetMarkup}</span>` : ''}
      ${showWs ? `<span class="row-meta"><span class="row-ws"><span class="ws-dot" style="background:${colorValue(info.color)}"></span>${escapeHtml(info.name)}</span></span>` : ''}
    </button>`;
}

function dirStateCard(title, description, actions) {
  return `
    <div class="dir-card">
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(description)}</p>
      <div class="dir-card-actions">${actions}</div>
    </div>`;
}

function dirRowHtml(entry) {
  const active = Boolean(activeFile && activeFile.path === entry.path && view === 'reader');
  return `
    <button class="row is-dir${active ? ' is-selected' : ''}" type="button" data-path="${escapeHtml(entry.path)}"
      aria-current="${active ? 'true' : 'false'}" title="${escapeHtml(entry.path)}">
      <span class="row-head">
        <span class="row-title">${highlight(fileTitle(entry), searchQuery)}</span>
        <span class="row-time">${formatTime(entry.mtime)}</span>
      </span>
    </button>`;
}

function dirTreeHtml(files, directories) {
  const root = { children: new Map(), files: [] };
  function branchAt(path) {
    let branch = root;
    for (const name of path.split('/').filter(Boolean)) {
      if (!branch.children.has(name)) branch.children.set(name, { children: new Map(), files: [] });
      branch = branch.children.get(name);
    }
    return branch;
  }

  for (const path of directories) branchAt(path);
  for (const file of files) branchAt(file.dir).files.push(file);

  function renderBranch(branch) {
    const folders = [...branch.children].sort(([a], [b]) => a.localeCompare(b, 'zh', { numeric: true }));
    const children = folders.map(([name, child]) => `
      <li>
        <div class="dir-tree-folder">${icon('folder')}<span>${highlight(name, searchQuery)}</span></div>
        ${renderBranch(child)}
      </li>`);
    const rows = branch.files.map((file) => `<li>${dirRowHtml(file)}</li>`);
    if (!children.length && !rows.length) return '';
    return `<ul class="dir-tree">${children.join('')}${rows.join('')}</ul>`;
  }

  return renderBranch(root);
}

function renderDirList() {
  const dir = activeDirectory();
  if (!dir) {
    activeDirId = null;
    dirListSignature = '';
    return false;
  }

  const q = searchQuery.trim().toLowerCase();
  const files = q
    ? dirState.files.filter((entry) => entry.path.toLowerCase().includes(q))
    : dirState.files;
  const directories = q ? [] : (dirState.directories ?? []);

  els.fab.hidden = true;

  const signature = JSON.stringify({
    id: dir.id,
    status: dirState.status,
    q: searchQuery,
    files: files.map((entry) => [entry.path, entry.mtime]),
    directories,
    open: view === 'reader' && activeFile ? activeFile.path : null,
    truncated: dirState.truncated
  });
  if (signature === dirListSignature) return true;
  dirListSignature = signature;

  const scrollTop = els.list.scrollTop;
  let html = '';

  if (dirState.status === 'unsupported') {
    html = dirStateCard(
      '这个浏览器不支持读取文件夹',
      '需要 Chrome 122 或更高版本。你仍然可以使用工作空间里的笔记。',
      '<button class="primary-btn" id="dirBackToNotes" type="button">回到笔记</button>'
    );
  } else if (dirState.status === 'prompt') {
    html = dirStateCard(
      '需要重新授权',
      `浏览器重启后会收回文件夹的读取权限。点一下即可继续查看「${dir.name}」里的文件，授权只作用于这个目录。`,
      `<button class="primary-btn" id="dirGrant" type="button">重新授权</button>
       <button class="text-btn" id="dirRemove" type="button">移除目录</button>`
    );
  } else if (dirState.status === 'missing') {
    html = dirStateCard(
      '文件夹不可用',
      '它可能被移动、重命名或删除了。重新选择同一个文件夹即可继续使用。',
      `<button class="primary-btn" id="dirReselect" type="button">重新选择</button>
       <button class="text-btn" id="dirRemove" type="button">移除目录</button>`
    );
  } else if (dirState.status === 'loading' || dirState.status === 'idle') {
    html = `<div class="dir-card"><h3>正在读取…</h3><p>扫描「${escapeHtml(dir.name)}」里的 Markdown 和 TXT 文件。</p></div>`;
  } else if (dirState.status === 'error') {
    html = dirStateCard(
      '读取失败',
      '没有拿到这个文件夹的内容。可以再试一次，或重新选择目录。',
      `<button class="primary-btn" id="dirGrant" type="button">重试</button>
       <button class="text-btn" id="dirRemove" type="button">移除目录</button>`
    );
  } else if (!files.length && !directories.length) {
    html = `
      <div class="empty">
        <div class="empty-mark" aria-hidden="true"></div>
        <h3>${q ? '没有匹配的文件' : '这个目录里还没有 Markdown 或 TXT 文件'}</h3>
        <p>${q ? '换个关键词试试，只按文件名和相对路径匹配。' : '支持 .md 和 .txt 文件，隐藏文件夹和 node_modules 会被跳过。'}</p>
      </div>`;
  } else {
    if (dirState.truncated) {
      html += `<div class="dir-note">${icon('info')}<span>文件较多，最多显示 1500 个文件。</span></div>`;
    }
    html += `<div class="group-label">${q ? '匹配文件' : '目录结构 · 只读'}</div>`;
    html += dirTreeHtml(files, directories);
  }

  els.list.innerHTML = html;
  els.list.scrollTop = scrollTop;

  const back = $('dirBackToNotes');
  if (back) back.addEventListener('click', () => exitDirectory());
  const grant = $('dirGrant');
  if (grant) grant.addEventListener('click', () => void grantActiveDirectory());
  const reselect = $('dirReselect');
  if (reselect) reselect.addEventListener('click', () => void reselectDirectory(dir));
  const remove = $('dirRemove');
  if (remove) remove.addEventListener('click', () => removeDirectoryFlow(dir));
  return true;
}

function renderList() {
  if (!snapshot) return;
  if (renderDirList()) return;
  const notes = visibleNotes();
  const signature = listSignatureFor(notes);
  if (signature === listSignature) return;
  listSignature = signature;

  const scrollTop = els.list.scrollTop;
  els.fab.hidden = notes.length === 0 && !searchQuery.trim();

  if (!notes.length) {
    const scoped = !scopeIsAll();
    const q = searchQuery.trim();
    if (q) {
      const canSearchAll = scoped;
      els.list.innerHTML = `
        <div class="empty">
          <div class="empty-mark" aria-hidden="true"></div>
          <h3>没找到匹配的笔记</h3>
          <p>试试更短的关键词${canSearchAll ? '，或把搜索范围切到全部工作空间' : ''}。</p>
          ${canSearchAll ? '<button class="primary-btn" id="emptySearchAll" type="button">搜索全部空间</button>' : ''}
        </div>`;
      const btn = $('emptySearchAll');
      if (btn) btn.addEventListener('click', () => setSearchAll(true));
    } else {
      els.list.innerHTML = `
        <div class="empty">
          <div class="empty-mark" aria-hidden="true"></div>
          <h3>${scoped ? '这个工作空间还是空的' : '还没有笔记'}</h3>
          <p>${scoped ? '在这个工作空间写第一条笔记，或者从别处把笔记移过来。' : '从一条随手记开始，之后再整理。'}</p>
          <button class="primary-btn" id="emptyCreate" type="button">${icon('plus')}写第一条笔记</button>
        </div>`;
      $('emptyCreate').addEventListener('click', () => createNote());
    }
    els.list.scrollTop = 0;
    return;
  }

  const pinned = notes.filter((n) => n.pinned);
  const rest = notes.filter((n) => !n.pinned);
  let html = '';
  if (pinned.length) {
    html += `<div class="group-label">置顶</div>`;
    html += pinned.map(rowHtml).join('');
  }
  if (rest.length) {
    if (pinned.length) html += `<div class="group-label">${searchQuery ? '匹配结果' : '最近更新'}</div>`;
    html += rest.map(rowHtml).join('');
  }
  els.list.innerHTML = html;
  els.list.scrollTop = scrollTop;
}

/* ============================================================
   顶栏 / 工作空间
   ============================================================ */

function activeDirectory() {
  return directories.find((d) => d.id === activeDirId) || null;
}

function renderChrome() {
  if (!snapshot) return;
  const dir = activeDirectory();
  if (dir) {
    const ready = dirState.status === 'granted';
    els.wsName.textContent = dir.name;
    els.wsCount.textContent = ready ? String(dirState.files.length) : '—';
    els.wsDot.style.background = 'var(--ink-mute)';
    els.wsChip.style.setProperty('--ws', 'var(--ink-mute)');
    els.wsChip.title = `本地目录（只读）：${dir.name}`;
    els.app.style.setProperty('--ws', colorValue('slate'));
    els.searchScope.hidden = true;
    els.searchInput.placeholder = '搜索文件名…';
    hydrateIcons(els.app);
    return;
  }
  els.searchInput.placeholder = '搜索标题和内容…';
  const ws = snapshot.settings.activeWorkspaceId;
  const isAll = ws === ALL_WORKSPACES;
  const info = isAll ? { name: '全部空间', color: 'slate' } : wsInfo(ws);
  const count = isAll
    ? snapshot.notes.length
    : snapshot.notes.filter((n) => n.workspaceId === ws).length;

  els.wsName.textContent = info.name;
  els.wsCount.textContent = String(count);
  els.wsDot.style.background = colorValue(info.color);
  els.wsChip.style.setProperty('--ws', colorValue(info.color));
  els.wsChip.title = isAll ? '所有工作空间的笔记' : `工作空间：${info.name}`;
  els.app.style.setProperty('--ws', colorValue(info.color));
  els.searchScope.hidden = isAll || snapshot.workspaces.length < 2;
  els.searchScope.textContent = searchAll ? '全部' : '本空间';
  els.searchScope.classList.toggle('is-on', searchAll);
  els.searchScope.title = searchAll ? '正在搜索全部工作空间（点击仅搜当前）' : `仅搜索「${info.name}」（点击搜全部）`;
  hydrateIcons(els.app);
}

function setActiveWorkspace(id) {
  clearDirectorySelection();
  return mutate((state) => {
    state.settings.activeWorkspaceId = id;
  });
}

function setSearchAll(value) {
  searchAll = value;
  renderChrome();
  renderList();
}

/* ============================================================
   抽屉（工作空间）
   ============================================================ */

function renderDrawer() {
  if (!snapshot) return;
  const ws = snapshot.settings.activeWorkspaceId;
  const total = snapshot.notes.length;
  const allActive = ws === ALL_WORKSPACES;

  let html = `
    <button class="ws-option is-all${allActive ? ' is-active' : ''}" type="button" data-ws="${ALL_WORKSPACES}">
      <span class="ws-dot" style="background:var(--ink-mute)"></span>
      <span class="ws-label">全部笔记</span>
      <span class="ws-total">${total}</span>
      <span class="check">${allActive ? icon('check') : ''}</span>
    </button>
    <div class="ws-divider"></div>`;

  for (const workspace of snapshot.workspaces) {
    const active = ws === workspace.id;
    const count = snapshot.notes.filter((n) => n.workspaceId === workspace.id).length;
    html += `
      <div class="ws-option${active ? ' is-active' : ''}" role="button" tabindex="0" data-ws="${escapeHtml(workspace.id)}">
        <span class="ws-dot" style="background:${colorValue(workspace.color)}"></span>
        <span class="ws-label">${escapeHtml(workspace.name)}</span>
        <span class="ws-total">${count}</span>
        <span class="check">${active ? icon('check') : ''}</span>
        <button class="ws-edit" type="button" data-edit="${escapeHtml(workspace.id)}" aria-label="管理 ${escapeHtml(workspace.name)}" title="管理工作空间">${icon('dots')}</button>
      </div>`;
  }

  if (directories.length) {
    html += `<div class="dir-group">${icon('folder')}<span>本地目录 · 只读</span></div>`;
    for (const dir of directories) {
      const active = dir.id === activeDirId;
      const state = dirStateFor(dir);
      const label = { granted: '可读取', prompt: '需授权', missing: '不可用' }[state] || '只读';
      html += `
        <div class="ws-option${active ? ' is-active' : ''}" role="button" tabindex="0" data-dir="${escapeHtml(dir.id)}">
          <span class="dir-state is-${escapeHtml(state)}" aria-hidden="true"></span>
          <span class="ws-label">${escapeHtml(dir.name)}</span>
          <span class="ws-total is-muted">${label}</span>
          <button class="ws-edit" type="button" data-dir-edit="${escapeHtml(dir.id)}" aria-label="管理 ${escapeHtml(dir.name)}" title="管理目录">${icon('dots')}</button>
        </div>`;
    }
  }
  els.drawerList.innerHTML = html;
}

function openDrawer() {
  if (!snapshot) return;
  drawerPrevFocus = document.activeElement;
  els.scrim.hidden = false;
  els.drawer.hidden = false;
  els.wsChip.setAttribute('aria-expanded', 'true');
  renderDrawer();
  requestAnimationFrame(() => {
    els.scrim.classList.add('is-open');
    els.drawer.classList.add('is-open');
    const active = els.drawerList.querySelector('.ws-option.is-active') || els.drawerList.querySelector('.ws-option');
    if (active) active.focus();
  });
}

function closeDrawer({ restoreFocus = true } = {}) {
  if (els.drawer.hidden) return;
  els.wsChip.setAttribute('aria-expanded', 'false');
  hideWsForm();
  els.drawer.classList.remove('is-open');
  els.scrim.classList.remove('is-open');
  clearTimeout(overlayTimers.get(els.drawer));
  overlayTimers.set(
    els.drawer,
    setTimeout(() => {
      els.drawer.hidden = true;
      els.scrim.hidden = true;
    }, 200)
  );
  if (restoreFocus && drawerPrevFocus && document.contains(drawerPrevFocus)) {
    drawerPrevFocus.focus();
  }
}

function openWsForm() {
  wsFormOpen = true;
  els.wsForm.hidden = false;
  els.btnAddWs.hidden = true;
  els.btnAddDir.hidden = true;
  els.wsInput.value = '';
  wsFormColor = WORKSPACE_COLORS[snapshot.workspaces.length % WORKSPACE_COLORS.length].id;
  renderSwatches();
  els.wsInput.focus();
}

function hideWsForm() {
  if (!wsFormOpen) return;
  wsFormOpen = false;
  els.wsForm.hidden = true;
  els.btnAddWs.hidden = false;
  els.btnAddDir.hidden = false;
}

function renderSwatches() {
  els.swatches.innerHTML = WORKSPACE_COLORS.map(
    (color) =>
      `<button class="swatch" type="button" role="radio" aria-checked="${color.id === wsFormColor}"
        aria-label="${color.name}" title="${color.name}" data-color="${color.id}"
        style="background:${color.value}"></button>`
  ).join('');
}

async function createWorkspace(name, color) {
  const id = uid('ws');
  await mutate((state) => {
    state.workspaces.push({ id, name: name.slice(0, 24), color, createdAt: Date.now() });
    state.settings.activeWorkspaceId = id;
  });
  hideWsForm();
  closeDrawer({ restoreFocus: false });
  toast(`已创建「${name}」`);
}

/* ============================================================
   本地目录（只读）
   ============================================================ */

function dirStateFor(dir) {
  if (dir.id === activeDirId) {
    if (dirState.status === 'denied') return 'prompt';
    if (['granted', 'prompt', 'missing'].includes(dirState.status)) return dirState.status;
  }
  if (dir.state === 'granted') return 'granted';
  if (dir.state === 'missing') return 'missing';
  return 'prompt';
}

async function refreshDirectories() {
  try {
    directories = await loadDirectories();
  } catch (error) {
    console.warn('[页边] 无法读取目录列表', error);
    directories = [];
  }
  await Promise.all(
    directories.map(async (dir) => {
      dir.state = await accessState(dir.handle);
    })
  );
  if (!els.drawer.hidden) renderDrawer();
  renderChrome();
}

async function addDirectoryFromPicker() {
  if (!directoriesSupported()) {
    toast('当前浏览器不支持读取本地文件夹（需要 Chrome 122+）');
    return;
  }
  closeDrawer({ restoreFocus: false });
  let handle = null;
  try {
    handle = await pickDirectory();
  } catch (error) {
    console.error('[页边] 选择目录失败', error);
    toast('无法打开文件夹选择器');
    return;
  }
  if (!handle) return;

  for (const dir of directories) {
    try {
      if (await dir.handle.isSameEntry(handle)) {
        await openDirectory(dir.id);
        toast(`「${dir.name}」已经在列表里`);
        return;
      }
    } catch {
      /* 句柄失效，继续按新目录处理 */
    }
  }

  const record = { id: uid('dir'), name: handle.name, addedAt: Date.now(), handle };
  try {
    await saveDirectory(record);
  } catch (error) {
    console.error('[页边] 无法保存目录句柄', error);
    toast('无法记住这个目录，浏览器可能禁止了本地存储');
    return;
  }
  directories.push({ ...record, state: 'granted' });
  await openDirectory(record.id);
  toast(`已导入「${record.name}」`);
}

async function openDirectory(id) {
  const dir = directories.find((d) => d.id === id);
  if (!dir) return;
  if (draft) await saveNow();

  if (activeDirId !== id) {
    activeFile = null;
    dirState = { status: 'loading', files: [], truncated: false };
  }
  activeDirId = id;
  searchQuery = '';
  els.searchInput.value = '';
  dirListSignature = '';
  closeDrawer({ restoreFocus: false });
  setView('list');
  renderChrome();
  renderList();

  if (!directoriesSupported()) {
    dirState = { status: 'unsupported', files: [], truncated: false };
    dirListSignature = '';
    renderChrome();
    renderList();
    return;
  }

  const state = await accessState(dir.handle);
  dir.state = state;
  if (state === 'granted') {
    await scanActiveDirectory();
    return;
  }
  dirState =
    state === 'missing'
      ? { status: 'missing', files: [], truncated: false }
      : { status: 'prompt', files: [], truncated: false };
  stopDirWatching();
  dirListSignature = '';
  renderChrome();
  renderList();
}

function clearDirectorySelection() {
  if (!activeDirId) return;
  activeDirId = null;
  activeFile = null;
  dirState = { status: 'idle', files: [], truncated: false };
  stopDirWatching();
  dirListSignature = '';
  listSignature = '';
  if (view !== 'list') setView('list');
  renderChrome();
}

function exitDirectory() {
  closeSearch();
  clearDirectorySelection();
  listSignature = '';
  renderList();
}

async function grantDirectory(dir) {
  const state = await askPermission(dir.handle);
  if (state !== 'granted') {
    toast('没有获得读取权限');
    return;
  }
  dir.state = 'granted';
  if (dir.id === activeDirId) {
    await scanActiveDirectory();
    return;
  }
  if (!els.drawer.hidden) renderDrawer();
  toast('已授权');
}

function grantActiveDirectory() {
  const dir = activeDirectory();
  if (dir) void grantDirectory(dir);
}

async function reselectDirectory(dir) {
  if (!directoriesSupported()) {
    toast('当前浏览器不支持读取本地文件夹（需要 Chrome 122+）');
    return;
  }
  let handle = null;
  try {
    handle = await pickDirectory();
  } catch (error) {
    console.error('[页边] 重新选择目录失败', error);
    toast('无法打开文件夹选择器');
    return;
  }
  if (!handle) return;
  dir.handle = handle;
  dir.name = handle.name;
  dir.state = 'granted';
  try {
    await saveDirectory(dir);
  } catch (error) {
    console.warn('[页边] 无法更新目录句柄', error);
  }
  if (dir.id === activeDirId) {
    activeFile = null;
    await scanActiveDirectory();
  } else if (!els.drawer.hidden) {
    renderDrawer();
  }
  toast('已重新连接');
}

function removeDirectoryFlow(dir) {
  openDialog({
    title: `移除「${dir.name}」？`,
    message: '只是把这个文件夹从列表里去掉，磁盘上的文件不会受影响。',
    confirmText: '移除',
    danger: true,
    onConfirm: async () => {
      try {
        await removeDirectory(dir.id);
      } catch (error) {
        console.warn('[页边] 移除目录记录失败', error);
      }
      directories = directories.filter((d) => d.id !== dir.id);
      if (activeDirId === dir.id) {
        activeDirId = null;
        activeFile = null;
        dirState = { status: 'idle', files: [], truncated: false };
        stopDirWatching();
        dirListSignature = '';
        listSignature = '';
        if (view !== 'list') setView('list');
        renderChrome();
        renderList();
      }
      if (!els.drawer.hidden) renderDrawer();
      toast('已移除目录');
    }
  });
}

function stopDirWatching() {
  if (stopDirWatch) {
    stopDirWatch();
    stopDirWatch = null;
  }
  if (dirPollTimer) {
    clearInterval(dirPollTimer);
    dirPollTimer = null;
  }
}

function startDirPolling(dir) {
  if (dirPollTimer) return;
  dirPollTimer = setInterval(() => {
    if (document.visibilityState === 'hidden') return;
    if (activeDirId !== dir.id || !activeDirectory()) return;
    void scanActiveDirectory({ quiet: true });
  }, 8000);
}

function startDirWatching(dir) {
  stopDirWatching();
  if (watchersSupported()) {
    const stop = watchDirectory(
      dir.handle,
      () => {
        if (activeDirId === dir.id) void scanActiveDirectory({ quiet: true });
      },
      () => {
        if (activeDirId === dir.id) startDirPolling(dir);
      }
    );
    if (stop) {
      stopDirWatch = stop;
      return;
    }
  }
  /* 没有 FileSystemObserver，或监听建立失败：面板可见时低频轮询 */
  startDirPolling(dir);
}

async function scanActiveDirectory({ quiet = false } = {}) {
  const dir = activeDirectory();
  if (!dir) return;
  const token = ++dirScanToken;

  if (!quiet) {
    dirState = { status: 'loading', files: [], truncated: false };
    dirListSignature = '';
    renderChrome();
    renderList();
  }

  try {
    const { files, directories, truncated } = await scanDirectory(dir.handle);
    if (token !== dirScanToken) return;
    dirState = { status: 'granted', files, directories, truncated };
    dir.state = 'granted';
    dirListSignature = '';
    startDirWatching(dir);
    renderChrome();
    renderList();
    if (activeFile && view === 'reader') {
      if (!files.some((entry) => entry.path === activeFile.path)) {
        activeFile = null;
        setView('list');
        toast('这个文件已经被移走或删除');
      } else {
        await reloadActiveFile({ quiet: true });
      }
    }
  } catch (error) {
    if (token !== dirScanToken) return;
    console.error('[页边] 读取目录失败', error);
    const name = error && error.name;
    if (name === 'NotAllowedError') {
      dirState = { status: 'prompt', files: [], truncated: false };
    } else if (name === 'NotFoundError' || name === 'TypeMismatchError') {
      dirState = { status: 'missing', files: [], truncated: false };
      dir.state = 'missing';
    } else {
      dirState = { status: 'error', files: [], truncated: false };
    }
    stopDirWatching();
    dirListSignature = '';
    renderChrome();
    renderList();
  }
}

function formatSize(bytes) {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function renderReader() {
  if (!activeFile || !activeDirectory()) return;
  const markdown = isMarkdown(activeFile.name);
  const { title, body } = markdown ? splitHeading(activeFile.text) : { body: activeFile.text };
  els.readerPath.textContent = activeFile.path;
  els.readerTitle.textContent = title || fileTitle(activeFile);
  els.readerMeta.textContent = `${formatFull(activeFile.mtime)} 更新 · ${formatSize(activeFile.size)}`;
  els.readerBody.classList.toggle('is-plain-text', !markdown);
  if (!body.trim()) {
    els.readerBody.innerHTML = '<p style="color:var(--ink-mute)">这个文件是空的。</p>';
  } else if (markdown) {
    els.readerBody.innerHTML = renderMarkdown(body);
  } else {
    els.readerBody.textContent = body;
  }
  for (const link of els.readerBody.querySelectorAll('a[href="#"]')) {
    link.removeAttribute('href');
  }
}

async function openDirFile(path) {
  const dir = activeDirectory();
  if (!dir) return;
  const entry = dirState.files.find((file) => file.path === path);
  if (!entry) {
    toast('找不到这个文件');
    return;
  }

  let permission = await accessState(dir.handle);
  if (permission !== 'granted') {
    permission = await askPermission(dir.handle);
    if (permission !== 'granted') {
      dirState = { status: 'prompt', files: [], truncated: false };
      dirListSignature = '';
      renderChrome();
      renderList();
      toast('需要读取权限才能打开文件');
      return;
    }
    dir.state = 'granted';
    if (!dirState.files.length) {
      await scanActiveDirectory();
      return;
    }
  }

  try {
    const { text, size, mtime } = await readEntry(entry);
    activeFile = { ...entry, text, size, mtime };
  } catch (error) {
    console.error('[页边] 读取文件失败', error);
    toast(error && error.name === 'NotFoundError' ? '文件已经被移走或删除' : '无法读取这个文件');
    void scanActiveDirectory({ quiet: true });
    return;
  }
  renderReader();
  dirListSignature = '';
  setView('reader');
}

async function reloadActiveFile({ quiet = false } = {}) {
  if (!activeFile) return;
  try {
    const { text, size, mtime } = await readEntry(activeFile);
    const changed = text !== activeFile.text;
    activeFile = { ...activeFile, text, size, mtime };
    if (view === 'reader') renderReader();
    dirListSignature = '';
    if (!quiet) {
      renderList();
      toast('已重新读取');
    } else if (changed && view === 'reader') {
      toast('文件已更新');
    }
  } catch (error) {
    console.error('[页边] 刷新文件失败', error);
    toast('无法读取这个文件，它可能已经被移走');
    void scanActiveDirectory({ quiet: true });
  }
}

function openDirMenu(anchor, dir) {
  openMenu(anchor, [
    { icon: 'refresh', label: '重新授权', onClick: () => void grantDirectory(dir) },
    { icon: 'folder', label: '重新选择文件夹', onClick: () => void reselectDirectory(dir) },
    { sep: true },
    { icon: 'trash', label: '移除目录', danger: true, onClick: () => removeDirectoryFlow(dir) }
  ]);
}

/* ============================================================
   编辑器
   ============================================================ */

function noteById(id) {
  return snapshot ? snapshot.notes.find((n) => n.id === id) || null : null;
}

function fillEditorFields() {
  els.titleInput.value = draft ? draft.title : '';
  els.bodyInput.value = draft ? draft.body : '';
  updateWordCount();
}

async function openNote(id, { focusTitle = false, focusBody = false } = {}) {
  if (!snapshot) return;
  if (draft && draft.id !== id) await saveNow();
  const note = noteById(id);
  if (!isNote(note)) return;

  selectedId = id;
  lastListFocusId = id;
  draft = { id: note.id, title: note.title, body: note.body };
  dirty = false;
  setSaveState('已保存', false);
  renderEditorContext();
  fillEditorFields();
  setView('editor');
  setPreview(!focusTitle && !focusBody, { focusBody: false });
  if (focusTitle) {
    els.titleInput.focus({ preventScroll: true });
    els.titleInput.setSelectionRange(els.titleInput.value.length, els.titleInput.value.length);
  } else if (focusBody) {
    els.bodyInput.focus({ preventScroll: true });
  } else {
    els.btnPreview.focus({ preventScroll: true });
  }
}

function renderEditorContext() {
  if (!draft) return;
  const note = noteById(draft.id);
  if (!note) return;
  const info = wsInfo(note.workspaceId);
  els.editorDot.style.background = colorValue(info.color);
  els.editorWsName.textContent = info.name;
}

function setView(next) {
  if (view === next) return;
  view = next;
  els.app.dataset.view = next;
  els.listView.inert = next !== 'list';
  els.editorView.inert = next !== 'editor';
  els.readerView.inert = next !== 'reader';
  els.listSignature = '';
  dirListSignature = '';
  if (next === 'editor') {
    renderList();
  } else if (next === 'reader') {
    renderList();
  } else {
    selectedId = null;
    renderList();
    if (activeDirId) {
      const fileRow = activeFile
        ? els.list.querySelector(`.row[data-path="${CSS.escape(activeFile.path)}"]`)
        : null;
      if (fileRow) fileRow.focus();
      else els.wsChip.focus({ preventScroll: true });
      return;
    }
    const row = lastListFocusId
      ? els.list.querySelector(`.row[data-id="${CSS.escape(lastListFocusId)}"]`)
      : null;
    if (row) row.focus();
    else els.fab.focus({ preventScroll: true });
  }
}

function setSaveState(text, pending) {
  els.saveState.textContent = text;
  els.saveState.classList.toggle('is-saving', Boolean(pending));
}

function updateWordCount() {
  const text = draft ? `${draft.title}\n${draft.body}` : '';
  const count = countWords(text);
  els.wordCount.textContent = `${count} 字`;
}

function setPreview(on, { focusBody = true } = {}) {
  previewMode = on;
  els.titleInput.readOnly = on;
  els.bodyInput.hidden = on;
  els.previewBody.hidden = !on;
  els.btnPreview.textContent = on ? '编辑' : '预览';
  els.btnPreview.classList.toggle('is-on', on);
  els.btnPreview.setAttribute('aria-pressed', String(on));
  if (on) renderPreview();
  else if (draft && focusBody) els.bodyInput.focus({ preventScroll: true });
}

function renderPreview() {
  if (!draft) return;
  const source = draft.body.trim();
  els.previewBody.innerHTML = source
    ? renderMarkdown(draft.body)
    : '<p style="color:var(--ink-mute)">还没有内容。切回编辑开始写。</p>';
  for (const link of els.previewBody.querySelectorAll('a[href="#"]')) {
    link.removeAttribute('href');
  }
}

function onEditorInput() {
  if (!draft) return;
  draft.title = els.titleInput.value;
  draft.body = els.bodyInput.value;
  dirty = true;
  updateWordCount();
  renderEditorContext();
  if (previewMode) renderPreview();
  scheduleSave();
}

function scheduleSave() {
  clearTimeout(saveTimer);
  setSaveState('未保存', true);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void saveNow();
  }, 550);
}

function waitForSaving() {
  if (!saving) return Promise.resolve();
  return new Promise((resolve) => {
    const tick = () => {
      if (saving) setTimeout(tick, 40);
      else resolve();
    };
    tick();
  });
}

async function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!draft) return;
  if (saving) await waitForSaving();
  if (!dirty) {
    setSaveState('已保存', false);
    return;
  }
  const payload = { ...draft };
  dirty = false;
  saving = true;
  setSaveState('保存中…', true);
  let ok = true;
  try {
    await mutate((state) => {
      const note = state.notes.find((n) => n.id === payload.id);
      if (!note) return;
      if (note.title === payload.title && note.body === payload.body) return;
      note.title = payload.title;
      note.body = payload.body;
      note.updatedAt = Date.now();
    });
  } catch (error) {
    ok = false;
    dirty = true;
    toast('保存失败：浏览器存储空间可能已满');
    console.error('[页边] 保存失败', error);
  } finally {
    saving = false;
  }

  if (!ok) {
    setSaveState('保存失败', true);
    return;
  }
  if (dirty) {
    setSaveState('未保存', true);
    void saveNow();
  } else {
    setSaveState('已保存', false);
  }
}

async function createNote(initialBody = '') {
  if (!snapshot) return;
  await saveNow();
  clearDirectorySelection();
  const active = snapshot.settings.activeWorkspaceId;
  const workspaceId = active === ALL_WORKSPACES ? INBOX_ID : active;
  const now = Date.now();
  const note = {
    id: uid('n'),
    workspaceId,
    title: '',
    body: initialBody,
    pinned: false,
    createdAt: now,
    updatedAt: now
  };
  await mutate((state) => {
    state.notes.unshift(note);
  });
  openNote(note.id, { focusTitle: true });
}

async function deleteNote(id) {
  const note = noteById(id);
  if (!note) return;
  openDialog({
    title: '删除这条笔记？',
    message: `「${noteTitle(note)}」删除后无法恢复。`,
    confirmText: '删除',
    danger: true,
    onConfirm: async () => {
      if (draft && draft.id === id) {
        clearTimeout(saveTimer);
        saveTimer = null;
        dirty = false;
        draft = null;
      }
      await mutate((state) => {
        state.notes = state.notes.filter((n) => n.id !== id);
      });
      if (selectedId === id) {
        selectedId = null;
        setView('list');
      }
      toast('已删除');
    }
  });
}

async function duplicateNote(id) {
  const note = noteById(id);
  if (!note) return;
  await saveNow();
  const now = Date.now();
  const copy = {
    id: uid('n'),
    workspaceId: note.workspaceId,
    title: `${noteTitle(note)}（副本）`,
    body: note.body,
    pinned: false,
    createdAt: now,
    updatedAt: now
  };
  await mutate((state) => {
    state.notes.unshift(copy);
  });
  openNote(copy.id, { focusBody: true });
  toast('已复制一份');
}

async function togglePin(id) {
  await mutate((state) => {
    const note = state.notes.find((n) => n.id === id);
    if (note) note.pinned = !note.pinned;
  });
  closeMenu();
  const note = noteById(id);
  toast(note && note.pinned ? '已置顶' : '已取消置顶');
}

async function moveNote(id, workspaceId) {
  await mutate((state) => {
    const note = state.notes.find((n) => n.id === id);
    if (note) note.workspaceId = workspaceId;
  });
  closeMenu();
  renderEditorContext();
  toast(`已移到「${wsInfo(workspaceId).name}」`);
}

function demoteHeadings(markdown) {
  let fence = null;
  return String(markdown)
    .split('\n')
    .map((line) => {
      const marker = line.match(/^\s*(```|~~~)/);
      if (marker) {
        if (fence && line.trim().startsWith(fence)) fence = null;
        else if (!fence) fence = marker[1];
        return line;
      }
      if (fence) return line;
      return line.replace(/^(#{1,4})(\s+)/, (_, hashes, space) => '#'.repeat(Math.min(6, hashes.length + 2)) + space);
    })
    .join('\n');
}

function exportNoteMarkdown(note) {
  const info = wsInfo(note.workspaceId);
  const content = `# ${noteTitle(note)}\n\n- 工作空间：${info.name}\n- 更新时间：${formatFull(note.updatedAt)}\n\n${demoteHeadings(note.body)}\n`;
  download(`${sanitizeFilename(noteTitle(note))}.md`, content, 'text/markdown;charset=utf-8');
  closeMenu();
  toast('已导出 Markdown');
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ============================================================
   菜单
   ============================================================ */

function openMenu(anchor, items, { align = 'right' } = {}) {
  closeMenu();
  els.menu.innerHTML = '';
  const actions = [];

  for (const item of items) {
    if (!item) continue;
    if (item.sep) {
      const sep = document.createElement('div');
      sep.className = 'menu-sep';
      els.menu.appendChild(sep);
      continue;
    }
    if (item.heading) {
      const heading = document.createElement('div');
      heading.className = 'menu-note';
      heading.textContent = item.heading;
      els.menu.appendChild(heading);
      continue;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `menu-item${item.danger ? ' is-danger' : ''}`;
    button.setAttribute('role', 'menuitem');
    button.disabled = Boolean(item.disabled);
    if (item.title) button.title = item.title;

    const lead = item.dot
      ? `<span class="ws-dot" style="background:${item.dot}"></span>`
      : item.icon
        ? icon(item.icon)
        : '<span class="ws-dot" style="background:transparent"></span>';

    button.innerHTML = `
      ${lead}
      <span class="menu-label">${escapeHtml(item.label)}</span>
      ${item.suffixIcon ? `<span class="menu-check">${icon(item.suffixIcon)}</span>` : ''}
      ${item.shortcut ? `<span class="shortcut">${escapeHtml(item.shortcut)}</span>` : ''}
    `;

    const index = actions.length;
    actions.push(item.onClick || null);
    button.dataset.index = String(index);
    els.menu.appendChild(button);
  }

  els.menu.hidden = false;
  const rect = anchor.getBoundingClientRect();
  const appRect = els.app.getBoundingClientRect();
  const width = els.menu.offsetWidth;
  const height = els.menu.offsetHeight;
  let left = align === 'right' ? rect.right - appRect.left - width : rect.left - appRect.left;
  left = Math.max(8, Math.min(left, appRect.width - width - 8));
  let top = rect.bottom - appRect.top + 6;
  if (top + height > appRect.height - 8) {
    top = Math.max(8, rect.top - appRect.top - height - 6);
  }
  els.menu.style.left = `${left}px`;
  els.menu.style.top = `${top}px`;
  els.menu.style.maxHeight = `${appRect.height - top - 12}px`;
  menuState = { anchor, actions };
  els.menu.setAttribute('data-anchor', anchor.id || '');
  const firstItem = els.menu.querySelector('.menu-item:not([disabled])');
  if (firstItem) requestAnimationFrame(() => firstItem.focus());
}

function closeMenu({ restoreFocus = false } = {}) {
  if (!menuState) return;
  const anchor = menuState.anchor;
  els.menu.hidden = true;
  els.menu.innerHTML = '';
  els.menu.removeAttribute('data-anchor');
  menuState = null;
  if (restoreFocus && anchor && document.contains(anchor)) anchor.focus();
}

/* ============================================================
   对话框
   ============================================================ */

function openDialog({
  title,
  message = '',
  input = false,
  value = '',
  placeholder = '',
  confirmText = '确定',
  cancelText = '取消',
  danger = false,
  secondary = null,
  onConfirm
}) {
  dialogPrevFocus = document.activeElement;
  dialogState = { onConfirm, secondary, danger };
  els.dialogTitle.textContent = title;
  els.dialogMessage.textContent = message;
  els.dialogMessage.hidden = !message;
  els.dialogInput.hidden = !input;
  els.dialogInput.value = value;
  els.dialogInput.placeholder = placeholder;
  els.dialogConfirm.textContent = confirmText;
  els.dialogConfirm.classList.toggle('is-danger', danger);
  els.dialogCancel.textContent = cancelText;
  els.dialogCancel.hidden = !cancelText;

  const actions = els.dialogWrap.querySelector('.dialog-actions');
  actions.querySelectorAll('.dialog-secondary').forEach((el) => el.remove());
  if (secondary) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `text-btn dialog-secondary${secondary.danger ? ' is-danger' : ''}`;
    button.textContent = secondary.label;
    button.style.marginRight = 'auto';
    if (secondary.danger) button.style.color = 'var(--danger)';
    button.addEventListener('click', async () => {
      const action = secondary.onClick;
      closeDialog();
      if (action) await action();
    });
    actions.prepend(button);
  }

  els.dialogWrap.hidden = false;
  requestAnimationFrame(() => {
    if (input) {
      els.dialogInput.focus();
      els.dialogInput.select();
    } else {
      els.dialogConfirm.focus();
    }
  });
}

function closeDialog({ restoreFocus = true } = {}) {
  if (!dialogState) return;
  els.dialogWrap.hidden = true;
  dialogState = null;
  const previous = dialogPrevFocus;
  dialogPrevFocus = null;
  if (restoreFocus && previous && document.contains(previous)) previous.focus();
}

function confirmDialog() {
  if (!dialogState) return;
  const { onConfirm, danger } = dialogState;
  const needsInput = !els.dialogInput.hidden;
  const value = els.dialogInput.value.trim();
  if (needsInput && !value) {
    els.dialogInput.focus();
    return;
  }
  closeDialog({ restoreFocus: false });
  if (onConfirm) void onConfirm(needsInput ? value : undefined);

  if (danger) {
    /* 删除确认不做额外操作 */
  }
}

/* ============================================================
   搜索
   ============================================================ */

function openSearch() {
  if (!snapshot) return;
  if (view === 'editor') {
    void saveNow();
    setView('list');
  } else if (view === 'reader') {
    setView('list');
  }
  if (searchOpen) {
    els.searchInput.focus();
    els.searchInput.select();
    return;
  }
  searchOpen = true;
  searchAll = snapshot.settings.activeWorkspaceId === ALL_WORKSPACES;
  els.searchbar.hidden = false;
  els.btnSearch.setAttribute('aria-pressed', 'true');
  renderChrome();
  renderList();
  els.searchInput.value = searchQuery;
  els.searchInput.focus();
  els.searchInput.select();
}

function closeSearch() {
  if (!searchOpen) return;
  searchOpen = false;
  searchQuery = '';
  els.searchInput.value = '';
  els.searchbar.hidden = true;
  els.btnSearch.setAttribute('aria-pressed', 'false');
  dirListSignature = '';
  renderList();
  els.btnSearch.focus();
}

function onSearchInput() {
  searchQuery = els.searchInput.value;
  els.listSignature = '';
  dirListSignature = '';
  renderList();
}

/* ============================================================
   导入 / 导出
   ============================================================ */

function exportAllJson() {
  const payload = {
    app: 'margin-notes',
    version: 1,
    exportedAt: new Date().toISOString(),
    workspaces: snapshot.workspaces,
    notes: snapshot.notes
  };
  download(`页边笔记-备份-${stamp()}.json`, JSON.stringify(payload, null, 2), 'application/json');
  closeMenu();
  toast(`已导出 ${snapshot.notes.length} 条笔记`);
}

function exportAllMarkdown() {
  const lines = ['# 页边笔记', '', `导出时间：${formatFull(Date.now())}`, ''];
  for (const workspace of snapshot.workspaces) {
    const notes = snapshot.notes
      .filter((n) => n.workspaceId === workspace.id)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    if (!notes.length) continue;
    lines.push('', `## ${workspace.name}`, '');
    for (const note of notes) {
      lines.push(`### ${noteTitle(note)}`, '', `> 更新于 ${formatFull(note.updatedAt)}`, '', demoteHeadings(note.body), '', '---', '');
    }
  }
  download(`页边笔记-${stamp()}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
  closeMenu();
  toast('已导出 Markdown');
}

async function importFromFile(file) {
  try {
    const text = await file.text();
    const raw = JSON.parse(text);
    if (!raw || !Array.isArray(raw.notes) || !Array.isArray(raw.workspaces)) {
      toast('这个文件不是页边笔记的备份');
      return;
    }
    const incoming = normalizeState(raw);
    let importedNotes = 0;
    await mutate((state) => {
      const map = new Map();
      for (const workspace of incoming.workspaces) {
        if (workspace.id === INBOX_ID) {
          map.set(workspace.id, INBOX_ID);
          continue;
        }
        const existing = state.workspaces.find((w) => w.name === workspace.name);
        if (existing) {
          map.set(workspace.id, existing.id);
        } else {
          const id = uid('ws');
          state.workspaces.push({ ...workspace, id, createdAt: Date.now() });
          map.set(workspace.id, id);
        }
      }
      for (const note of incoming.notes) {
        const now = Date.now();
        state.notes.unshift({
          id: uid('n'),
          workspaceId: map.get(note.workspaceId) || INBOX_ID,
          title: note.title,
          body: note.body,
          pinned: Boolean(note.pinned),
          createdAt: note.createdAt || now,
          updatedAt: note.updatedAt || now
        });
        importedNotes += 1;
      }
    });
    closeMenu();
    toast(importedNotes ? `已导入 ${importedNotes} 条笔记` : '文件里没有笔记');
  } catch (error) {
    console.error('[页边] 导入失败', error);
    toast('导入失败：文件格式无法识别');
  }
}

/* ============================================================
   连锁菜单
   ============================================================ */

function openTopMenu() {
  if (!snapshot) return;
  const theme = snapshot.settings.theme;
  openMenu(els.btnMenu, [
    { icon: 'upload', label: '导入笔记…', onClick: () => triggerImport() },
    { icon: 'download', label: '导出全部（JSON）', onClick: exportAllJson },
    { icon: 'download', label: '导出为 Markdown', onClick: exportAllMarkdown },
    { sep: true },
    { heading: '主题' },
    {
      icon: 'auto',
      label: '跟随系统',
      suffixIcon: theme === 'auto' ? 'check' : null,
      onClick: () => setTheme('auto')
    },
    {
      icon: 'sun',
      label: '浅色',
      suffixIcon: theme === 'light' ? 'check' : null,
      onClick: () => setTheme('light')
    },
    {
      icon: 'moon',
      label: '深色',
      suffixIcon: theme === 'dark' ? 'check' : null,
      onClick: () => setTheme('dark')
    },
    { sep: true },
    { icon: 'info', label: '使用说明与快捷键', onClick: showHelp }
  ]);
}

function openNoteMenu() {
  if (!draft) return;
  const note = noteById(draft.id);
  if (!note) return;
  const items = [
    {
      icon: 'pin',
      label: note.pinned ? '取消置顶' : '置顶笔记',
      onClick: () => togglePin(note.id)
    },
    { icon: 'copy', label: '复制笔记', onClick: () => duplicateNote(note.id) },
    { icon: 'doc', label: '导出为 Markdown', onClick: () => exportNoteMarkdown(note) },
    { sep: true },
    { heading: '移到工作空间' },
    ...snapshot.workspaces.map((workspace) => ({
      dot: colorValue(workspace.color),
      label: workspace.name,
      disabled: workspace.id === note.workspaceId,
      suffixIcon: workspace.id === note.workspaceId ? 'check' : null,
      onClick: () => moveNote(note.id, workspace.id)
    })),
    { sep: true },
    { icon: 'trash', label: '删除笔记', danger: true, onClick: () => deleteNote(note.id) }
  ];
  openMenu(els.btnNoteMenu, items);
}

function openWorkspaceMenu(anchor, workspace) {
  openMenu(anchor, [
    {
      icon: 'pencil',
      label: '重命名',
      onClick: () => renameWorkspace(workspace)
    },
    {
      icon: 'trash',
      label: '删除工作空间',
      danger: true,
      disabled: workspace.id === INBOX_ID,
      title: workspace.id === INBOX_ID ? '收集箱不能删除' : '',
      onClick: () => deleteWorkspace(workspace)
    }
  ]);
}

function setTheme(theme) {
  closeMenu();
  mutate((state) => {
    state.settings.theme = theme;
  }).then(() => toast(`主题：${{ auto: '跟随系统', light: '浅色', dark: '深色' }[theme]}`));
}

function renameWorkspace(workspace) {
  closeMenu();
  openDialog({
    title: '重命名工作空间',
    input: true,
    value: workspace.name,
    placeholder: '工作空间名称',
    confirmText: '保存',
    onConfirm: async (value) => {
      await mutate((state) => {
        const target = state.workspaces.find((w) => w.id === workspace.id);
        if (target) target.name = value.slice(0, 24);
      });
      toast('已重命名');
    }
  });
}

function deleteWorkspace(workspace) {
  closeMenu();
  const count = snapshot.notes.filter((n) => n.workspaceId === workspace.id).length;
  openDialog({
    title: `删除「${workspace.name}」？`,
    message:
      count > 0
        ? `这个工作空间里的 ${count} 条笔记会移到「收集箱」，不会被删除。`
        : '这个工作空间里还没有笔记。',
    confirmText: '删除',
    danger: true,
    onConfirm: async () => {
      await mutate((state) => {
        state.notes.forEach((note) => {
          if (note.workspaceId === workspace.id) note.workspaceId = INBOX_ID;
        });
        state.workspaces = state.workspaces.filter((w) => w.id !== workspace.id);
        if (state.settings.activeWorkspaceId === workspace.id) {
          state.settings.activeWorkspaceId = INBOX_ID;
        }
      });
      closeDrawer({ restoreFocus: false });
      toast('已删除工作空间');
    }
  });
}

function helpParagraph(text, className = '') {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  if (className) paragraph.className = className;
  return paragraph;
}

function showHelp() {
  closeMenu();
  openDialog({
    title: '页边笔记',
    confirmText: '知道了',
    cancelText: '',
    onConfirm: () => {}
  });

  const message = els.dialogMessage;
  message.hidden = false;
  message.textContent = '';
  message.append(helpParagraph('在侧边栏随手记，用工作空间分门别类。所有内容只保存在本机浏览器里。'));

  const keys = document.createElement('div');
  keys.className = 'help-keys';
  const shortcuts = [
    ['Ctrl / ⌘ + Shift + Y', '打开 / 聚焦侧边栏'],
    ['/ 或 Ctrl + Shift + K', '搜索笔记'],
    ['N', '新建笔记'],
    ['Ctrl / ⌘ + S', '立即保存'],
    ['Ctrl / ⌘ + E', '预览 / 编辑'],
    ['Esc', '关闭弹层或返回列表']
  ];
  for (const [key, description] of shortcuts) {
    const keyEl = document.createElement('span');
    keyEl.className = 'help-key';
    keyEl.textContent = key;
    const descEl = document.createElement('span');
    descEl.className = 'help-desc';
    descEl.textContent = description;
    keys.append(keyEl, descEl);
  }
  message.append(keys);

  message.append(helpParagraph('在输入框里时，单键快捷键不生效。', 'help-note'));
  message.append(helpParagraph('在网页里选中文字，右键「保存选中文字到页边笔记」，会存进当前工作空间。'));
  message.append(helpParagraph('支持 Markdown：标题、列表、待办、引用、代码、链接和表格。'));
  message.append(
    helpParagraph('工作空间抽屉里的「导入目录（只读）」可以浏览本地 Markdown 和 TXT 文件；文件内容只显示、不写入浏览器存储，重启后需要重新授权。', 'help-note')
  );
}

/* ============================================================
   导入触发
   ============================================================ */

let fileInput = null;

function triggerImport() {
  closeMenu();
  if (!fileInput) {
    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json,application/json';
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (file) void importFromFile(file);
      fileInput.value = '';
    });
    document.body.appendChild(fileInput);
  }
  fileInput.click();
}

/* ============================================================
   全局渲染
   ============================================================ */

function renderAll() {
  if (!snapshot) return;

  if (draft && !noteById(draft.id)) {
    draft = null;
    dirty = false;
    if (view === 'editor') setView('list');
  }

  applyTheme();
  renderChrome();
  renderList();
  if (view === 'editor') {
    renderEditorContext();
    if (!dirty && draft) {
      const note = noteById(draft.id);
      if (note && (note.title !== draft.title || note.body !== draft.body)) {
        draft = { id: note.id, title: note.title, body: note.body };
        fillEditorFields();
        if (previewMode) renderPreview();
      }
    }
  }
  if (!els.drawer.hidden) renderDrawer();
  handlePendingOpen();
}

function handlePendingOpen() {
  if (!snapshot) return;
  const pending = snapshot.settings.pendingOpenId;
  if (!pending || pending === pendingHandled) return;
  const note = noteById(pending);
  pendingHandled = pending;
  if (note) {
    clearDirectorySelection();
    if (!dirty) {
      setActiveWorkspace(note.workspaceId);
    }
    openNote(note.id, { focusBody: true });
  }
  mutate((state) => {
    if (state.settings.pendingOpenId === pending) state.settings.pendingOpenId = null;
  });
}

/* ============================================================
   事件
   ============================================================ */

function bindEvents() {
  els.wsChip.addEventListener('click', () => {
    if (els.drawer.hidden) openDrawer();
    else closeDrawer();
  });

  els.btnCloseDrawer.addEventListener('click', () => closeDrawer());
  els.scrim.addEventListener('click', () => {
    if (!els.dialogWrap.hidden) closeDialog();
    else closeDrawer();
  });

  els.drawerList.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-edit]');
    if (edit) {
      const workspace = workspaceById(edit.dataset.edit);
      if (workspace) openWorkspaceMenu(edit, workspace);
      return;
    }
    const dirEdit = event.target.closest('[data-dir-edit]');
    if (dirEdit) {
      const dir = directories.find((d) => d.id === dirEdit.dataset.dirEdit);
      if (dir) openDirMenu(dirEdit, dir);
      return;
    }
    const dirOption = event.target.closest('[data-dir]');
    if (dirOption) {
      void openDirectory(dirOption.dataset.dir);
      return;
    }
    const option = event.target.closest('[data-ws]');
    if (!option) return;
    const id = option.dataset.ws;
    setActiveWorkspace(id).then(() => {
      closeDrawer({ restoreFocus: false });
      els.wsChip.focus();
    });
  });

  els.drawerList.addEventListener('keydown', (event) => {
    const dirOption = event.target.closest('.ws-option[data-dir]');
    if (dirOption) {
      if (event.key === 'Enter' || event.key === ' ') {
        if (event.target.closest('[data-dir-edit]')) return;
        event.preventDefault();
        void openDirectory(dirOption.dataset.dir);
      }
      return;
    }
    const option = event.target.closest('.ws-option[data-ws]');
    if (!option) return;
    if (event.key === 'Enter' || event.key === ' ') {
      if (event.target.closest('[data-edit]')) return;
      event.preventDefault();
      setActiveWorkspace(option.dataset.ws).then(() => {
        closeDrawer({ restoreFocus: false });
        els.wsChip.focus();
      });
    }
  });

  els.btnAddDir.addEventListener('click', () => void addDirectoryFromPicker());

  els.btnAddWs.addEventListener('click', () => openWsForm());
  els.btnCancelWs.addEventListener('click', () => hideWsForm());
  els.swatches.addEventListener('click', (event) => {
    const swatch = event.target.closest('[data-color]');
    if (!swatch) return;
    wsFormColor = swatch.dataset.color;
    renderSwatches();
  });
  els.wsForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = els.wsInput.value.trim();
    if (!name) {
      els.wsInput.focus();
      return;
    }
    void createWorkspace(name, wsFormColor);
  });

  els.list.addEventListener('click', (event) => {
    const row = event.target.closest('.row');
    if (!row) return;
    if (row.dataset.path && activeDirId) void openDirFile(row.dataset.path);
    else if (row.dataset.id) openNote(row.dataset.id);
  });

  els.fab.addEventListener('click', () => createNote());

  els.btnSearch.addEventListener('click', () => {
    if (searchOpen) closeSearch();
    else openSearch();
  });
  els.btnCloseSearch.addEventListener('click', () => closeSearch());
  els.btnTheme.addEventListener('click', cycleTheme);
  els.btnMenu.addEventListener('click', () => {
    if (menuState && menuState.anchor === els.btnMenu) closeMenu();
    else openTopMenu();
  });
  els.searchInput.addEventListener('input', onSearchInput);
  els.searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSearch();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const first = els.list.querySelector('.row');
      if (!first) return;
      if (activeDirId) void openDirFile(first.dataset.path);
      else if (first.dataset.id) openNote(first.dataset.id);
    }
  });
  els.searchScope.addEventListener('click', () => setSearchAll(!searchAll));

  els.titleInput.addEventListener('input', onEditorInput);
  els.bodyInput.addEventListener('input', onEditorInput);
  els.titleInput.addEventListener('blur', () => void saveNow());
  els.bodyInput.addEventListener('blur', () => void saveNow());
  els.btnBack.addEventListener('click', async () => {
    await saveNow();
    setView('list');
  });
  els.btnReaderBack.addEventListener('click', () => {
    setView('list');
    renderList();
  });
  els.btnReaderRefresh.addEventListener('click', () => void reloadActiveFile());
  els.btnPreview.addEventListener('click', () => setPreview(!previewMode));
  els.btnNoteMenu.addEventListener('click', () => {
    if (menuState && menuState.anchor === els.btnNoteMenu) closeMenu({ restoreFocus: true });
    else openNoteMenu();
  });

  els.bodyInput.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      const start = els.bodyInput.selectionStart;
      const end = els.bodyInput.selectionEnd;
      els.bodyInput.setRangeText('  ', start, end, 'end');
      onEditorInput();
    }
  });

  els.menu.addEventListener('click', (event) => {
    const item = event.target.closest('.menu-item');
    if (!item || item.disabled || !menuState) return;
    const action = menuState.actions[Number(item.dataset.index)];
    closeMenu();
    if (action) action();
  });

  els.menu.addEventListener('keydown', (event) => {
    const items = [...els.menu.querySelectorAll('.menu-item:not([disabled])')];
    if (!items.length) return;
    const index = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(index + 1) % items.length].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length].focus();
    } else if (event.key === 'Tab') {
      closeMenu();
    }
  });

  els.dialogConfirm.addEventListener('click', confirmDialog);
  els.dialogCancel.addEventListener('click', () => closeDialog());
  els.dialogInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      confirmDialog();
    }
  });
  els.dialogWrap.addEventListener('click', (event) => {
    if (event.target === els.dialogWrap) closeDialog();
  });
  els.dialogWrap.addEventListener('keydown', (event) => trapFocus(els.dialogWrap.querySelector('.dialog'), event));
  els.drawer.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (wsFormOpen) hideWsForm();
      else closeDrawer();
      return;
    }
    trapFocus(els.drawer, event);
  });

  document.addEventListener('pointerdown', (event) => {
    if (!menuState) return;
    if (event.target.closest('.menu') || menuState.anchor === event.target || menuState.anchor?.contains(event.target)) return;
    closeMenu();
  });

  document.addEventListener('keydown', onGlobalKeydown);

  window.addEventListener('pagehide', () => {
    void saveNow();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void saveNow();
  });
}

function onGlobalKeydown(event) {
  const mod = event.metaKey || event.ctrlKey;
  const key = event.key.toLowerCase();
  const target = event.target;
  const typing =
    target instanceof HTMLElement &&
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

  if (event.key === 'Escape') {
    if (!els.dialogWrap.hidden) {
      event.preventDefault();
      closeDialog();
      return;
    }
    if (menuState) {
      event.preventDefault();
      closeMenu({ restoreFocus: true });
      return;
    }
    if (!els.drawer.hidden) {
      event.preventDefault();
      if (wsFormOpen) hideWsForm();
      else closeDrawer();
      return;
    }
    if (searchOpen) {
      event.preventDefault();
      closeSearch();
      return;
    }
    if (view === 'reader') {
      event.preventDefault();
      setView('list');
      renderList();
      return;
    }
    if (view === 'editor') {
      event.preventDefault();
      void saveNow();
      setView('list');
    }
    return;
  }

  if (!mod) {
    if (typing) return;
    if (key === '/') {
      event.preventDefault();
      closeMenu();
      if (searchOpen) els.searchInput.focus();
      else openSearch();
      return;
    }
    if (key === 'n') {
      event.preventDefault();
      closeMenu();
      void createNote();
    }
    return;
  }

  if (key === 'k') {
    event.preventDefault();
    closeMenu();
    if (searchOpen) els.searchInput.focus();
    else openSearch();
    return;
  }

  if (key === 'n') {
    event.preventDefault();
    closeMenu();
    void createNote();
    return;
  }

  if (key === 's') {
    event.preventDefault();
    if (view === 'editor') void saveNow().then(() => toast('已保存'));
    return;
  }

  if (key === 'e' && view === 'editor') {
    event.preventDefault();
    setPreview(!previewMode);
  }
}

/* ============================================================
   启动
   ============================================================ */

async function init() {
  hydrateIcons(document);
  bindEvents();
  snapshot = await load();
  els.app.dataset.view = 'list';
  els.listView.inert = false;
  els.editorView.inert = true;
  els.readerView.inert = true;
  applyTheme();
  renderAll();
  if (snapshot.settings.pendingOpenId) handlePendingOpen();
  void refreshDirectories();
}

init().catch((error) => {
  console.error('[页边] 初始化失败', error);
  toast('初始化失败，请重新加载扩展');
});

subscribe((next) => {
  snapshot = next;
  renderAll();
});
