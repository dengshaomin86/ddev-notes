/**
 * 本地目录（只读）
 *
 * 用 File System Access API 读取用户主动选择的文件夹，只把目录「句柄」记在
 * IndexedDB 里；文件内容只留在内存中，不写入 chrome.storage 或任何本地存储。
 */

const DB_NAME = 'margin.directories.v1';
const DB_VERSION = 1;
const STORE = 'directories';

const MD_PATTERN = /\.(md|markdown|mdown|mkd|mdwn)$/i;
const TEXT_PATTERN = /\.txt$/i;
const SKIP_DIRS = new Set(['node_modules', '.git', '.obsidian', '.trash', '.idea', '.vscode']);

const MAX_FILES = 1500;
const MAX_DEPTH = 10;

export function directoriesSupported() {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

export function watchersSupported() {
  return typeof window !== 'undefined' && typeof window.FileSystemObserver === 'function';
}

/* ---------- IndexedDB：只存句柄与元信息 ---------- */

let dbPromise = null;

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB 不可用'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('无法打开 IndexedDB'));
  });
}

function withStore(mode, run) {
  return new Promise((resolve, reject) => {
    if (!dbPromise) dbPromise = openDb();
    dbPromise
      .then((db) => {
        const tx = db.transaction(STORE, mode);
        const store = tx.objectStore(STORE);
        let result;
        try {
          result = run(store);
        } catch (error) {
          reject(error);
          return;
        }
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error || new Error('IndexedDB 操作失败'));
        tx.onabort = () => reject(tx.error || new Error('IndexedDB 操作中断'));
      })
      .catch((error) => {
        dbPromise = null;
        reject(error);
      });
  });
}

export async function loadDirectories() {
  const records = await new Promise((resolve, reject) => {
    if (!dbPromise) dbPromise = openDb();
    dbPromise
      .then((db) => {
        const request = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error || new Error('读取目录记录失败'));
      })
      .catch((error) => {
        dbPromise = null;
        reject(error);
      });
  });

  return records
    .filter((record) => record && record.id && record.handle && record.handle.kind === 'directory')
    .map((record) => ({
      id: String(record.id),
      name: String(record.name || record.handle.name || '未命名目录'),
      addedAt: Number(record.addedAt) || Date.now(),
      handle: record.handle
    }))
    .sort((a, b) => a.addedAt - b.addedAt);
}

export function saveDirectory(record) {
  return withStore('readwrite', (store) =>
    store.put({
      id: record.id,
      name: record.name,
      addedAt: record.addedAt,
      handle: record.handle
    })
  );
}

export function removeDirectory(id) {
  return withStore('readwrite', (store) => store.delete(id));
}

/* ---------- 选择与授权 ---------- */

export async function pickDirectory() {
  if (!directoriesSupported()) {
    throw new Error('unsupported');
  }
  const options = { mode: 'read', id: 'margin-notes-directory' };
  try {
    return await window.showDirectoryPicker({ ...options, startIn: 'documents' });
  } catch (error) {
    if (error && error.name === 'AbortError') return null;
    /* startIn / id 在旧版本可能不被接受，退回最简参数 */
    if (error && (error.name === 'TypeError' || error.name === 'NotSupportedError')) {
      return window.showDirectoryPicker({ mode: 'read' });
    }
    throw error;
  }
}

export async function readPermission(handle) {
  if (!handle || typeof handle.queryPermission !== 'function') return 'unknown';
  try {
    return await handle.queryPermission({ mode: 'read' });
  } catch {
    return 'unknown';
  }
}

export async function askPermission(handle) {
  if (!handle) return 'unknown';
  if (typeof handle.requestPermission !== 'function') return 'unknown';
  try {
    return await handle.requestPermission({ mode: 'read' });
  } catch {
    return 'denied';
  }
}

/**
 * 能读就返回 'granted'；需要用户点一下时返回 'prompt'，不在这里发起请求。
 */
