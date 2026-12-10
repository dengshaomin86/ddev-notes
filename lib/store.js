/**
 * 页边笔记 · 数据层
 * 同一份模块同时被侧边栏页面和后台 Service Worker 使用。
 * 有 chrome.storage 时用 chrome.storage.local，否则退化为 localStorage（方便本地预览）。
 */

const STORAGE_KEY = 'margin.state.v1';

export const INBOX_ID = 'ws_inbox';
export const ALL_WORKSPACES = 'all';

export const WORKSPACE_COLORS = [
  { id: 'pine', name: '松绿', value: '#2F6B55' },
  { id: 'indigo', name: '靛蓝', value: '#3D5A96' },
  { id: 'clay', name: '陶土', value: '#A65A3E' },
  { id: 'plum', name: '梅子', value: '#7B4A6F' },
  { id: 'ochre', name: '赭黄', value: '#96762A' },
  { id: 'slate', name: '青灰', value: '#4C6A72' }
];

const THEMES = ['auto', 'light', 'dark'];

export function uid(prefix = 'n') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function colorValue(colorId) {
  const found = WORKSPACE_COLORS.find((c) => c.id === colorId);
  return found ? found.value : WORKSPACE_COLORS[0].value;
}

export function escapeText(value) {
  return String(value ?? '');
}

function seedState() {
  const now = Date.now();
  const workspaces = [
    { id: INBOX_ID, name: '收集箱', color: 'slate', createdAt: now - 86400000 * 3 },
    { id: 'ws_work', name: '工作', color: 'indigo', createdAt: now - 86400000 * 2 },
    { id: 'ws_read', name: '阅读', color: 'pine', createdAt: now - 86400000 }
  ];

  const notes = [
    {
      id: 'n_welcome',
      workspaceId: INBOX_ID,
      title: '欢迎来到页边',
      body: [
        '页边把笔记放在浏览器侧边，随手记下，再按工作空间归位。',
        '',
        '**可以试试**',
        '- 点右下角的 + 新建一条笔记',
        '- 点上方的工作空间，切换笔记所在的分区',
        '- 按 `Ctrl + K` 搜索全部笔记',
        '',
        '在网页里选中文字后点右键，可以把摘录直接存进当前工作空间。',
        '',
        '> 笔记支持 Markdown：标题、列表、引用、`代码`、**加粗** 和 [链接](https://example.com)。'
      ].join('\n'),
      pinned: true,
      createdAt: now - 7200000,
      updatedAt: now - 7200000
    },
    {
      id: 'n_work_todo',
      workspaceId: 'ws_work',
      title: '本周待办',
      body: [
        '## 本周',
        '- [ ] 整理周一评审的会议纪要',
        '- [ ] 给登录页补上错误提示',
        '- [x] 更新依赖版本',
        '',
        '## 下周',
        '- 准备季度复盘的数据'
      ].join('\n'),
      pinned: false,
      createdAt: now - 90000000,
      updatedAt: now - 5400000
    },
    {
      id: 'n_read_quote',
      workspaceId: 'ws_read',
      title: '读到一个好句子',
      body: [
        '> 写作是把混乱的想法摆到桌面上，然后一条一条地擦干净。',
        '',
        '—— 记于某天的通勤路上'
      ].join('\n'),
      pinned: false,
      createdAt: now - 108000000,
      updatedAt: now - 100800000
    }
  ];

  return {
    version: 1,
    workspaces,
    notes,
    settings: {
      activeWorkspaceId: INBOX_ID,
      theme: 'auto',
      pendingOpenId: null
    },
    updatedAt: now
  };
}

