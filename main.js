// Florytm для Windows и Mac: окно программы app.florytm.pl без браузера.
const { app, BrowserWindow, WebContentsView, shell, Menu, session } = require('electron');
const path = require('path');
const fs = require('fs');

const PROD_URL = 'https://app.florytm.pl/';
const TEST_URL = 'https://staging.florytm.pages.dev/';
const ALLOWED_HOSTS = ['app.florytm.pl', 'florytm.pl', 'staging.florytm.pages.dev'];
// Обновления оболочки: GitHub Releases публичного репозитория florytm-pl/florytm-desktop.
const UPDATE_URL = 'https://github.com/florytm-pl/florytm-desktop/releases/latest/download/';
const BAR = 32; // высота светлой полосы окна
const IS_MAC = process.platform === 'darwin';

let APP_URL = process.env.FLORYTM_URL || PROD_URL;

// Одна копия программы: второй запуск просто показывает уже открытое окно.
if (!app.requestSingleInstanceLock()) app.quit();

let win, view;
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function loadState() { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return {}; } }
function writeState(s) { try { fs.writeFileSync(stateFile(), JSON.stringify(s)); } catch { /* не критично */ } }
function saveState() {
  if (!win) return;
  writeState({ ...loadState(), bounds: win.getNormalBounds(), maximized: win.isMaximized(), fullscreen: win.isFullScreen() });
}

function isAllowed(url) { try { return ALLOWED_HOSTS.includes(new URL(url).hostname); } catch { return false; } }

// Программа занимает всё окно под светлой полосой; на весь экран (F11) — полосы нет.
function layout() {
  if (!win || !view) return;
  const { width, height } = win.getContentBounds();
  const top = win.isFullScreen() ? 0 : BAR;
  view.setBounds({ x: 0, y: top, width, height: Math.max(0, height - top) });
}

function showOffline() {
  view.webContents.loadFile(path.join(__dirname, 'offline.html'), { query: { url: APP_URL } });
}

function toast(text) {
  view.webContents.executeJavaScript(`(()=>{const d=document.createElement('div');d.textContent=${JSON.stringify(text)};
    d.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#111827;color:#fff;padding:12px 18px;border-radius:12px;font:14px Segoe UI,Arial;z-index:2147483647;box-shadow:0 6px 24px rgba(0,0,0,.25)';
    document.body.appendChild(d);setTimeout(()=>d.remove(),5000);})()`).catch(() => {});
}

