# 页边笔记

一个常驻 Chrome 侧边栏的轻量笔记扩展。随手记，再按工作空间归位。

## 安装

1. 打开 `chrome://extensions`
2. 打开右上角的「开发者模式」
3. 点「加载已解压的扩展程序」，选择本项目文件夹（或解压后的 `dist/margin-notes-v1.0.0.zip`）
4. 点工具栏里的扩展图标，或按 `Ctrl / ⌘ + Shift + Y` 打开侧边栏

需要 Chrome 116 或更高版本（侧边栏 API）。

## 功能

**工作空间**
- 自带「收集箱」，可新建任意多个工作空间，每个有独立颜色和笔记计数
- 「全部空间」视图汇总所有笔记，并标出每条笔记所属的工作空间
- 笔记可以移动到其他工作空间；工作空间可重命名、删除（删除时里面的笔记会移回收集箱，不会丢）

**笔记**
- 标题 + 正文，输入后自动保存，底部显示保存状态与字数
- Markdown：标题、粗体/斜体/删除线、列表、任务清单、引用、代码块、链接、分隔线
- 编辑 / 预览一键切换，列表摘要会自动去掉 Markdown 符号
- 置顶、复制、删除；列表按「置顶 → 最近更新」排序
- 搜索当前工作空间或全部空间，命中处高亮

**顺手收集**
- 网页选中文字 → 右键「保存选中文字到页边笔记」，摘录会带上来源链接
- 右键页面空白处 →「保存本页到页边笔记」

**数据**
- 全部保存在本机 `chrome.storage.local`，不联网、不上传
- 支持导出全部为 JSON 备份、导出为 Markdown；JSON 可以重新导入（按工作空间名称合并，不会覆盖已有笔记）
- 深色 / 浅色 / 跟随系统
- 数据处理方式见 [隐私政策](PRIVACY.md)

## 快捷键

| 按键 | 作用 |
| --- | --- |
| `Ctrl / ⌘ + Shift + Y` | 打开 / 聚焦侧边栏（可在 `chrome://extensions/shortcuts` 修改） |
| `/` 或 `Ctrl / ⌘ + Shift + K` | 搜索笔记 |
| `N` | 新建笔记 |
| `Ctrl / ⌘ + S` | 立即保存 |
| `Ctrl / ⌘ + E` | 预览 / 编辑 |
| `Esc` | 关闭弹层，或返回列表 |

单键快捷键（`/`、`N`）在输入框里不生效，避免和打字冲突。Chrome 会截留一部分浏览器级快捷键（如 `Ctrl + K`），所以这里改用不容易被占用的组合。

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `storage` | 保存笔记与工作空间 |
| `sidePanel` | 在 Chrome 侧边栏中显示界面 |
| `contextMenus` | 右键保存选中文字或当前页面 |

没有申请任何网站访问权限、没有 content script，扩展不会读取页面内容，只有你主动使用右键菜单时，才会拿到选中的文字和当前页面标题 / 链接。

## 文件结构

```
.
├── manifest.json         # MV3 清单
├── background.js         # Service Worker：侧边栏行为、右键菜单
├── sidepanel.html        # 侧边栏页面
├── sidepanel.css         # 样式（浅色 / 深色）
├── sidepanel.js          # 侧边栏交互
├── lib/
│   ├── store.js          # 数据模型、存储、归一化、搜索辅助
│   └── markdown.js       # 轻量 Markdown 渲染（自带转义）
├── icons/                # 16 / 32 / 48 / 128 图标
└── tools/                # 开发辅助，不参与扩展运行
    ├── make-icons.js     # 重新生成图标
    └── serve.js          # 本地预览服务器
```

## 开发

无需构建、无需安装依赖，改完文件后在 `chrome://extensions` 点扩展的刷新按钮即可。

```powershell
# 本地预览（用浏览器打开 http://localhost:4173/sidepanel.html）
node tools/serve.js

# 重新生成图标
node tools/make-icons.js
```

## 打包

```powershell
$stage = "dist/margin-notes"
Remove-Item dist -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force $stage | Out-Null
Copy-Item manifest.json, background.js, sidepanel.html, sidepanel.js, sidepanel.css, README.md, PRIVACY.md -Destination $stage
Copy-Item lib, icons -Destination $stage -Recurse
Compress-Archive -Path "$stage\*" -DestinationPath "dist/margin-notes-v1.0.0.zip" -Force
```

## 发布

推一个 `v*` 标签即可，GitHub Actions 会自动打包并把 zip 附到 Release 上（标签名需与 `manifest.json` 的 `version` 一致）：

```powershell
git tag v1.0.1
git push origin v1.0.1
```

版本说明放在 `store/release/<标签名>.md`，没有的话会用自动生成的变更记录。

## 已知限制

- 数据只存在当前 Chrome 配置里，不跨设备同步；换设备请用 JSON 导出 / 导入
- 侧边栏的「全部空间」状态下新建笔记会落到收集箱
- 部分浏览器级快捷键（如 `Ctrl + N`、`Ctrl + K`）不会传给侧边栏页面，请使用上表中的组合
