# agy-vaporwave

极轻量、0 Token、纯 CSS 硬件加速的 **Antigravity 2.0 霓虹复古 · 蒸汽波主题包**，专用于配合 `agy-meme`、`agy-reveal`、`antigravity-observer`、`agy-context-dashboard` 稳定共存。

## 视觉设计定位

- **克制统一的外框与分栏**：窗口最外层 `#agy-vw-frame`、侧边栏分割线、代码块与设置面板统一使用 `1px solid var(--vw-border)` 暗粉紫细线，不抢阅读视线。
- **高光交互的“bling-bling”核心区**：
  - 底部输入框（`.surface-composer`）与用户消息气泡（`[data-testid="user-message-bubble"]`）保留 `1.5px` 粉 → 青 → 金三色流光轮转描边与霓虹辉光；输入框使用不透明 `padding-box` + 默认可见 `overflow`，确保不裁切 `agy-meme` 表情盘和模型下拉菜单；
  - 侧边栏当前选中会话行保留 `1.5px` 流光选中框（不对侧边栏容器施加 `transform` / `backdrop-filter` / `will-change`）。
- **原生对话顶栏融合 + 单条全宽灯牌**：
  - 直接原位美化对话顶部原生标题栏（显示实时会话标题，左侧点缀三色复古圆点）；
  - 独立 `VAPORWAVE` 霓虹按钮自动贴齐右侧原生图标（`⋮` / `☰` / `◫`）左侧，不修改 React 内部子节点；
  - 顶栏正下方为单条 `22px` 全宽三色滚动灯牌 + `1.5px` 流动霓虹底线，并为聊天滚动区留出 `24px` 顶部内边距。
- **0 额外 Token / 0 常驻子进程**：所有效果仅注入 Electron `dist/preload.js`，全部动效使用 GPU 合成属性。

## 配色与控制

按 **`Alt + Shift + V`** 或点击右上角 **`VAPORWAVE`** 按钮（非对话页为兜底按钮 **`✦ VW`**）打开控制面板，设置持久保存在 `localStorage['agy-vaporwave-prefs:v1']`：

- `Sunset '84`：午夜紫 + 霓虹粉青金（经典蒸汽波）
- `Miami Vice`：深靛海 + 冰青珊瑚粉（清爽夜色）
- `Outrun 护眼`：低饱和暗紫粉（长时间编码友好）
- `关闭原版`：一键切回 Antigravity 原生界面，无需卸载
- **独立开关**：`流光轮转`、`顶栏灯牌`（支持自定义 `✦` 分段文字）、`透视网格`、`CRT 扫描线`、`霓虹辉光`、`原版兜底按钮`

## 目录结构

```text
agy-vaporwave/
├── install.bat              # 一键写入 app.asar（需先完全退出 Antigravity）
├── uninstall.bat            # 一键干净卸载并字节级还原（需先完全退出）
├── status.bat               # 只读检查：同步状态、共存标记与 ASAR SHA256 干跑校验
├── README.md
└── scripts/
    ├── patch.py             # ASAR 补丁器（原子替换 + 全量 SHA256 校验 + 多补丁共存）
    └── preload_theme.js     # 主题样式、顶栏融合布局与本地设置面板
```

## 日常安装与维护

### 1. 检查当前状态（无需退出客户端）

双击 [status.bat](status.bat)，或在终端执行：

```powershell
python -B -X utf8 "e:\BaiduSyncdisk\来自：本地电脑\workspaces\AGT-pluginS\agy-vaporwave\scripts\patch.py" status
python -B -X utf8 "e:\BaiduSyncdisk\来自：本地电脑\workspaces\AGT-pluginS\agy-vaporwave\scripts\patch.py" dry-run
```

`status` 会比对本地 [preload_theme.js](scripts/preload_theme.js) 与 `app.asar` 内已注入片段的 SHA256 哈希，一眼判断是 `最新一致` 还是 `已过期`。

### 2. 安装 / 同步更新（需先彻底退出 Antigravity）

1. **完全退出 Antigravity**（确认系统托盘无后台进程）。
2. 双击 [install.bat](install.bat)，或运行：
   ```powershell
   python -B -X utf8 "e:\BaiduSyncdisk\来自：本地电脑\workspaces\AGT-pluginS\agy-vaporwave\scripts\patch.py" install
   ```
3. 重新启动 Antigravity 即可生效。

### 3. Antigravity 官方升级后的恢复

官方版本覆盖 `app.asar` 后，重新按顺序执行各补丁的 `install` 即可（本工具会保留同时存在於 `dist/preload.js` 中的 `agy-meme`、`agy-reveal`、`antigravity-observer` 标记，不会互相覆盖）。

### 4. 修改主题与安全约定

- 修改配色或样式时编辑 [preload_theme.js](scripts/preload_theme.js)，改完务必依次跑：
  1. `node --check scripts\preload_theme.js`
  2. `python -B -X utf8 scripts\patch.py dry-run`
- **关键防坑点**（修改时勿破坏）：
  - 保留 `// AGY_VAPORWAVE_THEME_V1_START` 与 `// AGY_VAPORWAVE_THEME_V1_END` 首尾标记；
  - 不要给 `.surface-composer` 加 `overflow: hidden`；
  - 不要在 React 原生对话标题栏内 `appendChild` / `insertBefore`；
  - 当 `[data-browser-hole]:not([data-browser-hole="false"])` 激活时保持 `html`/`body` 透明并隐藏固定浮层；
  - 仓库已启用本地 Git 版本记录，可在目录内用 `git diff` / `git checkout` 随时对比或回退改动。