export async function accessState(handle) {
  const state = await readPermission(handle);
  if (state === 'granted' || state === 'prompt' || state === 'denied') return state;
  /* 拿不到权限 API 时直接用一次探测 */
  try {
    await handle.values().next();
    return 'granted';
  } catch (error) {
    if (error && error.name === 'NotAllowedError') return 'prompt';
    if (error && (error.name === 'NotFoundError' || error.name === 'TypeMismatchError')) return 'missing';
    return 'unknown';
  }
}

/* ---------- 读取目录 ---------- */

export function isMarkdown(name) {
  return MD_PATTERN.test(name);
}

async function walk(dir, prefix, depth, files, directories) {
  if (depth > MAX_DEPTH || files.length >= MAX_FILES) return;
  for await (const entry of dir.values()) {
    if (files.length >= MAX_FILES) return;
    if (entry.name.startsWith('.')) continue;
    if (entry.kind === 'directory') {
      if (depth >= MAX_DEPTH || SKIP_DIRS.has(entry.name)) continue;
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      directories.push(path);
      await walk(entry, path, depth + 1, files, directories);
    } else if (entry.kind === 'file' && (isMarkdown(entry.name) || TEXT_PATTERN.test(entry.name))) {
      files.push({
        path: prefix ? `${prefix}/${entry.name}` : entry.name,
        name: entry.name,
        dir: prefix,
        handle: entry
      });
    }
  }
}

export async function scanDirectory(root) {
  if (!root || typeof root.values !== 'function') {
    throw new Error('invalid-handle');
  }
  const files = [];
  const directories = [];
  await walk(root, '', 0, files, directories);

  /* 补上大小与修改时间，用于排序和显示；失败的单独跳过 */
  const stats = [];
  const queue = files.slice();
  async function worker() {
    while (queue.length) {
      const entry = queue.shift();
      try {
        const file = await entry.handle.getFile();
        stats.push({ ...entry, size: file.size, mtime: file.lastModified });
      } catch {
        stats.push({ ...entry, size: 0, mtime: 0 });
      }
    }
  }
  await Promise.all(new Array(4).fill(null).map(worker));

  stats.sort((a, b) => b.mtime - a.mtime || a.path.localeCompare(b.path, 'zh'));
  return { files: stats, directories, truncated: files.length >= MAX_FILES };
}

export function fileTitle(entry) {
  const extension = isMarkdown(entry.name) ? MD_PATTERN : TEXT_PATTERN;
  return entry.name.replace(extension, '').trim() || entry.name;
}

/**
 * 正文第一行是 # 标题时，用它当标题并从正文里去掉，避免和页头重复。
 */
export function splitHeading(text) {
  const source = String(text || '');
  const match = source.match(/^\s*#\s+(.+?)\s*(?:\n|$)/);
  if (!match) return { title: '', body: source };
  const rest = source.slice(match[0].length).replace(/^\n+/, '');
  return { title: match[1].replace(/\s+#+\s*$/, '').trim(), body: rest };
}

export async function readEntry(entry) {
  const file = await entry.handle.getFile();
  const text = await file.text();
  return { text: text.replace(/^﻿/, ''), size: file.size, mtime: file.lastModified };
}

/* ---------- 变动监听（Chrome 133+） ---------- */

export function watchDirectory(handle, onChange, onUnavailable) {
  if (!watchersSupported()) return null;
  let observer = null;
  let timer = null;
  let stopped = false;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(onChange, 350);
  };
  const unavailable = () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    try {
      observer.disconnect();
    } catch {
      /* 已断开 */
    }
    if (onUnavailable) onUnavailable();
  };
  try {
    observer = new window.FileSystemObserver(() => schedule());
    const pending = observer.observe(handle, { recursive: true });
    if (pending && typeof pending.catch === 'function') pending.catch(unavailable);
  } catch {
    return null;
  }
  return () => {
    stopped = true;
    clearTimeout(timer);
    try {
      observer.disconnect();
    } catch {
      /* 已断开 */
    }
  };
}
