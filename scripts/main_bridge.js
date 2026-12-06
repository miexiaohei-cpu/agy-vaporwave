// AGY_VAPORWAVE_MAIN_V1_START
;(() => {
  try {
    const electron = require('electron');
    const ipcMain = electron && electron.ipcMain;
    const BrowserWindow = electron && electron.BrowserWindow;
    if (!ipcMain || globalThis.__AGY_VAPORWAVE_MAIN_BRIDGE_V1__) return;
    globalThis.__AGY_VAPORWAVE_MAIN_BRIDGE_V1__ = true;

    const fs = require('fs');
    const os = require('os');
    const path = require('path');

    const VALID_PRESETS = new Set(['sunset', 'miami', 'outrun', 'off']);
    const SAFE_COLOR_RE = /^(#[0-9a-f]{3,8}|rgba?\([^;{}<>]{1,64}\)|hsla?\([^;{}<>]{1,64}\))$/i;
    const DEFAULT_PREFS = {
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

    function getDataDir() {
      const envDir = (process.env.ANTIGRAVITY_CONFIG_DIR || '').trim();
      const root = envDir ? path.resolve(envDir) : path.join(os.homedir(), '.gemini', 'config');
      return path.join(root, 'agy-vaporwave');
    }

    function sanitizeColor(val) {
      if (typeof val !== 'string') return '';
      const trimmed = val.trim();
      return trimmed && SAFE_COLOR_RE.test(trimmed) ? trimmed : '';
    }

    function sanitizePrefs(raw) {
      const next = {
        ...DEFAULT_PREFS,
        overrides: { ...DEFAULT_PREFS.overrides },
      };
      if (!raw || typeof raw !== 'object') return next;
      if (typeof raw.preset === 'string' && VALID_PRESETS.has(raw.preset)) {
        next.preset = raw.preset;
      }
      for (const k of ['motion', 'grid', 'scan', 'glow', 'marquee', 'showLauncher', 'customCssEnabled']) {
        if (typeof raw[k] === 'boolean') next[k] = raw[k];
      }
      if (typeof raw.marqueeText === 'string' && raw.marqueeText.trim()) {
        next.marqueeText = raw.marqueeText.trim().slice(0, 140);
      }
      if (raw.overrides && typeof raw.overrides === 'object') {
        for (const ck of ['pink', 'cyan', 'gold', 'bg', 'side']) {
          next.overrides[ck] = sanitizeColor(raw.overrides[ck]);
        }
        const sp = Number(raw.overrides.marqueeSpeed);
        if (Number.isFinite(sp)) {
          next.overrides.marqueeSpeed = Math.max(8, Math.min(60, Math.round(sp)));
        }
      }
      return next;
    }

    function atomicWrite(filePath, content) {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, content, 'utf8');
      fs.renameSync(tmp, filePath);
    }

    function readState() {
      const dataDir = getDataDir();
      const prefsPath = path.join(dataDir, 'prefs.json');
      const customCssPath = path.join(dataDir, 'custom.css');
      const hasDiskPrefs = fs.existsSync(prefsPath);
      let prefs = sanitizePrefs(null);
      if (hasDiskPrefs) {
        try {
          prefs = sanitizePrefs(JSON.parse(fs.readFileSync(prefsPath, 'utf8')));
        } catch {
          prefs = sanitizePrefs(null);
        }
      }
      let customCss = '';
      if (fs.existsSync(customCssPath)) {
        try {
          customCss = fs.readFileSync(customCssPath, 'utf8');
        } catch {
          customCss = '';
        }
      }
      return {
        hasDiskPrefs,
        prefs,
        customCss,
        paths: { dataDir, prefsPath, customCssPath },
      };
    }

    function broadcastState() {
      if (!BrowserWindow || typeof BrowserWindow.getAllWindows !== 'function') return;
      const state = readState();
      for (const win of BrowserWindow.getAllWindows()) {
        try {
          if (win && !win.isDestroyed() && win.webContents && !win.webContents.isDestroyed()) {
            win.webContents.send('agy-vaporwave:state-updated', state);
          }
        } catch {
          // Ignore closing window errors
        }
      }
    }

    ipcMain.handle('agy-vaporwave:get-state', () => {
      try {
        return readState();
      } catch {
        return {
          hasDiskPrefs: false,
          prefs: sanitizePrefs(null),
          customCss: '',
          paths: null,
        };
      }
    });

    ipcMain.handle('agy-vaporwave:save-prefs', (_, rawPrefs) => {
      try {
        const clean = sanitizePrefs(rawPrefs);
        const prefsPath = path.join(getDataDir(), 'prefs.json');
        atomicWrite(prefsPath, JSON.stringify(clean, null, 2) + '\n');
        broadcastState();
        return readState();
      } catch {
        return null;
      }
    });

    ipcMain.handle('agy-vaporwave:save-custom-css', (_, cssText) => {
      try {
        if (typeof cssText !== 'string') return null;
        const customCssPath = path.join(getDataDir(), 'custom.css');
        atomicWrite(customCssPath, cssText);
        broadcastState();
        return readState();
      } catch {
        return null;
      }
    });

    const dataDir = getDataDir();
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      let watchTimer = null;
      fs.watch(dataDir, { persistent: false }, (_, filename) => {
        if (filename && filename.endsWith('.tmp')) return;
        clearTimeout(watchTimer);
        watchTimer = setTimeout(() => {
          broadcastState();
        }, 120);
        watchTimer.unref?.();
      });
    } catch {
      // Ignore watch setup errors on restricted environments
    }
  } catch {
    // Keep main process resilient if bridge initialization fails
  }
})();
// AGY_VAPORWAVE_MAIN_V1_END
