# agy-vaporwave (`v2.0.0`)

Antigravity Desktop 的 **0 Token、纯 CSS 硬件加速霓虹蒸汽波主题包 + 可视化主题工坊插件**。  
内置全套蒸汽波默认样式作为基线，支持在插件页中实时调色、自定义编写 CSS 并在主窗口秒级热重载，适合上传 GitHub 在多台设备间同步复用。

## 核心特性

- **绝对 0 Token 消耗**：不包含任何 `skills/`、`rules/`、`mcp_config.json` 或 `hooks.json`，绝不向对话上下文注入任何额外内容。
- **标准插件形态 + 独立主题工坊（Sidecar Web UI）**：
  - 安装后在插件列表与侧边栏显示 **Vaporwave Theme Studio**；
  - 侧栏工坊由零第三方依赖的原生 `node:http` 托管（空闲 CPU ≈ 0%）；
  - **内置原版作为默认**：`Sunset '84`、`Miami Vice`、`Outrun 护眼`、`关闭（原生外观）` 四档一键切换；
  - **颜色变量可视化覆写**：自定义 `--vw-pink`、`--vw-cyan`、`--vw-gold`、`--vw-bg`、`--vw-side` 与灯牌速度；
  - **自定义 CSS 实时编辑与热重载**：在工坊编辑器或直接用你顺手的编辑器修改 `~/.gemini/config/agy-vaporwave/custom.css`，保存后主窗口即刻热生效（叠加在默认样式之上），无需重启或反复重刷 `app.asar`；
  - **配置导入导出**：支持一键导出/导入整套 JSON 配置包或 `.css` 样式文件，换电脑 10 秒迁移完成。
- **克制外框 × Bling 对话框 × 融合顶栏**：
  - 外窗口、侧边栏分割线、代码块与设置面板统一保持克制 `1px` 细边框；
  - 输入框与用户消息气泡保持 `1.5px` 三色流光轮转描边与霓虹辉光，且不裁切 `agy-meme` 表情面板；
  - 原生对话顶栏就地美化并自动紧邻右侧原生图标挂载 `VAPORWAVE` 快捷键招牌，下方紧贴单条 `22px` 全宽三色跑马灯与 `24px` 正文留白。
- **快捷浮层仍在**：随时按 **`Alt + Shift + V`** 或点右上角 **`VAPORWAVE`**（非对话页兜底 `✦ VW`）快速切换预设与开关。

## 目录结构

```text
agy-vaporwave/
├── plugin.json                     # 标准插件清单（纯 UI Sidecar，0 Skill/Rule/MCP/Hook）
├── LICENSE                         # MIT License
├── README.md
├── assets/
│   └── logo.svg                    # 插件图标
├── sidecars/theme-studio/
│   ├── sidecar.json                # 侧边栏 Web UI 声明
│   ├── server.cjs                  # 零依赖 Node HTTP 服务（读写 prefs.json / custom.css）
│   └── ui.html                     # Vaporwave Theme Studio 三栏式调色与 CSS 工坊界面
├── scripts/
│   ├── main_bridge.js              # Electron 主进程 IPC + fs.watch 热推送薄桥
│   ├── preload_theme.js            # 主题引擎与默认蒸汽波 CSS 基线
│   └── patch.py                    # 跨平台安装/卸载/状态/dry-run 工具
├── install.bat / uninstall.bat / status.bat
└── install.sh  / uninstall.sh      # macOS / Linux 第二台设备一键脚本
```

## 快速安装（新设备 & 升级同步）

### Windows

1. **完全退出 Antigravity**（确认系统托盘无残留后台进程）。
2. 双击 [install.bat](install.bat)，或在终端执行：
   ```powershell
   python -B -X utf8 scripts\patch.py install
   ```
3. 启动 Antigravity：主窗口立刻应用默认蒸汽波主题，左侧栏也会出现 **Vaporwave Theme Studio**。

### macOS / Linux（第二台设备）

```bash
git clone <你的 GitHub 仓库地址> agy-vaporwave
cd agy-vaporwave
bash install.sh
```

> 默认只部署一次 `app.asar` 薄桥；之后调配色、换开关、写自定义 CSS 全部自动落盘在 `~/.gemini/config/agy-vaporwave/` 并热更新，无需再动 `app.asar`。仅当 Antigravity 客户端自身大版本升级覆盖了 `app.asar` 时，退出客户端后重新运行一次 `install` 即可恢复。

## 常用维护命令

```powershell
# 只读查看插件部署状态、ASAR 桥接哈希同步状态与共存标记（无需关闭客户端）
python -B -X utf8 scripts\patch.py status

# 只读全量干跑仿真测试（校验双端标记、共存、幂等与 ASAR 全量 SHA256）
python -B -X utf8 scripts\patch.py dry-run

# 仅更新侧栏工坊界面与 plugin.json（不改 app.asar，适合热改 Sidecar）
python -B -X utf8 scripts\patch.py install --plugin-only

# 干净卸载（默认保留个人 prefs.json 与 custom.css；追加 --purge-data 可一并清理）
python -B -X utf8 scripts\patch.py uninstall
```

## 共存兼容

已针对以下工具完成双端（`dist/main.js` + `dist/preload.js`）标记级共存验证，互不覆盖：

- `agy-meme`
- `agy-reveal`
- `antigravity-observer`
- `agy-context-dashboard` (`antigravity-pulse`)
