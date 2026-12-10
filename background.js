import { load, mutate, uid, INBOX_ID, ALL_WORKSPACES } from './lib/store.js';

/* 点扩展图标直接打开侧边栏（Chrome 116+） */
try {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
} catch {
  /* 旧版本忽略 */
}

function createMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'margin-save-selection',
      title: '保存选中文字到页边笔记',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: 'margin-save-page',
      title: '保存本页到页边笔记',
      contexts: ['page']
    });
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  await load();
  createMenus();
});

chrome.runtime.onStartup.addListener(() => {
  createMenus();
});

async function openPanel(tab) {
  try {
    await chrome.sidePanel.open({ tabId: tab.id });
    return;
  } catch {
    /* 某些版本要求 windowId */
  }
  try {
    if (tab.windowId != null) await chrome.sidePanel.open({ windowId: tab.windowId });
  } catch {
    /* 打开失败时笔记仍已保存，用户可点图标手动打开 */
  }
}

function quote(text) {
  return String(text)
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab) return;

  /* 必须在用户手势内同步发起，先打开面板，笔记随后写入 */
  void openPanel(tab);

  const current = await load(true);
  const active = current.settings.activeWorkspaceId;
  const workspaceId = active === ALL_WORKSPACES ? INBOX_ID : active;
  const pageUrl = String(info.pageUrl || tab.url || '').replace(/[()]/g, (ch) => (ch === '(' ? '%28' : '%29'));
  const pageTitle = String(tab.title || '').replace(/[[\]]/g, '').trim();
  const selection = String(info.selectionText || '').trim().slice(0, 20000);

  let title = '';
  let body = '';
  if (selection) {
    title = selection.split('\n')[0].slice(0, 60);
    body = `${quote(selection)}\n\n—— [${pageTitle || pageUrl}](${pageUrl})`;
  } else {
    title = pageTitle.slice(0, 80) || pageUrl;
    body = pageTitle ? `[${pageTitle}](${pageUrl})` : pageUrl;
  }

  const now = Date.now();
  const note = {
    id: uid('n'),
    workspaceId,
    title,
    body,
    pinned: false,
    createdAt: now,
    updatedAt: now
  };

  await mutate((state) => {
    state.notes.unshift(note);
    state.settings.pendingOpenId = note.id;
  });
});
