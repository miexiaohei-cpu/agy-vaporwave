<div align="center">
  <img src="assets/logo.svg" alt="agy-vaporwave logo" width="88" height="88" />
  <h1>agy-vaporwave</h1>
  <p><strong>Antigravity Desktop 霓虹复古 · 蒸汽波主题包与可视化主题工坊（v2.0.0）</strong></p>
  <p>
    <code>0 Token 消耗</code> · <code>纯 CSS GPU 加速</code> · <code>侧栏独立调色与 CSS 热重载</code> · <code>Windows / macOS / Linux</code> · <code>MIT License</code>
  </p>
</div>

---

内置全套经典蒸汽波默认样式作为安全基线：**克制统一的 `1px` 外窗与侧栏细边框**、**保留 `1.5px` 三色流光的 Bling 对话框与消息气泡**、**原生对话顶栏融入手势与单条全宽跑马灯**；并配有 **0 Token 侧栏主题工坊**，可视化调色与手写自定义 CSS 保存即刻热生效，无需重启客户端或重刷 `app.asar`。

## 效果预览

### 1. 主界面整体效果（Sunset '84 默认方案）

![主界面整体预览](docs/images/preview-desktop-sunset.png)

- **外框与静物区克制统一**：全窗外框 `#agy-vw-frame`、侧边栏分割线、代码块与快捷浮层统一使用 `1px solid var(--vw-border)`，长时间看代码不刺眼。
- **对话框与选中行保持高光**：底部输入框 `.surface-composer`、用户消息气泡 `[data-testid="user-message-bubble"]` 与侧边栏当前选中会话保持 `1.5px` 粉 → 青 → 金三色流光轮转描边与霓虹辉光，且**不开启 `overflow: hidden`**，确保不裁切表情选图盘与模型下拉菜单。
- **顶栏原位融合**：直接美化原生对话标题栏（实时显示当前工作区与会话标题 + 左侧三色复古小圆点 + 右侧 `VAPORWAVE` 招牌按钮），正下方保留单条 `22px` 全宽滚动灯牌与 `24px` 正文顶部留白。

### 2. 三套内置配色方案（外加一键切回原生外观）

![三套配色对比预览](docs/images/preview-presets.png)

| 预设 ID | 界面名称 | 风格特点 | 核心主色（粉 / 青 / 金） |
| :--- | :--- | :--- | :--- |
| `sunset` | **Sunset '84**（默认） | 午夜深紫底配高对比复古霓虹，80 年代街机感最纯正 | `#ff2a85` / `#00f0ff` / `#ffb800` |
| `miami` | **Miami Vice** | 深靛夜海配冰薄荷青与珊瑚粉，清透通亮 | `#ff5ea8` / `#00f5d4` / `#ffd166` |
| `outrun` | **Outrun 护眼** | 低饱和暗紫粉与柔和紫罗兰光晕，深夜久看不累眼 | `#f472b6` / `#b967ff` / `#fbbf24` |
| `off` | **关闭原版** | 一键即时还原 Antigravity 原生界面，无需卸载插件 | — |

---

## 界面设置说明（图文指南）

`agy-vaporwave` 提供**两套互补入口**，设置均持久化保存在 `~/.gemini/config/agy-vaporwave/` 并双向实时同步：

### 方式 A：主窗口快捷浮层（随时秒切）

![快捷浮层与热重载原理图](docs/images/ui-settings-guide.png)

- **打开方式**：点击原生对话顶栏右侧的霓虹 **`VAPORWAVE`** 按钮，或随时按快捷键 **`Alt + Shift + V`**；当处于非对话页 / 无顶栏视图或开启内置浏览器时，右上角会自动显示兜底胶囊按钮 **`✦ VW`**。
- **浮层控制项一览**：

| 区块 | 选项 | 功能说明 |
| :--- | :--- | :--- |
| **① 预设** | `Sunset '84` / `Miami Vice` / `Outrun 护眼` / `关闭原版` | 即时切换整套主题皮肤或切回 Antigravity 原生界面 |
| **② 开关** | `流光轮转` | 一键开启/静止输入框、消息气泡、选中行及灯牌动画（切静态省电保留三色渐变） |
| **② 开关** | `顶栏灯牌` | 控制顶栏下方全宽三色跑马灯显示或隐藏 |
| **② 开关** | `透视网格` / `CRT 扫描线` / `霓虹辉光` | 分别开关底部 3D 霓虹网格、极轻 CRT 扫描线与盒阴影辉光（打开内置浏览器自动隐藏避让） |
| **② 开关** | `原版兜底按钮` | 控制无顶栏或切回原生外观时是否显示右上角 `✦ VW` 触发胶囊 |
| **② 开关** | `自定义 CSS` | 一键临时启停 `~/.gemini/config/agy-vaporwave/custom.css` 覆盖层 |
| **③ 灯牌** | 灯牌滚屏文字 + `重置默认` | 输入自定义文字，用 **`✦`** 分段会自动按 **金 → 青 → 粉** 三色循环渲染 |

---

### 方式 B：侧边栏独立插件页「Vaporwave Theme Studio」

安装完成后，左侧栏会出现带复古落日图标的 **Vaporwave Theme Studio**，包含 3 个标签页：

#### Tab 1 · 视觉调色台

![视觉调色台界面](docs/images/studio-visual.png)

