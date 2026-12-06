'use strict';

const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');

const VERSION = '2.0.0';
const BIND_HOST = '127.0.0.1';
const DEFAULT_PORT = 18084;
const MAX_CSS_BYTES = 512 * 1024;
const MAX_BODY_BYTES = 768 * 1024;

const DEFAULT_PREFS = Object.freeze({
  preset: 'sunset',
  motion: true,
  grid: true,
  scan: true,
  glow: true,
  marquee: true,
  marqueeText: "✦ SYNTHWAVE '84   ✦ NEON DECK   ✦ ANTIGRAVITY   ✦ 霓虹复古工坊   ✦ VAPORWAVE",
  showLauncher: true,
  customCssEnabled: true,
  overrides: Object.freeze({
    pink: '',
    cyan: '',
    gold: '',
    bg: '',
    side: '',
    marqueeSpeed: 22,
  }),
});

const VALID_PRESETS = new Set(['sunset', 'miami', 'outrun', 'off']);
const SAFE_COLOR_RE = /^(#[0-9a-f]{3,8}|rgba?\([^;{}<>]{1,64}\)|hsla?\([^;{}<>]{1,64}\))$/i;

const DEFAULT_CSS_REF = `/* ============================================================================
 * agy-vaporwave v2.0.0 默认样式与可覆盖变量参考
 * 说明：内置蒸汽波样式始终作为默认基线加载；您在 custom.css 中编写的规则会在
 *       默认样式之后生效（优先级更高，支持直接覆写 CSS 变量或任意选择器）。
 * ============================================================================ */

/* 1. 常用核心变量（作用域建议写在 html[data-vw-theme]:not([data-vw-theme="off"])） */
html[data-vw-theme]:not([data-vw-theme="off"]) {
  --vw-bg: #120824;                      /* 主背景底色 */
  --vw-bg-2: #190d31;                    /* 内容面板次级底色 */
  --vw-side: #0e061c;                    /* 侧边栏与顶栏底色 */
  --vw-composer-bg: #160a2c;             /* 输入框背景（建议保持不透明） */
  --vw-bubble-bg: #291142;               /* 用户消息气泡底色 */
  --vw-side-sel-bg: #240f3b;             /* 侧栏当前选中会话底色 */
  --vw-code-bg: #100720;                 /* 代码块背景 */
  --vw-pop: #1c1033;                     /* 浮层/控制面板底色 */
  --vw-pink: #ff2a85;                    /* 主霓虹粉 */
  --vw-cyan: #00f0ff;                    /* 主激光青 */
  --vw-gold: #ffb800;                    /* 点缀霓虹金 */
  --vw-ink: #f8f2ff;                     /* 主文字色 */
  --vw-muted: #c2b0e0;                   /* 次要文字色 */
  --vw-border: rgba(255, 42, 133, 0.36); /* 外框/侧栏/代码块统一细边框 */
  --vw-marquee-duration: 22s;            /* 顶部灯牌滚动周期（8s ~ 60s） */
}

/* 2. 关键页面结构与插件保留属性说明 */
/*
 * 外窗口细边框：            #agy-vw-frame
 * 原生融合对话顶栏：        [data-vw-conv-header="1"] / [data-vw-conv-header="1"]::before（三色圆点）
 * 右上角招牌按钮：          #agy-vw-sign-btn
 * 顶部滚动灯牌：            #agy-vw-ribbon / .vw-marquee-strip / .vw-flow-line
 * 对话滚动区顶部留白：      [data-vw-chat-body="1"]
 * 底部透视网格背景层：      #agy-vw-backdrop / .vw-sun-glow / .vw-grid-wrap / .vw-grid-plane
 * CRT 扫描线层：            #agy-vw-scanlines
 * 输入框容器（勿设 hidden）：.surface-composer / .surface-composer-card
 * 用户消息气泡：            [data-testid="user-message-bubble"]
 * 侧栏当前选中会话：        div[data-testid="conversation-row-sidebar"][data-selected="true"]
 * 代码块：                  .markdown-body pre
 */

/* 3. 快速自定义示例 */
/* 例 A：修改外框透明度
html[data-vw-theme]:not([data-vw-theme="off"]) #agy-vw-frame {
  border-color: rgba(0, 240, 255, 0.45) !important;
}
*/

/* 例 B：调节消息正文与行高
html[data-vw-theme]:not([data-vw-theme="off"]) .markdown-body {
  font-size: 14.5px;
  line-height: 1.72;
}
*/`;

function resolveConfigRoot() {
  const envDir = (process.env.ANTIGRAVITY_CONFIG_DIR || '').trim();
  if (envDir) return path.resolve(envDir);
  return path.join(os.homedir(), '.gemini', 'config');
}

function resolveDataDir() {
  return path.join(resolveConfigRoot(), 'agy-vaporwave');
}

function sanitizeColor(val) {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : '';
}

function sanitizePrefs(raw) {
  const next = {
    preset: DEFAULT_PREFS.preset,
    motion: DEFAULT_PREFS.motion,
    grid: DEFAULT_PREFS.grid,
    scan: DEFAULT_PREFS.scan,
    glow: DEFAULT_PREFS.glow,
    marquee: DEFAULT_PREFS.marquee,
    marqueeText: DEFAULT_PREFS.marqueeText,
    showLauncher: DEFAULT_PREFS.showLauncher,
    customCssEnabled: DEFAULT_PREFS.customCssEnabled,
    overrides: { ...DEFAULT_PREFS.overrides },
  };
  if (!raw || typeof raw !== 'object') return next;
  if (typeof raw.preset === 'string' && VALID_PRESETS.has(raw.preset)) {
    next.preset = raw.preset;
  }
  for (const key of ['motion', 'grid', 'scan', 'glow', 'marquee', 'showLauncher', 'customCssEnabled']) {
    if (typeof raw[key] === 'boolean') next[key] = raw[key];
  }
  if (typeof raw.marqueeText === 'string' && raw.marqueeText.trim()) {
    next.marqueeText = raw.marqueeText.trim().slice(0, 140);
  }
  if (raw.overrides && typeof raw.overrides === 'object') {
    for (const colorKey of ['pink', 'cyan', 'gold', 'bg', 'side']) {
      next.overrides[colorKey] = sanitizeColor(raw.overrides[colorKey]);
    }
    const speed = Number(raw.overrides.marqueeSpeed);
    if (Number.isFinite(speed)) {
      next.overrides.marqueeSpeed = Math.max(8, Math.min(60, Math.round(speed)));
    }
  }
  return next;
}

function atomicWriteFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, content, 'utf8');
  fs.renameSync(tempPath, filePath);
}

