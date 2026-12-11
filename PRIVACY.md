# 页边笔记 隐私政策

**生效日期：2026 年 12 月 10 日**

页边笔记（以下简称「本扩展」）是一款在 Chrome 侧边栏中记录和整理个人笔记的浏览器扩展。本政策说明本扩展会接触哪些数据、这些数据存放在哪里，以及你可以如何删除它们。

一句话总结：**你的笔记只保存在本机浏览器里，本扩展没有服务器，不上传、不同步、不向任何第三方提供数据。**

## 1. 我们不收集的数据

本扩展没有账号系统，不含统计、埋点、广告或崩溃上报。我们无法读取你的笔记，也不会主动向任何服务器发起网络请求。

## 2. 本扩展会接触的数据

| 数据 | 何时产生 | 存放位置 |
| --- | --- | --- |
| 笔记标题与正文 | 你在编辑器中输入 | 本机 `chrome.storage.local` |
| 工作空间名称、颜色、置顶等设置 | 你新建 / 修改工作空间或笔记 | 本机 `chrome.storage.local` |
| 界面偏好（主题、上次选中的工作空间） | 你切换主题或工作空间 | 本机 `chrome.storage.local` |
| 选中文字、页面标题、页面链接 | 仅在你使用右键菜单「保存选中文字 / 保存本页」时读取一次 | 生成的笔记同样只存在本机 |
| 本地文件夹中的 Markdown 和 TXT 文件 | 仅在你主动添加目录并打开侧边栏时读取 | 只在内存中显示，不写入任何存储 |

页面标题、链接和选中文字只在你主动点击右键菜单时读取。本扩展没有申请任何网站访问权限，也没有常驻的内容脚本，平时不会读取、记录或传输你浏览的网页内容。

### 本地文件夹

「导入目录（只读）」通过浏览器提供的 File System Access API 读取你主动选择的文件夹：

- 扩展不会扫描、读取或列出你未选择的目录，也没有任何后台文件访问。
- 文件内容只保留在当前侧边栏页面的内存中，用于显示；关闭面板即消失。扩展不会把这些内容写入 `chrome.storage`、IndexedDB、localStorage，也不会发送到网络。
- IndexedDB 中只保存该文件夹的**句柄**和文件夹名称，用来在下次打开侧边栏时重新请求访问，不包含文件内容或绝对路径。
- 文件夹的读取权限由浏览器管理，浏览器重启后通常会收回；你可以在 Chrome 设置的文件系统权限页面随时撤销。
- 该功能只读，不会修改、删除或写入你磁盘上的任何文件。

## 3. 数据存放与处理方式

- 所有数据保存在 Chrome 扩展的本地存储 `chrome.storage.local` 中，位于你本机的 Chrome 用户配置目录。
- `chrome.storage.local` **不参与 Chrome 账号同步**，数据不会因为登录同一账号而出现在其他设备上。
- 本扩展不运营任何服务器，数据不会离开你的设备。唯一例外是你自己主动使用「导出」功能：生成的文件写入你本机下载目录，由你决定如何保管和分享。

## 4. 权限说明

| 权限 | 用途 |
| --- | --- |
| `storage` | 在本机保存笔记、工作空间与设置 |
| `sidePanel` | 在 Chrome 侧边栏中显示本扩展的界面 |
| `contextMenus` | 提供保存选中文字和当前页面的右键菜单 |

本扩展仅申请以上三项权限，不申请 `tabs`、`history`、`bookmarks` 或任何 host 权限。

## 5. 数据共享

- 我们不出售、不出租、不转让你的任何数据。
- 我们不会把数据用于广告、画像或信用评估。
- 只有在以下情况，数据才可能被第三方接触：你在浏览器中打开笔记里的链接时，浏览器会正常访问该网站——这是你的主动操作，与本扩展无关。

## 6. 数据保留与删除

- 笔记会一直保存在本机，直到你主动删除。
- 在扩展内删除单条笔记或整个工作空间即可移除对应数据（删除工作空间时，其中的笔记会移回收集箱，不会被删除）。
- 在 `chrome://extensions` 中卸载本扩展，Chrome 会自动清除它的全部本地数据。
- 如需保留一份副本，卸载前请先使用「导出全部为 JSON」备份。

## 7. 儿童隐私

本扩展不面向 13 岁以下儿童，也不会有意收集儿童的个人信息。

## 8. 政策变更

如果本扩展的功能发生变化并影响数据处理方式，我们会更新本页面并修改顶部的生效日期。重大变更会在扩展的更新说明中注明。

## 9. 联系我们

对本政策或数据处理有任何疑问，可以在项目仓库提交 Issue：

https://github.com/dengshaomin86/ddev-notes/issues

<!-- 如需在商店展示联系邮箱，可在此处补充：联系邮箱：xxx@example.com -->

---

# Margin Notes — Privacy Policy

**Effective date: December 10, 2026**

Margin Notes is a Chrome extension for taking and organizing notes in the browser side panel.

- **No data leaves your device.** Notes, workspaces and settings are stored only in `chrome.storage.local` on your computer. The extension has no servers, no analytics, no ads, and makes no network requests.
- **Website content is read only on request.** When you use the right-click menu to save a selection or a page, the extension reads the selected text, page title and URL once, to create a note. It has no host permissions and no always-on content scripts.
- **Local folders are read only on request.** If you add a folder in the workspace drawer, the extension reads Markdown and TXT files from that folder with the File System Access API. File contents stay in the side panel's memory and are never written to storage or sent anywhere; only the folder handle and name are kept in IndexedDB so the folder can be re-authorized later. The extension never writes to your files.
- **Permissions:** `storage` (save notes locally), `sidePanel` (show the interface in Chrome's side panel), `contextMenus` (the two save actions in the right-click menu).
- **Sharing:** we never sell, rent or transfer your data to third parties.
- **Deletion:** delete notes in the app, or uninstall the extension to remove all local data. Export a JSON backup first if you want a copy.
- **Children:** not directed to children under 13.
- **Contact:** https://github.com/dengshaomin86/ddev-notes/issues