function createWindow() {
  const st = loadState();
  if (!process.env.FLORYTM_URL && st.test) APP_URL = TEST_URL;
  app.setLoginItemSettings({ openAtLogin: !!st.autostart });

  win = new BrowserWindow({
    title: 'Florytm',
    icon: path.join(__dirname, 'build', 'icon.png'),
    width: st.bounds?.width || 1366,
    height: st.bounds?.height || 820,
    x: st.bounds?.x, y: st.bounds?.y,
    minWidth: 900, minHeight: 600,
    backgroundColor: '#ffffff',
    show: false,
    titleBarStyle: IS_MAC ? 'hiddenInset' : 'hidden',
    titleBarOverlay: IS_MAC ? undefined : { color: '#ffffff', symbolColor: '#334155', height: BAR },
    trafficLightPosition: IS_MAC ? { x: 12, y: 10 } : undefined,
    webPreferences: { contextIsolation: true, sandbox: true }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'titlebar.html'), { query: { mac: IS_MAC ? '1' : '0' } });

  view = new WebContentsView({ webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false } });
  view.setBackgroundColor('#f8fafc');
  win.contentView.addChildView(view);
  const wc = view.webContents;

  // Программа видна в админке как «Florytm Desktop» с номером версии.
  wc.setUserAgent(`${wc.getUserAgent()} FlorytmDesktop/${app.getVersion()}`);

  if (st.maximized !== false) win.maximize();
  if (st.fullscreen) win.setFullScreen(true);
  win.once('ready-to-show', () => { layout(); win.show(); wc.focus(); });

  wc.loadURL(APP_URL);
  wc.on('page-title-updated', (_e, t) => win.setTitle(t && !t.startsWith('Florytm') ? `Florytm — ${t}` : 'Florytm'));

  // Нет интернета или сервер не ответил — понятный экран с кнопкой «Повторить».
  wc.on('did-fail-load', (_e, code, _desc, url, isMain) => {
    if (isMain && code !== -3 && !url.startsWith('file:')) showOffline();
  });

  // Ссылки на другие сайты (карта, GitHub, Supabase…) открываются в обычном браузере.
  wc.setWindowOpenHandler(({ url }) => {
    if (isAllowed(url)) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });
  wc.on('will-navigate', (e, url) => {
    if (!isAllowed(url) && !url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); }
  });

  wc.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    const k = input.key, c = input.control || input.meta;
    if (k === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (k === 'F5' || (c && !input.shift && k.toLowerCase() === 'r')) { wc.reload(); e.preventDefault(); }
    else if (c && (k === '=' || k === '+')) { wc.setZoomLevel(wc.getZoomLevel() + 0.5); e.preventDefault(); }
    else if (c && k === '-') { wc.setZoomLevel(wc.getZoomLevel() - 0.5); e.preventDefault(); }
    else if (c && k === '0') { wc.setZoomLevel(0); e.preventDefault(); }
    // Ctrl+Shift+T — переключить рабочую / тестовую версию (для владельца).
    else if (c && input.shift && k.toLowerCase() === 't') {
      const s = loadState(); s.test = !s.test; writeState(s);
      APP_URL = s.test ? TEST_URL : PROD_URL; wc.loadURL(APP_URL); e.preventDefault();
    }
    // Ctrl+Shift+A — запускать Florytm вместе с компьютером (вкл./выкл.).
    else if (c && input.shift && k.toLowerCase() === 'a') {
      const s = loadState(); s.autostart = !s.autostart; writeState(s);
      app.setLoginItemSettings({ openAtLogin: s.autostart });
      toast(s.autostart ? 'Florytm будет запускаться вместе с компьютером' : 'Автозапуск Florytm выключен');
      e.preventDefault();
    }
    // Ctrl+Shift+U — проверить обновление программы сейчас.
    else if (c && input.shift && k.toLowerCase() === 'u') { checkUpdates(true); e.preventDefault(); }
  });

  ['resize', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen'].forEach(ev => win.on(ev, () => { layout(); saveState(); }));
  win.on('move', saveState);
  win.on('close', saveState);
}

// ---------- Автообновление оболочки (только Windows) ----------
let updater = null, updateReady = false;
function setupUpdater() {
  if (process.platform !== 'win32' || !app.isPackaged) return;
  try {
    const { autoUpdater } = require('electron-updater');
    updater = autoUpdater;
    updater.setFeedURL({ provider: 'generic', url: UPDATE_URL });
    updater.autoDownload = true;
    updater.autoInstallOnAppQuit = true; // ставится тихо, когда программу закрывают
    updater.on('update-downloaded', (info) => {
      updateReady = true;
      toast(`Загружено обновление Florytm ${info.version}. Оно установится при следующем закрытии программы.`);
    });
    updater.on('error', () => { /* нет связи или ещё нет выпусков — не мешаем работе */ });
    setTimeout(() => checkUpdates(false), 15000);
    setInterval(() => checkUpdates(false), 4 * 60 * 60 * 1000);
  } catch { updater = null; }
}
function checkUpdates(manual) {
  if (!updater) { if (manual) toast('Автообновление работает в установленной программе для Windows'); return; }
  if (updateReady) { if (manual) toast('Обновление уже загружено — закройте и откройте Florytm'); return; }
  updater.checkForUpdates()
    .then(r => { if (manual && (!r || !r.isUpdateAvailable)) toast(`У вас последняя версия Florytm ${app.getVersion()}`); })
    .catch(() => { if (manual) toast('Не удалось проверить обновления — нет связи'); });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  // Разрешаем программе только уведомления и буфер обмена; камеру/микрофон/геолокацию — нет.
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => {
    cb(['notifications', 'clipboard-read', 'clipboard-sanitized-write', 'fullscreen'].includes(perm));
  });
  createWindow();
  setupUpdater();
});

app.on('window-all-closed', () => app.quit());