function readState(dataDir) {
  const prefsPath = path.join(dataDir, 'prefs.json');
  const customCssPath = path.join(dataDir, 'custom.css');
  let prefs = sanitizePrefs(null);
  try {
    if (fs.existsSync(prefsPath)) {
      const parsed = JSON.parse(fs.readFileSync(prefsPath, 'utf8'));
      prefs = sanitizePrefs(parsed);
    }
  } catch {
    prefs = sanitizePrefs(null);
  }
  let customCss = '';
  try {
    if (fs.existsSync(customCssPath)) {
      customCss = fs.readFileSync(customCssPath, 'utf8');
    }
  } catch {
    customCss = '';
  }
  return {
    version: VERSION,
    prefs,
    defaults: DEFAULT_PREFS,
    customCss,
    defaultCssRef: DEFAULT_CSS_REF,
    paths: {
      dataDir,
      prefsPath,
      customCssPath,
    },
  };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch (err) {
        reject(new Error(`Invalid JSON: ${err.message}`));
      }
    });
    req.on('error', reject);
  });
}

function injectBootScript(html, bootObj) {
  const safeJson = JSON.stringify(bootObj).replace(/</g, '\\u003c');
  const script = `<script>window.__VW_BOOT__=${safeJson};</script>`;
  if (html.includes('</head>')) {
    return html.replace('</head>', `${script}\n</head>`);
  }
  return `${script}\n${html}`;
}

function revealFileInOS(targetPath) {
  return new Promise((resolve, reject) => {
    const onDone = (err) => (err ? reject(err) : resolve());
    if (process.platform === 'win32') {
      execFile('explorer.exe', [`/select,${targetPath}`], (err) => {
        // explorer.exe often exits with code 1 even when the window opened cleanly
        if (err && typeof err.code === 'number' && err.code === 1) {
          resolve();
        } else {
          onDone(err);
        }
      });
    } else if (process.platform === 'darwin') {
      execFile('open', ['-R', targetPath], onDone);
    } else {
      execFile('xdg-open', [path.dirname(targetPath)], onDone);
    }
  });
}