- 除了囊括快捷浮层的全部预设与开关外，还支持：
  - **灯牌滚动周期滑块**：`8s ~ 60s` 自由调节跑马灯速度；
  - **5 项核心颜色变量可视化覆写**：随时为 `--vw-pink`、`--vw-cyan`、`--vw-gold`、`--vw-bg`、`--vw-side` 取色或填入 Hex/RGB，点输入框右侧 **`✕`** 即刻还原当前预设默认色；
  - **实时配色预览卡**：调整参数即时预览顶栏与输入框效果；
  - **整套导出 / 导入 JSON 与恢复默认外观**：右上角一键导出配置包 `agy-vaporwave-bundle.json`（含偏好与自定义 CSS）带走同步；点击 `恢复默认外观` 只重置开关与覆写色，**不会清空你的 `custom.css`**。

#### Tab 2 · 自定义 CSS 代码（原版兜底 + 热重载）

![自定义 CSS 代码编辑器](docs/images/studio-css-editor.png)

- **层叠优先级**：内置默认样式始终在 `#agy-vaporwave-style` 作为底层基线加载；你的样式注入在后的 `#agy-vaporwave-custom-style` 中，所以**只需写你想覆盖或追加的几行 CSS**，其余视觉元素都会自动维持默认蒸汽波效果。
- **高效编写**：支持 `Tab` 两空格缩进、`Ctrl + S` / `Cmd + S` 保存即热生效、常用 CSS 快捷片段一键插入、`.css` 文件导入导出，以及点击 **「定位本地文件」** 直接在系统文件管理器中选中 `~/.gemini/config/agy-vaporwave/custom.css`（可用任意外部编辑器修改，保存后 `120ms` 内自动热同步至全部 Antigravity 窗口）。

#### Tab 3 · 默认样式参考

- 内置完整默认 `--vw-*` CSS 变量表与所有插件挂载选择器（`#agy-vw-frame`、`[data-vw-conv-header="1"]`、`.surface-composer`、`[data-testid="user-message-bubble"]`、`#agy-vw-ribbon` 等）速查说明，支持一键复制作为自定义样板。

---

## 快速安装与第二台设备复用

### Windows

1. **完全退出 Antigravity**（确认系统托盘无后台残留进程）。
2. 双击 [install.bat](install.bat)，或在 PowerShell 执行：
   ```powershell
   git clone https://github.com/miexiaohei-cpu/agy-vaporwave.git
   cd agy-vaporwave
   python -B -X utf8 scripts\patch.py install
   ```
3. 启动 Antigravity：主窗口立刻应用默认蒸汽波主题，左侧栏出现 **Vaporwave Theme Studio**。

### macOS / Linux（第二台设备一键部署）

```bash
git clone https://github.com/miexiaohei-cpu/agy-vaporwave.git
cd agy-vaporwave
bash install.sh
```

> 只需在初次安装（或 Antigravity 客户端官方大版本升级覆盖 `app.asar` 后）执行一次 `install`。平时调整配色、开关与自定义 CSS 全部通过热重载持久化在 `~/.gemini/config/agy-vaporwave/`，无需重启也不必重刷 `app.asar`。

---

## 常用维护命令

```powershell
# 只读查看插件部署状态、ASAR 双端哈希同步状态与共存标记（无需退出客户端）
python -B -X utf8 scripts\patch.py status

# 只读全量干跑仿真测试（校验双端标记、共存、幂等与 ASAR 全量 SHA256）
python -B -X utf8 scripts\patch.py dry-run

# 仅更新侧栏工坊界面与 plugin.json（不改 app.asar，适合改动 UI 后快速更新）
python -B -X utf8 scripts\patch.py install --plugin-only

# 干净卸载（默认保留个人 prefs.json 与 custom.css；追加 --purge-data 可一并清理）
python -B -X utf8 scripts\patch.py uninstall
```

Windows 下也可随时双击 [status.bat](status.bat) 进行无侵入只读状态与干跑检查，双击 [uninstall.bat](uninstall.bat) 一键还原。

---

## 目录结构

```text
agy-vaporwave/
├── plugin.json                     # 标准插件清单（纯 UI Sidecar，0 Skill/Rule/MCP/Hook）
├── LICENSE                         # MIT License
├── README.md                       # 图文说明与维护手册
├── assets/
│   └── logo.svg                    # 插件落日网格图标
├── docs/
│   └── images/                     # README 预览截图与界面说明配图
├── sidecars/theme-studio/
│   ├── sidecar.json                # 侧边栏 Web UI 声明
│   ├── server.cjs                  # 零依赖 Node HTTP 服务（读写 prefs.json / custom.css）
│   └── ui.html                     # Vaporwave Theme Studio 三栏式调色与 CSS 工坊界面
├── scripts/
│   ├── main_bridge.js              # Electron 主进程 IPC + fs.watch 热推送薄桥
│   ├── preload_theme.js            # 主题引擎与默认蒸汽波 CSS 基线
│   └── patch.py                    # 跨平台安装/卸载/状态/dry-run 工具
├── install.bat / uninstall.bat / status.bat
└── install.sh  / uninstall.sh      # macOS / Linux 第二台设备脚本
```

## 共存兼容

已通过 Electron 双端（`dist/main.js` + `dist/preload.js`）标记级共存验证，与以下工具同时使用互不冲突：

- `agy-meme`
- `agy-reveal`
- `antigravity-observer`
- `agy-context-dashboard` (`antigravity-pulse`)

## 二次开发安全约定

- 不添加 `skills/`、`rules/`、`mcp_config.json`、`hooks.json`，保持 **0 Token 消耗**；
- 保留 `main_bridge.js` 与 `preload_theme.js` 的 `START` / `END` 补丁边界标记；
- 不给 `.surface-composer` 添加 `overflow: hidden`，不对侧边栏容器施加 `transform` / `backdrop-filter` / `will-change`；
- 不向 React 原生对话标题栏 `[data-vw-conv-header="1"]` 内部插入 DOM 子节点；
- 始终保留 `[data-browser-hole]:not([data-browser-hole="false"])` 时透明底色与浮层隐藏逻辑。
