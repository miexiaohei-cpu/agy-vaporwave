// AGY_VAPORWAVE_THEME_V1_START
;(() => {
  if (
    window !== window.top ||
    !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  ) {
    return;
  }
  if (window.__agyVaporwaveThemeV1) return;
  window.__agyVaporwaveThemeV1 = true;

  const STORAGE_KEY = 'agy-vaporwave-prefs:v1';
  const STYLE_ID = 'agy-vaporwave-style';
  const VARS_STYLE_ID = 'agy-vaporwave-vars-style';
  const CUSTOM_STYLE_ID = 'agy-vaporwave-custom-style';
  const BACKDROP_ID = 'agy-vw-backdrop';
  const SCANLINES_ID = 'agy-vw-scanlines';
  const FRAME_ID = 'agy-vw-frame';
  const RIBBON_ID = 'agy-vw-ribbon';
  const SIGN_BTN_ID = 'agy-vw-sign-btn';
  const TRIGGER_ID = 'agy-vw-trigger';
  const PANEL_ID = 'agy-vw-panel';

  let ipcRenderer = null;
  try {
    const el = require('electron');
    if (el && el.ipcRenderer) ipcRenderer = el.ipcRenderer;
  } catch {
    ipcRenderer = null;
  }

  const DEFAULTS = {
    preset: 'sunset',
    motion: true,
    grid: true,
    scan: true,
    glow: true,
    marquee: true,
    marqueeText: "✦ SYNTHWAVE '84   ✦ NEON DECK   ✦ ANTIGRAVITY   ✦ 霓虹复古工坊   ✦ VAPORWAVE",
    showLauncher: true,
    customCssEnabled: true,
    overrides: {
      pink: '',
      cyan: '',
      gold: '',
      bg: '',
      side: '',
      marqueeSpeed: 22,
    },
  };

  const VALID_PRESETS = new Set(['sunset', 'miami', 'outrun', 'off']);
  const SAFE_COLOR_RE = /^(#[0-9a-f]{3,8}|rgba?\([^;{}<>]{1,64}\)|hsla?\([^;{}<>]{1,64}\))$/i;

  function cloneDefaults() {
    return { ...DEFAULTS, overrides: { ...DEFAULTS.overrides } };
  }

  function sanitizeColor(val) {
    if (typeof val !== 'string') return '';
    const t = val.trim();
    return t && SAFE_COLOR_RE.test(t) ? t : '';
  }

  function sanitizePrefs(parsed) {
    const next = cloneDefaults();
    if (!parsed || typeof parsed !== 'object') return next;
    if (typeof parsed.preset === 'string' && VALID_PRESETS.has(parsed.preset)) {
      next.preset = parsed.preset;
    }
    for (const k of ['motion', 'grid', 'scan', 'glow', 'marquee', 'showLauncher', 'customCssEnabled']) {
      if (typeof parsed[k] === 'boolean') next[k] = parsed[k];
    }
    if (typeof parsed.marqueeText === 'string' && parsed.marqueeText.trim()) {
      next.marqueeText = parsed.marqueeText.trim().slice(0, 140);
    }
    if (parsed.overrides && typeof parsed.overrides === 'object') {
      for (const ck of ['pink', 'cyan', 'gold', 'bg', 'side']) {
        next.overrides[ck] = sanitizeColor(parsed.overrides[ck]);
      }
      const sp = Number(parsed.overrides.marqueeSpeed);
      if (Number.isFinite(sp)) {
        next.overrides.marqueeSpeed = Math.max(8, Math.min(60, Math.round(sp)));
      }
    }
    return next;
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      return sanitizePrefs(JSON.parse(raw));
    } catch {
      return cloneDefaults();
    }
  }

  let prefs = loadPrefs();
  let customCssText = '';

  function savePrefs(syncToIpc = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    if (syncToIpc && ipcRenderer) {
      ipcRenderer.invoke('agy-vaporwave:save-prefs', prefs).catch(() => {});
    }
  }

  const THEME_CSS = `
@property --vw-border-angle {
  syntax: '<angle>';
  inherits: false;
  initial-value: 135deg;
}

@keyframes vwSpinAngle {
  from { --vw-border-angle: 135deg; }
  to   { --vw-border-angle: 495deg; }
}

@keyframes vwFlowLine {
  from { background-position: 0% 0%; }
  to   { background-position: 200% 0%; }
}

@keyframes vwGridScroll {
  from { background-position: 0 0, 0 0; }
  to   { background-position: 0 22px, 0 22px; }
}

@keyframes vwMarqueeScroll {
  from { transform: translate3d(0, 0, 0); }
  to   { transform: translate3d(-50%, 0, 0); }
}

@keyframes vwNeonFlicker {
  0%, 19%, 21%, 63%, 65%, 100% { opacity: 1; }
  20%, 64% { opacity: 0.76; }
}

/* ==================== 1. VAPORWAVE TOKENS ==================== */
html[data-vw-theme="sunset"],
html[data-vw-theme="sunset"] body.theme-dark {
  --vw-bg: #120824;
  --vw-bg-2: #190d31;
  --vw-side: #0e061c;
  --vw-card: rgba(28, 14, 52, 0.90);
  --vw-composer-bg: #160a2c;
  --vw-bubble-bg: #291142;
  --vw-side-sel-bg: #240f3b;
  --vw-code-bg: #100720;
  --vw-pop: #1c1033;
  --vw-pink: #ff2a85;
  --vw-cyan: #00f0ff;
  --vw-gold: #ffb800;
  --vw-ink: #f8f2ff;
  --vw-muted: #c2b0e0;
  --vw-border: rgba(255, 42, 133, 0.36);
  --vw-border-soft: rgba(0, 240, 255, 0.28);
  --vw-grid-line: rgba(0, 240, 255, 0.28);
  --vw-glow-pink: 0 0 16px rgba(255, 42, 133, 0.36);
  --vw-glow-cyan: 0 0 12px rgba(0, 240, 255, 0.30);
}

html[data-vw-theme="miami"],
html[data-vw-theme="miami"] body.theme-dark {
  --vw-bg: #0b1026;
  --vw-bg-2: #11193b;
  --vw-side: #080c1e;
  --vw-card: rgba(16, 26, 58, 0.92);
  --vw-composer-bg: #0d1736;
  --vw-bubble-bg: #16244f;
  --vw-side-sel-bg: #122047;
  --vw-code-bg: #091029;
  --vw-pop: #121d42;
  --vw-pink: #ff5ea8;
  --vw-cyan: #00f5d4;
  --vw-gold: #ffd166;
  --vw-ink: #eef7ff;
  --vw-muted: #9eb9d9;
  --vw-border: rgba(0, 245, 212, 0.34);
  --vw-border-soft: rgba(255, 94, 168, 0.26);
  --vw-grid-line: rgba(255, 94, 168, 0.25);
  --vw-glow-pink: 0 0 16px rgba(255, 94, 168, 0.34);
  --vw-glow-cyan: 0 0 14px rgba(0, 245, 212, 0.34);
}

html[data-vw-theme="outrun"],
html[data-vw-theme="outrun"] body.theme-dark {
  --vw-bg: #0d0918;
  --vw-bg-2: #151026;
  --vw-side: #090612;
  --vw-card: rgba(23, 16, 40, 0.94);
  --vw-composer-bg: #130c24;
  --vw-bubble-bg: #22163d;
  --vw-side-sel-bg: #1c1333;
  --vw-code-bg: #0b0716;
  --vw-pop: #19122e;
  --vw-pink: #f472b6;
  --vw-cyan: #b967ff;
  --vw-gold: #fbbf24;
  --vw-ink: #ede9fe;
  --vw-muted: #a79bc2;
  --vw-border: rgba(185, 103, 255, 0.32);
  --vw-border-soft: rgba(244, 114, 182, 0.22);
  --vw-grid-line: rgba(185, 103, 255, 0.18);
  --vw-glow-pink: 0 0 10px rgba(244, 114, 182, 0.26);
  --vw-glow-cyan: 0 0 10px rgba(185, 103, 255, 0.26);
}

/* ==================== 2. HOST TOKEN OVERRIDES ==================== */
html[data-vw-theme]:not([data-vw-theme="off"]),
html[data-vw-theme]:not([data-vw-theme="off"]) body.theme-dark {
  --background: var(--vw-bg) !important;
  --bg-canvas: var(--vw-bg) !important;
  --color-background: var(--vw-bg) !important;
  --content: var(--vw-bg-2) !important;
  --sidebar: var(--vw-side) !important;
  --color-sidebar: var(--vw-side) !important;
  --sidebar-secondary: var(--vw-side-sel-bg) !important;
  --card: var(--vw-card) !important;
  --color-card: var(--vw-card) !important;
  --card-border: var(--vw-border) !important;
  --popover: var(--vw-pop) !important;
  --color-popover: var(--vw-pop) !important;
  --popover-foreground: var(--vw-ink) !important;
  --border: var(--vw-border) !important;
  --color-border: var(--vw-border) !important;
  --foreground: var(--vw-ink) !important;
  --muted-foreground: var(--vw-muted) !important;
  --primary: var(--vw-pink) !important;
  --primary-foreground: #090612 !important;
  --accent: var(--vw-cyan) !important;
  --link: var(--vw-cyan) !important;
  --code-foreground: var(--vw-cyan) !important;
  color: var(--vw-ink) !important;
  color-scheme: dark;
}

html[data-vw-theme]:not([data-vw-theme="off"]):not([data-vw-browser-hole="1"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))) {
  background-color: var(--vw-bg) !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]):not([data-vw-browser-hole="1"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))) body {
  background-color: var(--vw-bg) !important;
  color: var(--vw-ink) !important;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-browser-hole="1"],
html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-browser-hole="1"] body,
html[data-vw-theme]:not([data-vw-theme="off"]):has([data-browser-hole]:not([data-browser-hole="false"])),
html[data-vw-theme]:not([data-vw-theme="off"]):has([data-browser-hole]:not([data-browser-hole="false"])) body,
html[data-vw-theme]:not([data-vw-theme="off"]) [data-browser-hole]:not([data-browser-hole="false"]) {
  background-color: transparent !important;
  background-image: none !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]) ::selection {
  background: color-mix(in srgb, var(--vw-pink) 34%, transparent) !important;
  color: var(--vw-ink) !important;
}

/* ==================== 3. SIDEBAR (NO GPU ISOLATION) ==================== */
html[data-vw-theme]:not([data-vw-theme="off"]) div[role="navigation"].bg-sidebar,
html[data-vw-theme]:not([data-vw-theme="off"]) div[role="navigation"][aria-label="Sidebar"] {
  background: var(--vw-side) !important;
  border-right: 1px solid var(--vw-border) !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]) div[data-testid="conversation-row-sidebar"]:hover {
  background: color-mix(in srgb, var(--vw-cyan) 10%, transparent) !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]) div[data-testid="conversation-row-sidebar"][data-selected="true"] {
  background:
    linear-gradient(var(--vw-side-sel-bg), var(--vw-side-sel-bg)) padding-box,
    conic-gradient(
      from var(--vw-border-angle),
      var(--vw-pink) 0deg,
      var(--vw-cyan) 120deg,
      var(--vw-gold) 240deg,
      var(--vw-pink) 360deg
    ) border-box !important;
  border: 1.5px solid transparent !important;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-motion="on"] div[data-testid="conversation-row-sidebar"][data-selected="true"] {
  animation: vwSpinAngle 5s linear infinite !important;
}

/* ==================== 4. COMPOSER & ROTATING NEON BORDER ==================== */
/* Opaque --vw-composer-bg on padding-box keeps the conic gradient crisp on the 1.5px border only,
   and overflow remains visible so agy-meme picker & dropdown popovers are never clipped. */
html[data-vw-theme]:not([data-vw-theme="off"]) .surface-composer {
  position: relative !important;
  background:
    linear-gradient(var(--vw-composer-bg), var(--vw-composer-bg)) padding-box,
    conic-gradient(
      from var(--vw-border-angle),
      var(--vw-pink) 0deg,
      var(--vw-cyan) 120deg,
      var(--vw-gold) 240deg,
      var(--vw-pink) 360deg
    ) border-box !important;
  border: 1.5px solid transparent !important;
  padding: 0 !important;
  border-radius: 16px !important;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-motion="on"] .surface-composer {
  animation: vwSpinAngle 5s linear infinite !important;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] .surface-composer {
  box-shadow: var(--vw-glow-pink) !important;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] .surface-composer:focus-within {
  box-shadow: var(--vw-glow-cyan), var(--vw-glow-pink) !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]) .surface-composer-card {
  background: var(--vw-composer-bg) !important;
  background-image: none !important;
  border: none !important;
  border-radius: 14.5px !important;
  box-shadow: none !important;
}

/* Send Button strictly scoped inside .surface-composer */
html[data-vw-theme]:not([data-vw-theme="off"]) button[data-testid="input-send-button"],
html[data-vw-theme]:not([data-vw-theme="off"]) .surface-composer button[aria-label*="Send"],
html[data-vw-theme]:not([data-vw-theme="off"]) .surface-composer button[aria-label*="发送"] {
  background: linear-gradient(135deg, var(--vw-pink), var(--vw-cyan)) !important;
  color: #090612 !important;
  border: none !important;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] button[data-testid="input-send-button"],
html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] .surface-composer button[aria-label*="Send"],
html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] .surface-composer button[aria-label*="发送"] {
  box-shadow: var(--vw-glow-pink) !important;
}

/* ==================== 5. USER BUBBLES, CODE & FILE PILLS ==================== */
html[data-vw-theme]:not([data-vw-theme="off"]) .agy-user-bubble-frame {
  background: transparent !important;
  padding: 0 !important;
  border: none !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]) [data-testid="user-message-bubble"] {
  background:
    linear-gradient(var(--vw-bubble-bg), var(--vw-bubble-bg)) padding-box,
    conic-gradient(
      from var(--vw-border-angle),
      var(--vw-pink) 0deg,
      var(--vw-cyan) 120deg,
      var(--vw-gold) 240deg,
      var(--vw-pink) 360deg
    ) border-box !important;
  border: 1.5px solid transparent !important;
  color: var(--vw-ink) !important;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.24) !important;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-motion="on"] [data-testid="user-message-bubble"] {
  animation: vwSpinAngle 5s linear infinite !important;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] [data-testid="user-message-bubble"] {
  box-shadow: 0 0 12px color-mix(in srgb, var(--vw-pink) 24%, transparent) !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]) [data-uri^="file:"].inline-pill {
  background: color-mix(in srgb, var(--vw-cyan) 12%, var(--vw-composer-bg)) !important;
  border: 1px solid color-mix(in srgb, var(--vw-cyan) 40%, transparent) !important;
  color: var(--vw-cyan) !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]) .markdown-body pre {
  background: var(--vw-code-bg) !important;
  border: 1px solid var(--vw-border) !important;
}

/* ==================== 6. OUTER WINDOW BORDER (UNIFIED WITH SIDEBAR) ==================== */
#${FRAME_ID} {
  position: fixed;
  inset: 0;
  box-sizing: border-box;
  border: 1px solid var(--vw-border);
  background: none;
  z-index: 2147483150;
  pointer-events: none;
  display: none;
}

html[data-vw-theme]:not([data-vw-theme="off"]) #${FRAME_ID} {
  display: block;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-browser-hole="1"] #${FRAME_ID},
html[data-vw-theme]:not([data-vw-theme="off"]):has([data-browser-hole]:not([data-browser-hole="false"])) #${FRAME_ID} {
  display: none !important;
}

/* ==================== 7. AMBIENT VISUAL LAYERS OVER MAIN ==================== */
#${BACKDROP_ID} {
  position: fixed;
  left: 0;
  top: 0;
  width: 100vw;
  height: 100vh;
  z-index: 4;
  pointer-events: none;
  overflow: hidden;
  display: none;
  mix-blend-mode: screen;
}

html[data-vw-theme]:not([data-vw-theme="off"]) #${BACKDROP_ID} {
  display: block;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-browser-hole="1"] #${BACKDROP_ID},
html[data-vw-theme]:not([data-vw-theme="off"]):has([data-browser-hole]:not([data-browser-hole="false"])) #${BACKDROP_ID} {
  display: none !important;
}

#${BACKDROP_ID} .vw-sun-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 58% 72%,
    color-mix(in srgb, var(--vw-pink) 24%, transparent) 0%,
    color-mix(in srgb, var(--vw-gold) 12%, transparent) 24%,
    transparent 62%
  );
}

#${BACKDROP_ID} .vw-grid-wrap {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 240px;
  overflow: hidden;
}

html[data-vw-grid="off"] #${BACKDROP_ID} .vw-grid-wrap {
  display: none;
}

#${BACKDROP_ID} .vw-grid-plane {
  width: 100%;
  height: 280px;
  background-image:
    linear-gradient(to right, var(--vw-grid-line) 1px, transparent 1px),
    linear-gradient(to bottom, var(--vw-grid-line) 1px, transparent 1px);
  background-size: 32px 22px;
  transform: perspective(290px) rotateX(60deg);
  transform-origin: center bottom;
  mask-image: linear-gradient(to top, rgba(0, 0, 0, 0.92) 0%, transparent 88%);
  -webkit-mask-image: linear-gradient(to top, rgba(0, 0, 0, 0.92) 0%, transparent 88%);
  will-change: background-position;
}

html[data-vw-motion="on"] #${BACKDROP_ID} .vw-grid-plane {
  animation: vwGridScroll 1.8s linear infinite;
}

#${SCANLINES_ID} {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  pointer-events: none;
  display: none;
  background: repeating-linear-gradient(
    to bottom,
    transparent 0px,
    transparent 2px,
    rgba(0, 0, 0, 0.11) 3px,
    rgba(0, 0, 0, 0.11) 4px
  );
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-scan="on"] #${SCANLINES_ID} {
  display: block;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-browser-hole="1"] #${SCANLINES_ID},
html[data-vw-theme]:not([data-vw-theme="off"]):has([data-browser-hole]:not([data-browser-hole="false"])) #${SCANLINES_ID} {
  display: none !important;
}

/* ==================== 8. NATIVE HEADER INTEGRATION & MARQUEE RIBBON ==================== */
html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] {
  position: relative !important;
  padding-left: 54px !important;
  background: color-mix(in srgb, var(--vw-side) 92%, transparent) !important;
  border-bottom: 1px solid var(--vw-border) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"]::before {
  content: "" !important;
  position: absolute !important;
  left: 14px !important;
  top: 50% !important;
  transform: translateY(-50%) !important;
  width: 34px !important;
  height: 8px !important;
  pointer-events: none !important;
  background:
    radial-gradient(circle 4px at 4px 4px, var(--vw-pink) 95%, transparent 100%),
    radial-gradient(circle 4px at 17px 4px, var(--vw-gold) 95%, transparent 100%),
    radial-gradient(circle 4px at 30px 4px, var(--vw-cyan) 95%, transparent 100%) !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"],
html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] span,
html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] a,
html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] p,
html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] h1,
html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] h2,
html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] h3,
html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] button:not(:has(svg:only-child)) {
  color: var(--vw-cyan) !important;
  font-weight: 600;
  letter-spacing: 0.02em;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] [data-vw-conv-header="1"],
html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] [data-vw-conv-header="1"] span,
html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] [data-vw-conv-header="1"] a,
html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] [data-vw-conv-header="1"] p,
html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] [data-vw-conv-header="1"] h1,
html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] [data-vw-conv-header="1"] h2,
html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] [data-vw-conv-header="1"] h3,
html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-glow="on"] [data-vw-conv-header="1"] button:not(:has(svg:only-child)) {
  text-shadow: 0 0 9px color-mix(in srgb, var(--vw-cyan) 65%, transparent) !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] button:has(svg:only-child),
html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] svg {
  color: var(--vw-muted) !important;
  text-shadow: none !important;
}

html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] button:has(svg:only-child):hover,
html[data-vw-theme]:not([data-vw-theme="off"]) [data-vw-conv-header="1"] button:hover svg {
  color: var(--vw-cyan) !important;
}

#${SIGN_BTN_ID} {
  all: unset;
  box-sizing: border-box;
  position: fixed;
  top: 44px;
  right: 112px;
  z-index: 2147483120;
  display: none;
  align-items: center;
  justify-content: center;
  height: 20px;
  line-height: 18px;
  padding: 0 8px;
  border-radius: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--vw-pink);
  background:
    linear-gradient(var(--vw-side), var(--vw-side)) padding-box,
    conic-gradient(
      from var(--vw-border-angle),
      var(--vw-pink) 0deg,
      var(--vw-cyan) 120deg,
      var(--vw-gold) 240deg,
      var(--vw-pink) 360deg
    ) border-box;
  border: 1.5px solid transparent;
  cursor: pointer;
  user-select: none;
  -webkit-app-region: no-drag;
  transition: transform 120ms ease;
}

#${SIGN_BTN_ID}:hover {
  transform: translateY(-0.5px);
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-has-header="1"] #${SIGN_BTN_ID} {
  display: inline-flex;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-motion="on"][data-vw-has-header="1"] #${SIGN_BTN_ID} {
  animation: vwSpinAngle 5s linear infinite, vwNeonFlicker 6s ease-in-out infinite;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-browser-hole="1"] #${SIGN_BTN_ID},
html[data-vw-theme]:not([data-vw-theme="off"]):has([data-browser-hole]:not([data-browser-hole="false"])) #${SIGN_BTN_ID} {
  display: none !important;
}

#${RIBBON_ID} {
  position: fixed;
  left: 0;
  top: 72px;
  width: 100vw;
  z-index: 2147483100;
  pointer-events: none;
  display: none;
  flex-direction: column;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  user-select: none;
}

html[data-vw-theme]:not([data-vw-theme="off"]) #${RIBBON_ID} {
  display: flex;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-browser-hole="1"] #${RIBBON_ID},
html[data-vw-theme]:not([data-vw-theme="off"]):has([data-browser-hole]:not([data-browser-hole="false"])) #${RIBBON_ID} {
  display: none !important;
}

#${RIBBON_ID} .vw-marquee-strip {
  display: flex;
  align-items: center;
  height: 22px;
  overflow: hidden;
  font-size: 11.5px;
  letter-spacing: 0.06em;
  background: color-mix(in srgb, var(--vw-pink) 9%, var(--vw-side));
}

html[data-vw-marquee="off"] #${RIBBON_ID} .vw-marquee-strip {
  display: none;
}

#${RIBBON_ID} .vw-marquee-track {
  display: flex;
  width: max-content;
  white-space: nowrap;
  will-change: transform;
}

html[data-vw-motion="on"] #${RIBBON_ID} .vw-marquee-track {
  animation: vwMarqueeScroll var(--vw-marquee-duration, 22s) linear infinite;
}

#${RIBBON_ID} .vw-marquee-seg {
  display: inline-flex;
  align-items: center;
  gap: 18px;
  padding-right: 26px;
}

#${RIBBON_ID} .vw-flow-line {
  width: 100%;
  height: 1.5px;
  opacity: 0.78;
  background: linear-gradient(90deg, var(--vw-pink), var(--vw-cyan), var(--vw-gold), var(--vw-pink));
  background-size: 200% 100%;
}

html[data-vw-motion="on"] #${RIBBON_ID} .vw-flow-line {
  animation: vwFlowLine 4s linear infinite;
}

html[data-vw-theme]:not([data-vw-theme="off"])[data-vw-marquee="on"]:not([data-vw-browser-hole="1"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))) [data-vw-chat-body="1"] {
  box-sizing: border-box !important;
  padding-top: 24px !important;
}

/* ==================== 9. FALLBACK TRIGGER & CONTROL PANEL ==================== */
#${TRIGGER_ID} {
  position: fixed;
  top: 84px;
  right: 16px;
  z-index: 2147483200;
  display: none;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid var(--vw-border, rgba(255, 42, 133, 0.36));
  background: var(--vw-side, #120824);
  color: #00f0ff;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  opacity: 0.78;
  transition: opacity 160ms ease, transform 160ms ease, box-shadow 160ms ease;
  -webkit-app-region: no-drag;
}

html[data-vw-theme="off"]:not([data-vw-launcher="off"]) #${TRIGGER_ID},
html[data-vw-browser-hole="1"]:not([data-vw-launcher="off"]) #${TRIGGER_ID},
html:not([data-vw-has-header="1"]):not([data-vw-launcher="off"]) #${TRIGGER_ID} {
  display: inline-flex;
}

#${TRIGGER_ID}:hover {
  opacity: 1;
  transform: translateY(-1px);
  box-shadow: 0 0 10px rgba(0, 240, 255, 0.28);
}

#${PANEL_ID} {
  position: fixed;
  top: 76px;
  right: 16px;
  width: 288px;
  z-index: 2147483300;
  display: none;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 12px;
  background: var(--vw-pop, #1c1033);
  color: #f8f2ff;
  border: 1px solid var(--vw-border, rgba(255, 42, 133, 0.36));
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.56), 0 0 14px rgba(0, 240, 255, 0.16);
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 12px;
  -webkit-app-region: no-drag;
}

#${PANEL_ID}[data-open="1"] {
  display: flex;
}

#${PANEL_ID} .vw-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
  color: #00f0ff;
}

#${PANEL_ID} .vw-preset-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

#${PANEL_ID} button.vw-btn {
  all: unset;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 5px 8px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.04);
  color: #f8f2ff;
  font-size: 12px;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease;
}

#${PANEL_ID} button.vw-btn:hover {
  background: rgba(255, 42, 133, 0.16);
  border-color: rgba(255, 42, 133, 0.5);
}

#${PANEL_ID} button.vw-btn[data-active="1"] {
  background: linear-gradient(135deg, rgba(255, 42, 133, 0.34), rgba(0, 240, 255, 0.24));
  border-color: #00f0ff;
  color: #ffffff;
  font-weight: 600;
}

#${PANEL_ID} .vw-switches {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 10px;
}

#${PANEL_ID} label.vw-chk {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  user-select: none;
  color: #d8c8f5;
}

#${PANEL_ID} input.vw-text {
  width: 100%;
  box-sizing: border-box;
  padding: 5px 8px;
  border-radius: 7px;
  border: 1px solid rgba(0, 240, 255, 0.28);
  background: rgba(9, 6, 18, 0.84);
  color: #f8f2ff;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  outline: none;
}

#${PANEL_ID} input.vw-text:focus {
  border-color: #00f0ff;
}
`;

  let observedMain = null;
  let observedHeader = null;
  let observedChatBody = null;
  let mainResizeObserver = null;
  let lastHeaderKey = '';

  function findMainElement() {
    const main = document.querySelector('main');
    if (main) {
      const r = main.getBoundingClientRect();
      if (r.width >= 180 && r.height >= 120) return main;
    }
    const input = document.querySelector('[data-testid="agent-input-box"]');
    if (input) {
      let cur = input.parentElement;
      while (cur && cur !== document.body) {
        const r = cur.getBoundingClientRect();
        if (r.width >= 320 && r.height >= 240 && r.width < window.innerWidth - 100) {
          return cur;
        }
        cur = cur.parentElement;
      }
    }
    return null;
  }

  function isValidConvHeader(el, left, width) {
    if (!(el instanceof Element)) return false;
    if (el.id && el.id.startsWith('agy-vw-')) return false;
    if (el.getAttribute('role') === 'navigation') return false;
    if (el.getAttribute('data-testid') === 'title-menu-bar') return false;
    if (el.closest('[role="navigation"]')) return false;
    if (
      el.querySelector(
        '[data-testid="app-logo-menu-trigger"], [data-testid="sidebar-toggle"], [role="navigation"], [data-testid="agent-input-box"]'
      )
    ) {
      return false;
    }
    const r = el.getBoundingClientRect();
    if (r.height < 26 || r.height > 60) return false;
    if (r.width < Math.max(240, width - 36)) return false;
    if (Math.abs(r.left - left) > 24) return false;
    if (r.top < 0 || r.bottom > 112) return false;
    const text = (el.textContent || '').trim();
    if (!text && !el.querySelector('button, [role="button"]')) return false;
    return true;
  }

  function findConversationHeader(main, left, width, mainTop) {
    if (main && main.firstElementChild) {
      const first = main.firstElementChild;
      if (isValidConvHeader(first, left, width)) return first;
      const r = first.getBoundingClientRect();
      if (r.height > 60 && first.firstElementChild && isValidConvHeader(first.firstElementChild, left, width)) {
        return first.firstElementChild;
      }
    }

    if (main) {
      if (main.previousElementSibling && isValidConvHeader(main.previousElementSibling, left, width)) {
        return main.previousElementSibling;
      }
      if (
        main.parentElement &&
        main.parentElement !== document.body &&
        main.parentElement.firstElementChild &&
        isValidConvHeader(main.parentElement.firstElementChild, left, width)
      ) {
        return main.parentElement.firstElementChild;
      }
    }

    const probeX = Math.min(window.innerWidth - 20, Math.round(left + Math.min(120, width * 0.25)));
    const probeYs = mainTop > 40 ? [mainTop + 16, mainTop - 16] : [mainTop + 16];
    for (const py of probeYs) {
      if (py <= 0 || py >= window.innerHeight) continue;
      const hits = document.elementsFromPoint(probeX, py);
      for (const hit of hits) {
        let best = null;
        let cur = hit;
        for (let depth = 0; cur && cur !== document.body && cur !== main && depth < 6; depth++) {
          if (isValidConvHeader(cur, left, width)) {
            best = cur;
          }
          cur = cur.parentElement;
        }
        if (best) return best;
      }
    }

    return null;
  }

  function layoutToMain() {
    const main = findMainElement();
    const sidebar = document.querySelector(
      'div[role="navigation"].bg-sidebar, div[role="navigation"][aria-label="Sidebar"]'
    );
    const sideRect = sidebar ? sidebar.getBoundingClientRect() : null;
    const fallbackLeft = sideRect && sideRect.width > 40 && sideRect.right < window.innerWidth - 200
      ? Math.round(sideRect.right)
      : 0;

    const mainRect = main ? main.getBoundingClientRect() : null;
    const left = mainRect ? Math.max(0, Math.round(mainRect.left)) : fallbackLeft;
    const width = mainRect
      ? Math.max(200, Math.round(mainRect.width))
      : Math.max(200, window.innerWidth - left);
    const mainTop = mainRect ? Math.max(32, Math.round(mainRect.top)) : 36;
    const mainHeight = mainRect
      ? Math.max(200, Math.round(mainRect.height))
      : Math.max(200, window.innerHeight - mainTop);

    const headerEl = findConversationHeader(main, left, width, mainTop);
    if (headerEl !== observedHeader) {
      if (observedHeader && observedHeader.isConnected) {
        observedHeader.removeAttribute('data-vw-conv-header');
      }
      observedHeader = headerEl;
    }

    if (!mainResizeObserver && typeof ResizeObserver === 'function') {
      mainResizeObserver = new ResizeObserver(() => scheduleLayout());
    }
    if (main !== observedMain) {
      observedMain = main;
    }
    if (mainResizeObserver) {
      mainResizeObserver.disconnect();
      if (observedMain && observedMain.isConnected) mainResizeObserver.observe(observedMain);
      if (observedHeader && observedHeader.isConnected) mainResizeObserver.observe(observedHeader);
    }

    const html = document.documentElement;
    if (headerEl && headerEl.isConnected) {
      if (headerEl.getAttribute('data-vw-conv-header') !== '1') {
        headerEl.setAttribute('data-vw-conv-header', '1');
      }
      if (html && html.getAttribute('data-vw-has-header') !== '1') {
        html.setAttribute('data-vw-has-header', '1');
      }
    } else if (html && html.hasAttribute('data-vw-has-header')) {
      html.removeAttribute('data-vw-has-header');
    }

    const hdrRect = headerEl && headerEl.isConnected ? headerEl.getBoundingClientRect() : null;
    const hdrLeft = hdrRect ? Math.max(0, Math.round(hdrRect.left)) : left;
    const hdrWidth = hdrRect ? Math.max(200, Math.round(hdrRect.width)) : width;
    const ribbonTop = hdrRect ? Math.round(hdrRect.bottom) : Math.max(mainTop, 68);
    lastHeaderKey = hdrRect
      ? `${Math.round(hdrRect.left)}:${Math.round(hdrRect.top)}:${Math.round(hdrRect.width)}:${Math.round(hdrRect.height)}`
      : '';

    let chatBodyEl = null;
    if (hdrRect && headerEl && main) {
      if (main.contains(headerEl)) {
        const nextEl = headerEl.nextElementSibling;
        if (nextEl && nextEl.getBoundingClientRect().height >= 120) {
          chatBodyEl = nextEl;
        }
      } else if (mainRect && Math.abs(mainRect.top - hdrRect.bottom) <= 12) {
        chatBodyEl = main;
      }
    }
    if (chatBodyEl !== observedChatBody) {
      if (observedChatBody && observedChatBody.isConnected) {
        observedChatBody.removeAttribute('data-vw-chat-body');
      }
      observedChatBody = chatBodyEl;
    }
    if (chatBodyEl && chatBodyEl.isConnected && chatBodyEl.getAttribute('data-vw-chat-body') !== '1') {
      chatBodyEl.setAttribute('data-vw-chat-body', '1');
    }

    const signBtn = document.getElementById(SIGN_BTN_ID);
    if (signBtn) {
      if (hdrRect) {
        const rightBtns = Array.from(headerEl.querySelectorAll('button, [role="button"]')).filter((btn) => {
          const br = btn.getBoundingClientRect();
          return br.width > 0 && br.height > 0 && br.left > hdrRect.left + hdrRect.width * 0.55;
        });
        const rightAnchorLeft = rightBtns.length > 0
          ? Math.min(...rightBtns.map((btn) => btn.getBoundingClientRect().left))
          : hdrRect.right - 12;
        const topPos = Math.round(hdrRect.top + (hdrRect.height - 20) / 2);
        const rightPos = Math.max(12, Math.round(window.innerWidth - rightAnchorLeft + 10));
        signBtn.style.top = `${topPos}px`;
        signBtn.style.right = `${rightPos}px`;
        signBtn.style.visibility = hdrRect.width >= 340 ? 'visible' : 'hidden';
      } else {
        signBtn.style.visibility = 'hidden';
      }
    }

    const backdrop = document.getElementById(BACKDROP_ID);
    if (backdrop) {
      backdrop.style.left = `${left}px`;
      backdrop.style.top = `${mainTop}px`;
      backdrop.style.width = `${width}px`;
      backdrop.style.height = `${mainHeight}px`;
    }

    const ribbon = document.getElementById(RIBBON_ID);
    if (ribbon) {
      ribbon.style.left = `${hdrLeft}px`;
      ribbon.style.top = `${ribbonTop}px`;
      ribbon.style.width = `${hdrWidth}px`;
    }
  }

  function applyAttributes() {
    const html = document.documentElement;
    if (!html) return;
    html.setAttribute('data-vw-theme', prefs.preset);
    html.setAttribute('data-vw-motion', prefs.motion ? 'on' : 'off');
    html.setAttribute('data-vw-grid', prefs.grid ? 'on' : 'off');
    html.setAttribute('data-vw-scan', prefs.scan ? 'on' : 'off');
    html.setAttribute('data-vw-glow', prefs.glow ? 'on' : 'off');
    html.setAttribute('data-vw-marquee', prefs.marquee ? 'on' : 'off');
    html.setAttribute('data-vw-launcher', prefs.showLauncher ? 'on' : 'off');
  }

  function syncBrowserHole() {
    const html = document.documentElement;
    if (!html) return;
    const hasHole = Boolean(
      document.querySelector('[data-browser-hole]:not([data-browser-hole="false"])')
    );
    if (hasHole) {
      html.setAttribute('data-vw-browser-hole', '1');
    } else {
      html.removeAttribute('data-vw-browser-hole');
    }
  }

  function ensureStyle() {
    if (!document.head) return;
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = THEME_CSS;
      document.head.appendChild(style);
    }
    let varsStyle = document.getElementById(VARS_STYLE_ID);
    if (!varsStyle) {
      varsStyle = document.createElement('style');
      varsStyle.id = VARS_STYLE_ID;
      document.head.appendChild(varsStyle);
    }
    let customStyle = document.getElementById(CUSTOM_STYLE_ID);
    if (!customStyle) {
      customStyle = document.createElement('style');
      customStyle.id = CUSTOM_STYLE_ID;
      document.head.appendChild(customStyle);
    }
    applyDynamicStyles();
  }

  function applyDynamicStyles() {
    const varsStyle = document.getElementById(VARS_STYLE_ID);
    if (varsStyle) {
      if (prefs.preset === 'off') {
        varsStyle.textContent = '';
      } else {
        const ov = prefs.overrides || {};
        const decls = [];
        for (const ck of ['pink', 'cyan', 'gold', 'bg', 'side']) {
          const val = sanitizeColor(ov[ck]);
          if (val) decls.push(`  --vw-${ck}: ${val} !important;`);
        }
        const sp = Number(ov.marqueeSpeed);
        if (Number.isFinite(sp) && sp >= 8 && sp <= 60) {
          decls.push(`  --vw-marquee-duration: ${Math.round(sp)}s;`);
        }
        varsStyle.textContent = decls.length
          ? `html[data-vw-theme]:not([data-vw-theme="off"]),\nhtml[data-vw-theme]:not([data-vw-theme="off"]) body.theme-dark {\n${decls.join('\n')}\n}`
          : '';
      }
    }
    const customStyle = document.getElementById(CUSTOM_STYLE_ID);
    if (customStyle) {
      const enabled = prefs.preset !== 'off' && prefs.customCssEnabled !== false;
      const nextCss = enabled ? customCssText : '';
      if (customStyle.textContent !== nextCss) {
        customStyle.textContent = nextCss;
      }
    }
  }

  function populateMarqueeSegment(segEl, text) {
    segEl.replaceChildren();
    const parts = (text || DEFAULTS.marqueeText)
      .split('✦')
      .map((s) => s.trim())
      .filter(Boolean);
    const items = parts.length > 0 ? parts : [text || 'VAPORWAVE'];
    const colors = ['var(--vw-gold)', 'var(--vw-cyan)', 'var(--vw-pink)'];
    items.forEach((item, idx) => {
      const span = document.createElement('span');
      span.style.color = colors[idx % colors.length];
      span.textContent = `✦ ${item}`;
      segEl.appendChild(span);
    });
  }

  function renderMarqueeText(ribbonEl) {
    if (!ribbonEl) return;
    const track = ribbonEl.querySelector('.vw-marquee-track');
    if (!track) return;
    const text = prefs.marqueeText || DEFAULTS.marqueeText;
    const segs = track.querySelectorAll('.vw-marquee-seg');
    if (segs.length === 2) {
      populateMarqueeSegment(segs[0], text);
      populateMarqueeSegment(segs[1], text);
    }
  }

  function ensureLayers() {
    if (!document.body) return;

    if (!document.getElementById(BACKDROP_ID)) {
      const backdrop = document.createElement('div');
      backdrop.id = BACKDROP_ID;
      const sun = document.createElement('div');
      sun.className = 'vw-sun-glow';
      const gridWrap = document.createElement('div');
      gridWrap.className = 'vw-grid-wrap';
      const gridPlane = document.createElement('div');
      gridPlane.className = 'vw-grid-plane';
      gridWrap.appendChild(gridPlane);
      backdrop.appendChild(sun);
      backdrop.appendChild(gridWrap);
      document.body.prepend(backdrop);
    }

    if (!document.getElementById(SCANLINES_ID)) {
      const scan = document.createElement('div');
      scan.id = SCANLINES_ID;
      document.body.appendChild(scan);
    }

    if (!document.getElementById(FRAME_ID)) {
      const frame = document.createElement('div');
      frame.id = FRAME_ID;
      document.body.appendChild(frame);
    }

    let ribbon = document.getElementById(RIBBON_ID);
    if (!ribbon) {
      ribbon = document.createElement('div');
      ribbon.id = RIBBON_ID;

      const marqueeStrip = document.createElement('div');
      marqueeStrip.className = 'vw-marquee-strip';
      const track = document.createElement('div');
      track.className = 'vw-marquee-track';
      const seg1 = document.createElement('div');
      seg1.className = 'vw-marquee-seg';
      const seg2 = document.createElement('div');
      seg2.className = 'vw-marquee-seg';
      seg2.setAttribute('aria-hidden', 'true');
      track.appendChild(seg1);
      track.appendChild(seg2);
      marqueeStrip.appendChild(track);

      const flowLine = document.createElement('div');
      flowLine.className = 'vw-flow-line';

      ribbon.appendChild(marqueeStrip);
      ribbon.appendChild(flowLine);
      document.body.appendChild(ribbon);
    }
    renderMarqueeText(ribbon);

    if (!document.getElementById(SIGN_BTN_ID)) {
      const signBtn = document.createElement('button');
      signBtn.id = SIGN_BTN_ID;
      signBtn.type = 'button';
      signBtn.textContent = 'VAPORWAVE';
      signBtn.title = '点击打开霓虹蒸汽波主题控制面板 (Alt+Shift+V)';
      signBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePanel();
      });
      document.body.appendChild(signBtn);
    }

    if (!document.getElementById(TRIGGER_ID)) {
      const trigger = document.createElement('button');
      trigger.id = TRIGGER_ID;
      trigger.type = 'button';
      trigger.textContent = '✦ VW';
      trigger.title = '蒸汽波主题设置 (Alt+Shift+V)';
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePanel();
      });
      document.body.appendChild(trigger);
    }

    layoutToMain();
  }

  function syncPanelControls(panel) {
    if (!panel) return;
    panel.querySelectorAll('[data-vw-preset-btn]').forEach((btn) => {
      btn.setAttribute('data-active', btn.dataset.vwPresetBtn === prefs.preset ? '1' : '0');
    });
    for (const key of ['motion', 'marquee', 'grid', 'scan', 'glow', 'showLauncher', 'customCssEnabled']) {
      const input = panel.querySelector(`[data-vw-opt="${key}"]`);
      if (input) input.checked = Boolean(prefs[key]);
    }
    const textInput = panel.querySelector('[data-vw-marquee-input]');
    if (textInput && document.activeElement !== textInput) {
      textInput.value = prefs.marqueeText;
    }
  }

  function ensurePanel() {
    if (!document.body) return null;
    let panel = document.getElementById(PANEL_ID);
    if (panel) return panel;

    panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.dataset.open = '0';

    const head = document.createElement('div');
    head.className = 'vw-panel-head';
    const title = document.createElement('span');
    title.textContent = '✦ 霓虹蒸汽波主题 (Alt+Shift+V)';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'vw-btn';
    closeBtn.textContent = '✕';
    closeBtn.style.padding = '2px 6px';
    closeBtn.addEventListener('click', () => {
      panel.dataset.open = '0';
    });
    head.appendChild(title);
    head.appendChild(closeBtn);
    panel.appendChild(head);

    const presetGrid = document.createElement('div');
    presetGrid.className = 'vw-preset-grid';
    const presetItems = [
      ['sunset', "Sunset '84"],
      ['miami', 'Miami Vice'],
      ['outrun', 'Outrun 护眼'],
      ['off', '关闭原版'],
    ];
    for (const [id, label] of presetItems) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vw-btn';
      btn.dataset.vwPresetBtn = id;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        prefs.preset = id;
        savePrefs();
        applyAttributes();
        applyDynamicStyles();
        syncPanelControls(panel);
      });
      presetGrid.appendChild(btn);
    }
    panel.appendChild(presetGrid);

    const switches = document.createElement('div');
    switches.className = 'vw-switches';
    const switchItems = [
      ['motion', '流光轮转'],
      ['marquee', '顶栏灯牌'],
      ['grid', '透视网格'],
      ['scan', 'CRT 扫描线'],
      ['glow', '霓虹辉光'],
      ['showLauncher', '原版兜底按钮'],
      ['customCssEnabled', '自定义 CSS'],
    ];
    for (const [key, label] of switchItems) {
      const lbl = document.createElement('label');
      lbl.className = 'vw-chk';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.dataset.vwOpt = key;
      chk.style.accentColor = '#ff2a85';
      chk.addEventListener('change', () => {
        prefs[key] = chk.checked;
        savePrefs();
        applyAttributes();
        applyDynamicStyles();
      });
      const txt = document.createElement('span');
      txt.textContent = label;
      lbl.appendChild(chk);
      lbl.appendChild(txt);
      switches.appendChild(lbl);
    }
    panel.appendChild(switches);

    const marqueeRow = document.createElement('div');
    marqueeRow.style.display = 'flex';
    marqueeRow.style.flexDirection = 'column';
    marqueeRow.style.gap = '4px';

    const marqueeLabelRow = document.createElement('div');
    marqueeLabelRow.style.display = 'flex';
    marqueeLabelRow.style.justifyContent = 'space-between';
    marqueeLabelRow.style.alignItems = 'center';
    const marqueeLabel = document.createElement('span');
    marqueeLabel.style.color = '#c2b0e0';
    marqueeLabel.textContent = '灯牌文字（可用 ✦ 分段配色）：';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'vw-btn';
    resetBtn.textContent = '重置默认';
    resetBtn.style.padding = '2px 6px';
    resetBtn.style.fontSize = '11px';
    resetBtn.addEventListener('click', () => {
      prefs = cloneDefaults();
      savePrefs();
      applyAttributes();
      applyDynamicStyles();
      renderMarqueeText(document.getElementById(RIBBON_ID));
      syncPanelControls(panel);
    });
    marqueeLabelRow.appendChild(marqueeLabel);
    marqueeLabelRow.appendChild(resetBtn);

    const textInput = document.createElement('input');
    textInput.type = 'text';
    textInput.className = 'vw-text';
    textInput.maxLength = 140;
    textInput.dataset.vwMarqueeInput = '1';
    textInput.addEventListener('input', () => {
      const val = textInput.value.trim();
      prefs.marqueeText = val || DEFAULTS.marqueeText;
      savePrefs();
      renderMarqueeText(document.getElementById(RIBBON_ID));
    });

    marqueeRow.appendChild(marqueeLabelRow);
    marqueeRow.appendChild(textInput);
    panel.appendChild(marqueeRow);

    const studioTip = document.createElement('div');
    studioTip.style.fontSize = '11px';
    studioTip.style.color = '#9eb9d9';
    studioTip.textContent = '完整调色台与自定义 CSS 编辑器：左侧栏 → Vaporwave 主题工坊';
    panel.appendChild(studioTip);

    document.body.appendChild(panel);
    syncPanelControls(panel);
    return panel;
  }

  function togglePanel(forceOpen) {
    const panel = ensurePanel();
    if (!panel) return;
    const ribbon = document.getElementById(RIBBON_ID);
    const signBtn = document.getElementById(SIGN_BTN_ID);
    if (ribbon && ribbon.offsetHeight > 0) {
      const rRect = ribbon.getBoundingClientRect();
      panel.style.top = `${Math.round(rRect.bottom + 8)}px`;
      panel.style.right = `${Math.max(12, Math.round(window.innerWidth - rRect.right + 12))}px`;
    } else if (signBtn && signBtn.offsetParent !== null) {
      const sRect = signBtn.getBoundingClientRect();
      panel.style.top = `${Math.round(sRect.bottom + 8)}px`;
      panel.style.right = `${Math.max(12, Math.round(window.innerWidth - sRect.right))}px`;
    } else {
      panel.style.top = '76px';
      panel.style.right = '16px';
    }
    const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : panel.dataset.open !== '1';
    panel.dataset.open = nextOpen ? '1' : '0';
    if (nextOpen) syncPanelControls(panel);
  }

  let layoutRaf = 0;
  function scheduleLayout() {
    if (layoutRaf) return;
    layoutRaf = requestAnimationFrame(() => {
      layoutRaf = 0;
      syncBrowserHole();
      ensureStyle();
      ensureLayers();
    });
  }

  function applyRemoteState(payload, allowMigrate = false) {
    if (!payload || typeof payload !== 'object') return;
    if (allowMigrate && !payload.hasDiskPrefs && ipcRenderer) {
      let hasLocal = false;
      try {
        hasLocal = Boolean(localStorage.getItem(STORAGE_KEY));
      } catch {
        hasLocal = false;
      }
      if (hasLocal) {
        if (typeof payload.customCss === 'string') customCssText = payload.customCss;
        savePrefs(true);
        applyDynamicStyles();
        return;
      }
    }
    if (payload.prefs && typeof payload.prefs === 'object') {
      prefs = sanitizePrefs(payload.prefs);
      savePrefs(false);
    }
    if (typeof payload.customCss === 'string') {
      customCssText = payload.customCss;
    }
    applyAttributes();
    ensureStyle();
    renderMarqueeText(document.getElementById(RIBBON_ID));
    const panel = document.getElementById(PANEL_ID);
    if (panel) syncPanelControls(panel);
    scheduleLayout();
  }

  function init() {
    applyAttributes();
    ensureStyle();
    ensureLayers();
    syncBrowserHole();
    if (ipcRenderer) {
      ipcRenderer.on('agy-vaporwave:state-updated', (_, payload) => {
        applyRemoteState(payload, false);
      });
      ipcRenderer
        .invoke('agy-vaporwave:get-state')
        .then((payload) => applyRemoteState(payload, true))
        .catch(() => {});
    }
    setTimeout(scheduleLayout, 350);
    setTimeout(scheduleLayout, 1200);
  }

  applyAttributes();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.addEventListener('focus', scheduleLayout);
  window.addEventListener('resize', scheduleLayout);
  window.addEventListener('popstate', scheduleLayout);
  window.addEventListener('hashchange', scheduleLayout);
  setInterval(() => {
    const holeNow = Boolean(
      document.querySelector('[data-browser-hole]:not([data-browser-hole="false"])')
    );
    const holeAttr = document.documentElement?.getAttribute('data-vw-browser-hole') === '1';
    if (holeNow !== holeAttr || !observedMain?.isConnected || !observedHeader?.isConnected) {
      scheduleLayout();
      return;
    }
    const r = observedHeader.getBoundingClientRect();
    const key = `${Math.round(r.left)}:${Math.round(r.top)}:${Math.round(r.width)}:${Math.round(r.height)}`;
    if (key !== lastHeaderKey) {
      scheduleLayout();
    }
  }, 1500);

  document.addEventListener('click', (e) => {
    const panel = document.getElementById(PANEL_ID);
    const trigger = document.getElementById(TRIGGER_ID);
    const signBtn = document.getElementById(SIGN_BTN_ID);
    if (
      panel &&
      panel.dataset.open === '1' &&
      e.target instanceof Node &&
      !panel.contains(e.target) &&
      (!trigger || !trigger.contains(e.target)) &&
      (!signBtn || !signBtn.contains(e.target))
    ) {
      panel.dataset.open = '0';
    }
    scheduleLayout();
  });

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyV') {
        e.preventDefault();
        e.stopPropagation();
        togglePanel();
      } else if (e.key === 'Escape') {
        const panel = document.getElementById(PANEL_ID);
        if (panel && panel.dataset.open === '1') {
          panel.dataset.open = '0';
        }
      }
    },
    true
  );
})();
// AGY_VAPORWAVE_THEME_V1_END