export function normalizeState(raw) {
  if (!raw || !Array.isArray(raw.workspaces) || !Array.isArray(raw.notes)) {
    return seedState();
  }

  const seenWs = new Set();
  const workspaces = raw.workspaces
    .filter((w) => w && w.id && w.name)
    .map((w) => ({
      id: String(w.id),
      name: String(w.name).slice(0, 40),
      color: WORKSPACE_COLORS.some((c) => c.id === w.color) ? w.color : 'pine',
      createdAt: Number(w.createdAt) || Date.now()
    }))
    .filter((w) => {
      if (seenWs.has(w.id)) return false;
      seenWs.add(w.id);
      return true;
    });

  if (!workspaces.some((w) => w.id === INBOX_ID)) {
    workspaces.unshift({ id: INBOX_ID, name: '收集箱', color: 'slate', createdAt: Date.now() });
  }

  const wsIds = new Set(workspaces.map((w) => w.id));
  const seenNotes = new Set();
  const notes = raw.notes
    .filter((n) => n && n.id)
    .map((n) => ({
      id: String(n.id),
      workspaceId: wsIds.has(n.workspaceId) ? n.workspaceId : INBOX_ID,
      title: typeof n.title === 'string' ? n.title : '',
      body: typeof n.body === 'string' ? n.body : '',
      pinned: Boolean(n.pinned),
      createdAt: Number(n.createdAt) || Date.now(),
      updatedAt: Number(n.updatedAt) || Number(n.createdAt) || Date.now()
    }))
    .filter((n) => {
      if (seenNotes.has(n.id)) return false;
      seenNotes.add(n.id);
      return true;
    });

  const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const active = settings.activeWorkspaceId;
  const validActive = active === ALL_WORKSPACES || wsIds.has(active) ? active : INBOX_ID;

  return {
    version: 1,
    workspaces,
    notes,
    settings: {
      activeWorkspaceId: validActive,
      theme: THEMES.includes(settings.theme) ? settings.theme : 'auto',
      pendingOpenId: typeof settings.pendingOpenId === 'string' ? settings.pendingOpenId : null
    },
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
}

/* ---------- 存储适配 ---------- */

const hasChromeStorage =
  typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

async function readRaw() {
  if (hasChromeStorage) {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return result ? result[STORAGE_KEY] : null;
  }
  try {
    const text = window.localStorage.getItem(STORAGE_KEY);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

async function writeRaw(state) {
  if (hasChromeStorage) {
    await chrome.storage.local.set({ [STORAGE_KEY]: state });
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/* ---------- 缓存与订阅 ---------- */

let cache = null;
let queue = Promise.resolve();
const listeners = new Set();

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  for (const listener of [...listeners]) {
    try {
      listener(cache);
    } catch (error) {
      console.error('[页边] 订阅回调出错', error);
    }
  }
}

export async function load(force = false) {
  if (cache && !force) return cache;
  const raw = await readRaw();
  cache = normalizeState(raw);
  if (!raw) {
    try {
      await writeRaw(cache);
    } catch {
      /* 首次种子数据写失败不阻断使用 */
    }
  }
  return cache;
}

/** 读 → 改 → 写，串行执行，避免并发覆盖。返回 fn 的返回值。 */
export function mutate(fn) {
  const run = queue.then(async () => {
    const current = await load(true);
    const draft = JSON.parse(JSON.stringify(current));
    const result = fn(draft);
    draft.updatedAt = Date.now();
    await writeRaw(draft);
    cache = draft;
    emit();
    return result;
  });
  queue = run.catch(() => {});
  return run;
}

if (hasChromeStorage) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[STORAGE_KEY]) return;
    const next = normalizeState(changes[STORAGE_KEY].newValue);
    if (cache && next.updatedAt === cache.updatedAt) return;
    cache = next;
    emit();
  });
} else if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    let parsed = null;
    try {
      parsed = event.newValue ? JSON.parse(event.newValue) : null;
    } catch {
      parsed = null;
    }
    cache = normalizeState(parsed);
    emit();
  });
}

/* ---------- 展示辅助 ---------- */

export function noteTitle(note) {
  const title = (note.title || '').trim();
  if (title) return title;
  return plainText(note.body).slice(0, 60) || '无标题笔记';
}

export function plainText(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`\n]*)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s*([-*+]|\d+[.)])\s+/gm, '')
    .replace(/^\s*\[[ xX]\]\s+/gm, '')
    .replace(/^\s*([-*_])(\s*\1){2,}\s*$/gm, ' ')
    .replace(/(\*\*|__|~~)([^*_~\n]+)\1/g, '$2')
    .replace(/\s+/g, ' ')
    .trim();
}

export function noteSnippet(note) {
  return plainText(note.body).slice(0, 140);
}

export function countWords(text) {
  const value = String(text || '');
  const cjk = (value.match(/[㐀-鿿豈-﫿]/g) || []).length;
  const words = (value.replace(/[㐀-鿿豈-﫿]/g, ' ').match(/[A-Za-z0-9_'’-]+/g) || []).length;
  return cjk + words;
}