function createStudioServer(options = {}) {
  const dataDir = options.dataDir || resolveDataDir();
  const uiHtmlPath = options.uiHtmlPath || path.join(__dirname, 'ui.html');
  const envPort = parseInt(process.env.ANTIGRAVITY_SIDECAR_WEB_PORT || '', 10);
  const port = options.port !== undefined
    ? options.port
    : (Number.isFinite(envPort) && envPort > 0 ? envPort : DEFAULT_PORT);
  const authToken = String(
    options.token ??
      process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN ??
      process.env.ANTIGRAVITY_SIDECAR_AUTH_TOKEN ??
      process.env.ANTIGRAVITY_SIDECAR_WEB_TOKEN ??
      ''
  ).trim();

  function isAuthorized(req, urlObj) {
    if (!authToken) return true;
    const hdr = typeof req.headers['x-sidecar-token'] === 'string'
      ? req.headers['x-sidecar-token'].trim()
      : '';
    const qry = (urlObj.searchParams.get('token') || '').trim();
    return hdr === authToken || qry === authToken;
  }

  const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Sidecar-Token');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const urlObj = new URL(req.url || '/', `http://${BIND_HOST}:${port}`);
    const pathname = urlObj.pathname;

    if (req.method === 'GET' && pathname === '/healthz') {
      sendJson(res, 200, { ok: true, name: 'agy-vaporwave', version: VERSION });
      return;
    }

    if (req.method === 'GET' && (pathname === '/' || pathname === '/ui.html')) {
      try {
        const rawHtml = fs.readFileSync(uiHtmlPath, 'utf8');
        const reqToken =
          (urlObj.searchParams.get('token') || '').trim() ||
          (typeof req.headers['x-sidecar-token'] === 'string' ? req.headers['x-sidecar-token'].trim() : '') ||
          authToken;
        const body = injectBootScript(rawHtml, { token: reqToken, version: VERSION });
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        res.end(body);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Failed to load ui.html: ${err.message}`);
      }
      return;
    }

    if (req.method === 'GET' && pathname === '/api/state') {
      sendJson(res, 200, readState(dataDir));
      return;
    }

    if (!isAuthorized(req, urlObj)) {
      sendJson(res, 401, { error: 'Unauthorized' });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/state') {
      try {
        const body = await readJsonBody(req);
        const cur = readState(dataDir);
        if (body.prefs && typeof body.prefs === 'object') {
          const merged = {
            ...cur.prefs,
            ...body.prefs,
            overrides: {
              ...cur.prefs.overrides,
              ...(body.prefs.overrides && typeof body.prefs.overrides === 'object' ? body.prefs.overrides : {}),
            },
          };
          const clean = sanitizePrefs(merged);
          atomicWriteFile(cur.paths.prefsPath, JSON.stringify(clean, null, 2) + '\n');
        }
        if (typeof body.customCss === 'string') {
          const cssBytes = Buffer.byteLength(body.customCss, 'utf8');
          if (cssBytes > MAX_CSS_BYTES) {
            sendJson(res, 413, { error: `CSS exceeds ${MAX_CSS_BYTES} bytes limit` });
            return;
          }
          atomicWriteFile(cur.paths.customCssPath, body.customCss);
        }
        sendJson(res, 200, readState(dataDir));
      } catch (err) {
        sendJson(res, 400, { error: err.message || 'Bad Request' });
      }
      return;
    }

    if (req.method === 'POST' && pathname === '/api/reset') {
      try {
        const body = await readJsonBody(req);
        const cur = readState(dataDir);
        const resetPrefs = body.resetPrefs !== false;
        const resetCustomCss = body.resetCustomCss === true;
        if (resetPrefs) {
          atomicWriteFile(cur.paths.prefsPath, JSON.stringify(sanitizePrefs(null), null, 2) + '\n');
        }
        if (resetCustomCss) {
          atomicWriteFile(cur.paths.customCssPath, '');
        }
        sendJson(res, 200, readState(dataDir));
      } catch (err) {
        sendJson(res, 400, { error: err.message || 'Reset failed' });
      }
      return;
    }

    if (req.method === 'POST' && pathname === '/api/open-file') {
      try {
        const cur = readState(dataDir);
        if (!fs.existsSync(cur.paths.customCssPath)) {
          atomicWriteFile(
            cur.paths.customCssPath,
            '/* agy-vaporwave custom CSS overrides — saved changes hot-reload in Antigravity */\n'
          );
        }
        await revealFileInOS(cur.paths.customCssPath);
        sendJson(res, 200, { ok: true, path: cur.paths.customCssPath });
      } catch (err) {
        sendJson(res, 500, { error: err.message || 'Failed to open file location' });
      }
      return;
    }

    sendJson(res, 404, { error: 'Not Found' });
  });

  return { server, dataDir, port };
}

if (require.main === module) {
  const { server, port } = createStudioServer();
  server.listen(port, BIND_HOST, () => {
    console.log(`[agy-vaporwave] Theme Studio listening on http://${BIND_HOST}:${port}`);
  });
  const shutdown = () => {
    server.closeAllConnections?.();
    server.close(() => process.exit(0));
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

module.exports = {
  createStudioServer,
  DEFAULT_PREFS,
  DEFAULT_CSS_REF,
  sanitizePrefs,
  resolveDataDir,
};
