# GitHub 下载加速（gh-proxy）

一个单文件油猴脚本：在 GitHub 的各种资源下载入口旁增加一个「代理」按钮，点击后通过 [gh-proxy.com](https://gh-proxy.com/) 加速下载；按住 **Shift** 点击则复制对应的代理链接。

> 本项目不是 GitHub 或 gh-proxy 的官方项目。脚本只是把公开的 GitHub 下载地址拼接成 `https://gh-proxy.com/<原始地址>`，下载速度、可用性和隐私策略由代理服务决定。

![Release 资产旁的代理按钮](docs/preview-assets.png)

![gh-proxy 批量下载面板](docs/preview-panel.png)

## 功能

### 覆盖的下载入口

| 入口             | 识别示例                                                      | 说明                                                                    |
| ---------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Release 资产     | `github.com/{owner}/{repo}/releases/download/{tag}/{file}`    | 包括 `releases/latest/download/...` 直链                                |
| Release 源码包   | `github.com/{owner}/{repo}/archive/refs/tags/{tag}.zip`       | `.zip`、`.tar.gz`、`.tgz`                                               |
| Actions 构建产物 | `github.com/{owner}/{repo}/actions/runs/{run}/artifacts/{id}` | 公开仓库产物可由 gh-proxy 免登录提取；`suites/.../artifacts/...` 也支持 |
| Code 菜单        | `github.com/{owner}/{repo}/archive/refs/heads/{branch}.zip`   | 在 Code → Download ZIP 旁动态加入“通过 gh-proxy 下载 ZIP”               |
| 文件 Raw         | `github.com/{owner}/{repo}/raw/...`                           | 文件页 Raw / Download raw file 旁的入口                                 |
| Raw 直链         | `raw.githubusercontent.com/...`                               | 包括历史域名 `raw.github.com`                                           |
| 提交 / PR 补丁   | `.../commit/{sha}.patch`、`.../pull/{n}.diff`                 | `.patch`、`.diff`；`compare` 链接也支持                                 |
| Gist             | `gist.github.com/{user}/{id}/raw/...`                         | Gist Raw 与 Gist 源码 ZIP                                               |
| codeload 归档    | `codeload.github.com/...`                                     | 直接指向 codeload 的归档链接                                            |

脚本会**主动跳过** README、Release Notes、Issue/PR 评论等用户内容区，避免在正文里插入按钮；这些区域如果是下载链接，仍可手动在链接前加代理前缀。

### 交互

- **点击「代理」**：在新标签页打开 `https://gh-proxy.com/<原始链接>`。
- **Shift + 点击**：不打开新标签页，直接复制代理链接到剪贴板。
- **批量面板**：当页面检测到 2 个以上可加速链接时，右下角出现「代理下载」浮动按钮。面板支持勾选、全选/清空、复制选中、复制全部，以及逐条打开。
- **设置弹窗**：开关按钮、开关批量面板、切换点击行为（打开 / 复制）、修改代理前缀。
- **油猴菜单**：设置、启用/禁用、重新扫描、复制本页全部代理链接。
- **跟随 GitHub 动态加载**：Release 页面折叠的 Assets 是懒加载的；展开后脚本会自动扫描并补上按钮，无需刷新。
- **深色模式与移动端**：按钮、面板使用 GitHub 主题变量，自动适配深浅色；窄屏下批量面板变为底部抽屉。
- **无后台请求**：脚本不会主动请求代理或 GitHub API，只做 URL 拼接和剪贴板操作。

## 安装

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 或 Violentmonkey。
2. 打开管理器仪表盘 → 新建脚本。
3. 把 [`github-gh-proxy-download.user.js`](github-gh-proxy-download.user.js) 的完整内容粘贴进去并保存。
   - 也可以把 `.user.js` 文件拖入 Tampermonkey 仪表盘安装。
4. 打开任意 GitHub Release 页面，展开 Assets 即可看到「代理」按钮。

脚本匹配：

```text
https://github.com/*
https://gist.github.com/*
```

## 使用

### 单个下载

在 Release 资产、Actions 产物、Raw 按钮等旁边点击「代理」：

```text
原始：https://github.com/owner/repo/releases/download/v1.0/app.zip
代理：https://gh-proxy.com/https://github.com/owner/repo/releases/download/v1.0/app.zip
```

如果当前点击行为被设置为「复制代理链接」，按钮文字会变成「复制」，点击后直接写入剪贴板。

### 批量复制

当页面有多个下载链接时，点击右下角的「代理下载」：

- 勾选需要的条目，点「复制选中」；
- 或直接点「复制全部」；
- 每行右侧的 ↗ 图标可在新标签页打开单条代理链接。

![Raw 文件旁的代理按钮](docs/preview-blob.png)

### 设置

通过油猴菜单「gh-proxy：设置…」或批量面板右上角的齿轮打开：

- **启用下载按钮**：关闭后移除所有注入按钮与浮动面板。
- **显示批量下载面板**：关闭后只保留行内按钮。
- **点击行为**：在新标签页打开代理链接 / 复制代理链接。
- **代理前缀**：默认 `https://gh-proxy.com/`，也可以改成 `https://gh-proxy.org/` 或自建代理前缀。

设置保存在用户脚本管理器的存储中（键名 `ghp.settings.v1`）。

### 私有仓库（可选，风险自负）

gh-proxy 支持通过路径携带个人访问令牌（PAT）：

```text
https://gh-proxy.com/token/<你的PAT>/https://github.com/owner/private-repo/releases/download/v1/app.zip
```

如果确实需要，可以把设置里的「代理前缀」改成：

```text
https://gh-proxy.com/token/<你的PAT>/
```

注意事项：

- PAT 会保存在油猴脚本设置中，并出现在按钮链接、提示和页面 DOM 里；**不要在共享设备或公共电脑上使用**。
- 建议使用仅勾选目标仓库、只读权限、短有效期的 fine-grained token，用完即撤销。
- 私有 Actions 产物需要 token 具备 `Actions: Read-only` 权限。

## 工作原理

脚本只做三件事：

1. 用 `MutationObserver` 和 GitHub 的 Turbo 导航事件扫描页面中的下载链接；
2. 根据 URL 路径识别类型，把原始地址前拼接代理前缀；
3. 在原始下载控件旁插入一个独立的 `<a>` 按钮，不修改 GitHub 原始链接。

因此：

- 官方下载入口仍然可用；
- 代理不可用时可以直接忽略按钮；
- 脚本不会替换或重定向页面里已有的链接。

## 注意事项与限制

- **第三方代理**：`gh-proxy.com` 不是 GitHub 官方服务。可用性、速度、是否限流、日志策略都由代理方决定；下载 URL 会暴露给代理。
- **Actions 产物**：公开仓库产物通常可由 gh-proxy 免登录提取；私有仓库产物、已过期（默认 90 天）产物会失败。
- **私有仓库**：脚本本身不内置 Token UI；只能通过上面的「代理前缀」方式手动配置，且存在令牌泄露风险。
- **GitHub Enterprise**：脚本只匹配 `github.com` / `gist.github.com`，不支持自建 GitHub Enterprise 域名。
- **Raw 文本**：代理返回 `text/plain` 等内联类型时，浏览器可能直接显示内容而不是下载；可用右键「链接另存为」。
- **大型仓库/多个 Release**：批量面板会把当前页面已加载的链接都列出来；同一文件名可能来自不同版本，鼠标悬停行名可看到完整原始 URL。
- **GitHub 改版**：如果某类入口不再出现按钮，先通过菜单「重新扫描下载链接」；若仍无效，可能是 GitHub 改了 DOM 或 URL 结构。

## 常见问题

**看不到「代理」按钮？**

1. 确认脚本已启用，且页面是 `github.com` 或 `gist.github.com`；
2. Release 资产需要先展开 Assets（折叠时片段不会加载）；
3. 试试菜单「gh-proxy：重新扫描下载链接」；
4. 打开控制台看是否有 `[gh-proxy]` 开头的错误。

**点击后 404 / 403？**

1. 先用原始链接确认资源是否仍然存在（Release 资产可能被删除，Actions 产物可能过期）；
2. 私有仓库需要配置 token 前缀；
3. 代理服务本身可能临时不可用，可换成 `https://gh-proxy.org/` 或自建代理测试。

**复制失败？**

浏览器可能拦截了剪贴板写入。可改用按钮默认的「打开」行为，或手动右键复制链接。

**设置没有保存？**

确认用户脚本管理器允许存储；部分浏览器隐私模式会限制 localStorage/脚本存储。

## 开发

单文件、无构建依赖。修改后可用 Node 做语法检查：

```bash
node --check github-gh-proxy-download.user.js
```

主要函数：

- `classify(url)`：URL 类型识别（Release / Archive / Artifact / Raw / Patch / Gist）。
- `scanPage()`：扫描并注入按钮，处理 SPA 与懒加载。
- `updateFab()` / `openPanel()`：批量入口与面板。
- `buildSettings()`：设置表单与校验。
- `normalizePrefix()`：代理前缀规范化与校验。

如果要继续扩展，比较自然的方向：

- 多代理自动测速与失败回退；
- 复制 `curl` / `wget` 下载命令；
- 批量下载勾选文件（受浏览器多文件下载限制）；
- 私有仓库 Token 的可视化配置与安全存储；
- GitHub Enterprise、Git LFS / `media.githubusercontent.com`、Issue 附件等更多入口。

## License

MIT
