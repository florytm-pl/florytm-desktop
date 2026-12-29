// Florytm для Windows и Mac: окно программы app.florytm.pl без браузера.
const { app, BrowserWindow, WebContentsView, shell, Menu, session, dialog, ipcMain, net, powerMonitor } = require('electron');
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
// Тестовая версия (Ctrl+Shift+T) — только для разработчика: запуск с ключом --dev или FLORYTM_DEV=1.
// У клиентов программа всегда открывает рабочую версию (тестовая работает с той же базой данных).
const DEV = process.argv.includes('--dev') || process.env.FLORYTM_DEV === '1';
// Удалённая помощь: RustDesk QuickSupport — клиент запускает и диктует свой ID поддержке.
const HELP_URL = 'https://rustdesk.com/download';

// Язык сообщений окна — тот, что выбран в программе (запоминается), иначе польский.
const TXT = {
  pl: { autoOn: 'Florytm będzie uruchamiać się razem z komputerem', autoOff: 'Autostart Florytm wyłączony',
    upd: v => `Pobrano aktualizację Florytm ${v}. Zainstaluje się przy następnym zamknięciu programu.`,
    updWin: 'Automatyczna aktualizacja działa w zainstalowanym programie dla Windows',
    updReady: 'Aktualizacja już pobrana — zamknij i otwórz Florytm ponownie', latest: v => `Masz najnowszą wersję Florytm ${v}`,
    noNet: 'Nie udało się sprawdzić aktualizacji — brak połączenia', dl: v => `Pobieram Florytm ${v}…`, again: 'Wczytuję Florytm od nowa…',
    noDl: 'Nie udało się pobrać aktualizacji. Pobierz instalator ze strony florytm.pl',
    keep: 'Brak połączenia z serwerem. Zapisana kopia programu została — można pracować dalej.',
    lose: 'Zamknąć Florytm? Niezapisane dane przepadną.', stay: 'Zostań', leave: 'Zamknij bez zapisu', test: 'Wersja testowa Florytm', prod: 'Wersja produkcyjna Florytm',
    help: 'Otwieram stronę RustDesk: pobierz i uruchom program, a potem podaj wsparciu Florytm swój ID.',
    noPort: 'Nie widzę drukarki fiskalnej na USB/COM. Sprawdź, czy Posnet jest włączony i podłączony kablem (i czy jest sterownik USB).',
    pickOther: 'Wybierz port drukarki (paragonów / etykiet)', noPortOther: 'Nie widzę drukarki na USB/COM/Bluetooth. Sprawdź, czy jest włączona i widoczna w Windows jako port COM.',
    pick: 'Wybierz port drukarki fiskalnej Posnet', ok: 'Połącz', cancel: 'Anuluj' },
  uk: { autoOn: 'Florytm запускатиметься разом із комп’ютером', autoOff: 'Автозапуск Florytm вимкнено',
    upd: v => `Завантажено оновлення Florytm ${v}. Воно встановиться під час наступного закриття програми.`,
    updWin: 'Автооновлення працює у встановленій програмі для Windows',
    updReady: 'Оновлення вже завантажено — закрийте й відкрийте Florytm', latest: v => `У вас остання версія Florytm ${v}`,
    noNet: 'Не вдалося перевірити оновлення — немає зв’язку', dl: v => `Завантажується Florytm ${v}…`, again: 'Florytm завантажується заново…',
    noDl: 'Не вдалося завантажити оновлення. Завантажте інсталятор із сайту florytm.pl',
    keep: 'Немає зв’язку із сервером. Збережена копія програми залишилася — можна працювати далі.',
    lose: 'Закрити Florytm? Незбережене пропаде.', stay: 'Залишитися', leave: 'Закрити без збереження', test: 'Тестова версія Florytm', prod: 'Робоча версія Florytm',
    help: 'Відкриваю сторінку RustDesk: завантажте й запустіть програму, потім продиктуйте підтримці Florytm свій ID.',
    noPort: 'Не бачу фіскального принтера на USB/COM. Перевірте, що Posnet увімкнений і підключений кабелем (і встановлено драйвер USB).',
    pickOther: 'Виберіть порт принтера (чекового / етикеток)', noPortOther: 'Не бачу принтера на USB/COM/Bluetooth. Перевірте, що він увімкнений і видно у Windows як COM-порт.',
    pick: 'Виберіть порт фіскального принтера Posnet', ok: 'Підключити', cancel: 'Скасувати' },
  en: { autoOn: 'Florytm will start together with the computer', autoOff: 'Florytm autostart turned off',
    upd: v => `Florytm update ${v} downloaded. It will be installed the next time the program is closed.`,
    updWin: 'Automatic updates work in the installed Windows program',
    updReady: 'The update is already downloaded — close and reopen Florytm', latest: v => `You have the latest Florytm version ${v}`,
    noNet: 'Could not check for updates — no connection', dl: v => `Downloading Florytm ${v}…`, again: 'Loading Florytm again…',
    noDl: 'The update could not be downloaded. Download the installer from florytm.pl',
    keep: 'No connection to the server. The saved copy of the program was kept — you can go on working.',
    lose: 'Close Florytm? Unsaved changes will be lost.', stay: 'Stay', leave: 'Close without saving', test: 'Florytm test version', prod: 'Florytm production version',
    help: 'Opening the RustDesk page: download and run the program, then tell Florytm support your ID.',
    noPort: 'No fiscal printer found on USB/COM. Check that the Posnet is on and connected by cable (and the USB driver is installed).',
    pickOther: 'Choose the printer port (receipt / label printer)', noPortOther: 'No printer found on USB/COM/Bluetooth. Check that it is on and visible in Windows as a COM port.',
    pick: 'Choose the Posnet fiscal printer port', ok: 'Connect', cancel: 'Cancel' },
  ru: { autoOn: 'Florytm будет запускаться вместе с компьютером', autoOff: 'Автозапуск Florytm выключен',
    upd: v => `Загружено обновление Florytm ${v}. Оно установится при следующем закрытии программы.`,
    updWin: 'Автообновление работает в установленной программе для Windows',
    updReady: 'Обновление уже загружено — закройте и откройте Florytm', latest: v => `У вас последняя версия Florytm ${v}`,
    noNet: 'Не удалось проверить обновления — нет связи', dl: v => `Скачивается Florytm ${v}…`, again: 'Florytm загружается заново…',
    noDl: 'Не удалось скачать обновление. Скачайте установщик с сайта florytm.pl',
    keep: 'Нет связи с сервером. Сохранённая копия программы осталась — можно работать дальше.',
    lose: 'Закрыть Florytm? Несохранённое пропадёт.', stay: 'Остаться', leave: 'Закрыть без сохранения', test: 'Тестовая версия Florytm', prod: 'Рабочая версия Florytm',
    help: 'Открываю страницу RustDesk: скачайте и запустите программу, потом продиктуйте поддержке Florytm свой ID.',
    noPort: 'Не вижу фискального принтера на USB/COM. Проверьте, что Posnet включён и подключён кабелем (и установлен драйвер USB).',
    pickOther: 'Выберите порт принтера (чекового / этикеток)', noPortOther: 'Не вижу принтера на USB/COM/Bluetooth. Проверьте, что он включён и виден в Windows как COM-порт.',
    pick: 'Выберите порт фискального принтера Posnet', ok: 'Подключить', cancel: 'Отмена' },
};
const T = () => TXT[loadState().lang] || TXT.pl;

// Одна копия программы: второй запуск просто показывает уже открытое окно.
if (!app.requestSingleInstanceLock()) app.quit();

let win, view;
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function loadState() { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return {}; } }
function writeState(s) { try { fs.writeFileSync(stateFile(), JSON.stringify(s)); } catch { /* не критично */ } }
function saveState() {
  if (!win || win.isMinimized()) return;
  writeState({ ...loadState(), bounds: win.getNormalBounds(), maximized: win.isMaximized(), fullscreen: win.isFullScreen() });
}

function isAllowed(url) { try { return ALLOWED_HOSTS.includes(new URL(url).hostname); } catch { return false; } }

// Масштаб экранов на этом компьютере: по умолчанию 100% (как у других программ Windows);
// свой (70–150%) выбирается в программе (Настройки → Кассы и устройства → «Этот компьютер») или Ctrl +/−, Ctrl+0 — снова 100%.
function zoomFor() { const z = loadState().zoom; return typeof z === 'number' && z >= 0.7 && z <= 1.5 ? z : 1; }
function applyZoom() {
  if (!view) return;
  const wc = view.webContents, f = zoomFor();
  if (Math.abs(wc.getZoomFactor() - f) > 0.005) wc.setZoomFactor(f);
}

// Программа занимает всё окно под светлой полосой; на весь экран (F11) — полосы нет.
function layout() {
  if (!win || !view) return;
  const { width, height } = win.getContentBounds();
  const top = win.isFullScreen() ? 0 : BAR;
  view.setBounds({ x: 0, y: top, width, height: Math.max(0, height - top) });
  applyZoom();
}

// Начисто: выбросить сохранённую копию программы (служебный файл и его кэш, кэш браузера) и загрузить заново.
// Вход, язык и настройки (localStorage) остаются. Нужна, когда после обновления окно открыло неполную старую копию.
// 1.0.10: только когда сервер отвечает и отдаёт саму программу: без интернета копию выбросили бы, а загрузить новую неоткуда —
// касса не открылась бы до возвращения связи.
let hardTimes = [];
async function canLoad() {
  try {
    const get = (u, ms) => net.fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(ms) });
    const r = await get(APP_URL, 8000); if (!r.ok) return false;
    const js = (await r.text()).match(/<script[^>]+src="([^"]+)"/); if (!js) return false;
    const f = await get(new URL(js[1], APP_URL).href, 20000); if (!f.ok) return false;
    await f.arrayBuffer(); return true;   // программа доходит целиком, а не только первая страница
  } catch { return false; }
}
async function hardReload(why) {
  if (!view) return;
  const wc = view.webContents;
  const slow = why === 'keys' && setTimeout(() => { if (!wc.isDestroyed()) toast(T().again); }, 1000);
  const can = await canLoad();
  if (slow) clearTimeout(slow);
  if (!can) {
    if (wc.isDestroyed()) return;
    if (why === 'keys') toast(T().keep); else wc.reload();
    return;
  }
  if (wc.isDestroyed()) return;
  try {
    await wc.session.clearStorageData({ storages: ['serviceworkers', 'cachestorage'] });
    await wc.session.clearCache();
  } catch { /* перезагрузим и так */ }
  wc.loadURL(APP_URL);
}

function showOffline() {
  view.webContents.loadFile(path.join(__dirname, 'offline.html'), { query: { url: APP_URL, lang: loadState().lang || 'pl' } });
}

function toast(text) {
  view.webContents.executeJavaScript(`(()=>{const d=document.createElement('div');d.textContent=${JSON.stringify(text)};
    d.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#111827;color:#fff;padding:12px 18px;border-radius:12px;font:14px Segoe UI,Arial;z-index:2147483647;box-shadow:0 6px 24px rgba(0,0,0,.25)';
    document.body.appendChild(d);setTimeout(()=>d.remove(),5000);})()`).catch(() => {});
}

function createWindow() {
  const st = loadState();
  if (!process.env.FLORYTM_URL && st.test && DEV) APP_URL = TEST_URL;
  // Автозапуск вместе с компьютером — по умолчанию включён; выключается в программе (Настройки → Кассы и устройства).
  app.setLoginItemSettings({ openAtLogin: st.autostart !== false });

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

  view = new WebContentsView({ webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false, preload: path.join(__dirname, 'preload.js') } });
  view.setBackgroundColor('#f8fafc');
  win.contentView.addChildView(view);
  const wc = view.webContents;

  // Программа видна в админке как «Florytm Desktop» с номером версии.
  wc.setUserAgent(`${wc.getUserAgent()} FlorytmDesktop/${app.getVersion()}`);

  if (st.maximized !== false) win.maximize();
  // На весь экран по умолчанию (касса на моноблоке). F11 — окно / весь экран, выбор запоминается.
  if (st.fullscreen !== false) win.setFullScreen(true);
  win.once('ready-to-show', () => { layout(); win.show(); wc.focus(); });

  wc.loadURL(APP_URL);
  // Запоминаем язык, выбранный в программе, — на нём экран «Нет связи» и сообщения окна.
  wc.on('did-finish-load', () => {
    applyZoom();
    if (!isAllowed(wc.getURL())) return;
    wc.executeJavaScript("localStorage.getItem('florytm-lang')").then(l => {
      if (['pl', 'uk', 'en', 'ru'].includes(l) && loadState().lang !== l) writeState({ ...loadState(), lang: l });
    }).catch(() => {});
  });
  // Пустое окно через 15 с после загрузки (страница не нарисовалась) — начисто, не больше 3 раз за 5 минут.
  wc.on('did-finish-load', () => {
    const url = wc.getURL();
    if (!isAllowed(url)) return;
    setTimeout(() => {
      if (wc.isDestroyed() || wc.getURL() !== url) return;
      wc.executeJavaScript("(function(){var r=document.getElementById('root');return !!r && r.children.length===0})()").then(empty => {
        if (!empty) return;
        const now = Date.now(); hardTimes = hardTimes.filter(t => now - t < 300000);
        if (hardTimes.length >= 3) return;
        hardTimes.push(now); hardReload('blank');
      }).catch(() => {});
    }, 15000);
  });
  // Страница упала (процесс окна завершился) — загрузить заново.
  wc.on('render-process-gone', (_e, d) => { if (d && d.reason !== 'clean-exit') setTimeout(() => { if (!wc.isDestroyed()) wc.reload(); }, 1000); });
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
    lastInput = Date.now();
    if (input.type !== 'keyDown') return;
    const k = input.key, c = input.control || input.meta;
    // Буква сочетания: при русской и украинской раскладке клавиша R даёт «к» — тогда берём саму клавишу (1.0.10)
    const L = /^[a-z]$/i.test(k) ? k.toLowerCase() : /^Key[A-Z]$/.test(input.code || '') ? input.code[3].toLowerCase() : '';
    if (k === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    // Ctrl+Shift+R или Ctrl+F5 — начисто (без сохранённой копии программы)
    else if ((c && input.shift && L === 'r') || (c && k === 'F5')) { hardReload('keys'); e.preventDefault(); }
    else if (k === 'F5' || (c && !input.shift && L === 'r')) { wc.reload(); e.preventDefault(); }
    else if (c && (k === '=' || k === '+')) { setZoom(Math.min(1.5, Math.round((wc.getZoomFactor() + 0.1) * 10) / 10)); e.preventDefault(); }
    else if (c && k === '-') { setZoom(Math.max(0.7, Math.round((wc.getZoomFactor() - 0.1) * 10) / 10)); e.preventDefault(); }
    else if (c && k === '0') { setZoom(null); e.preventDefault(); }
    // Ctrl+Shift+T — рабочая / тестовая версия: только у разработчика (запуск с --dev).
    else if (DEV && c && input.shift && L === 't') {
      const s = loadState(); s.test = !s.test; writeState(s);
      APP_URL = s.test ? TEST_URL : PROD_URL; wc.loadURL(APP_URL); toast(s.test ? T().test : T().prod); e.preventDefault();
    }
    // F1 или Ctrl+Shift+H — удалённая помощь (RustDesk).
    else if (k === 'F1' || (c && input.shift && L === 'h')) { remoteHelp(); e.preventDefault(); }
    // Ctrl+Shift+A — запускать Florytm вместе с компьютером (вкл./выкл.).
    else if (c && input.shift && L === 'a') {
      const on = setAutostart(loadState().autostart === false);
      toast(on ? T().autoOn : T().autoOff);
      e.preventDefault();
    }
    // Ctrl+Shift+U — проверить обновление программы сейчас.
    else if (c && input.shift && L === 'u') { checkUpdates(true); e.preventDefault(); }
  });

  ['resize', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen'].forEach(ev => win.on(ev, () => { layout(); if (!win.isMinimized()) saveState(); }));
  // Свернули из полного экрана — с панели задач окно возвращается снова на весь экран.
  win.on('restore', () => { if (loadState().fullscreen !== false && !win.isFullScreen()) win.setFullScreen(true); });
  win.on('move', saveState);
  win.on('close', (e) => {
    saveState();
    if (closing || wc.isDestroyed()) return;
    e.preventDefault(); askClose(wc);
  });
}

// 1.0.10: окно закрывают крестиком, а в программе есть несохранённое — сначала вопрос. Страница не отвечает — закрываем сразу.
let closing = false, asking = false;
async function unsaved(wc) {
  try { return !!await Promise.race([wc.executeJavaScript('!!(window.__flUnsaved && window.__flUnsaved())'), new Promise(r => setTimeout(() => r(false), 1500))]); } catch { return false; /* страница упала */ }
}
async function askClose(wc) {
  if (asking) return;
  asking = true;
  if (await unsaved(wc)) {
    if (win.isMinimized()) win.restore();
    win.focus();
    const r = await dialog.showMessageBox(win, { type: 'question', message: T().lose, buttons: [T().stay, T().leave], defaultId: 0, cancelId: 0, noLink: true }).catch(() => ({ response: 1 }));
    if (r.response !== 1) { asking = false; return; }
  }
  asking = false; closing = true;
  if (win && !win.isDestroyed()) win.close();
}

// ---------- Автообновление оболочки (только Windows) ----------
let updater = null, updateReady = false, updateVersion = null, updateFailed = false, updateFound = false, lastInput = Date.now();
function setupUpdater() {
  if (process.platform !== 'win32' || !app.isPackaged) return;
  try {
    const { autoUpdater } = require('electron-updater');
    updater = autoUpdater;
    updater.setFeedURL({ provider: 'generic', url: UPDATE_URL });
    updater.autoDownload = true;
    updater.autoInstallOnAppQuit = true; // ставится тихо, когда программу закрывают
    updater.on('update-available', () => { updateFound = true; });
    updater.on('update-not-available', () => { updateFound = false; updateFailed = false; });
    updater.on('update-downloaded', (info) => {
      updateReady = true; updateVersion = info.version; updateFailed = false;
      toast(T().upd(info.version));
    });
    // Нет связи или ещё нет выпусков — не мешаем работе. Версия нашлась, а скачать не вышло — страница предложит установщик (1.0.10).
    updater.on('error', () => { if (updateFound && !updateReady) updateFailed = true; });
    setTimeout(() => checkUpdates(false), 15000);
    setInterval(() => checkUpdates(false), 60 * 60 * 1000);
    // Ночью (3:00–4:59) скачанное обновление ставится само, если кассой не пользуются:
    // открыт экран PIN или 30 минут никто не касался. Днём продажи не прерываются.
    setInterval(nightInstall, 10 * 60 * 1000);
  } catch { updater = null; }
}
function installNow() {
  if (!updater || !updateReady) return false;
  saveState(); closing = true;
  setImmediate(() => updater.quitAndInstall(true, true)); // тихо и сразу открыть снова
  return true;
}
async function nightInstall() {
  if (!updateReady || !view) return;
  const h = new Date().getHours();
  if (h < 3 || h > 4) return;
  // страница Florytm помнит последнее касание (window.__flLast); старые страницы — по клавиатуре
  let locked = false, idle = Date.now() - lastInput;
  try {
    const r = await view.webContents.executeJavaScript("[!!document.querySelector('.lockpage'), Date.now() - (window.__flLast || 0)]");
    locked = !!r[0]; if (r[1] < idle) idle = r[1];
  } catch { /* страница не отвечает */ }
  if ((locked || idle > 30 * 60 * 1000) && !await unsaved(view.webContents)) installNow(); // на экране осталось несохранённое — не ночью, а при закрытии
}
function checkUpdates(manual) {
  if (!updater) { if (manual) toast(T().updWin); return; }
  if (updateReady) { if (manual) toast(T().updReady); return; }
  updater.checkForUpdates()
    .then(r => {
      if (manual) toast(r && r.isUpdateAvailable ? T().dl(r.updateInfo.version) : T().latest(app.getVersion()));
      if (r && r.downloadPromise) r.downloadPromise.catch(() => { if (manual) toast(T().noDl); });
    })
    .catch(() => { if (manual) toast(T().noNet); });
}

// Удалённая помощь: открыть страницу RustDesk в обычном браузере и подсказать, что делать.
function remoteHelp() { toast(T().help); shell.openExternal(HELP_URL); }

// ---------- Сетевой Posnet (TCP) ----------
// Страница Florytm шлёт кадры протокола Posnet, программа передаёт их по TCP (posnet-net.js) и возвращает ответ.
// Только страницы Florytm и только адреса локальной сети — чтобы через программу нельзя было ходить в интернет.
const posnetNet = require('./posnet-net');
const ourFrame = (e) => { try { return ALLOWED_HOSTS.includes(new URL(e.senderFrame.url).hostname); } catch { return false; } };
const guard = (fn) => (e, ...a) => { if (!ourFrame(e)) throw new Error('forbidden'); return fn(...a); };
ipcMain.handle('posnet:open', guard((host, port) => posnetNet.open(host, port)));
ipcMain.handle('posnet:x', guard((id, bytes, ms) => posnetNet.exchange(id, bytes, ms)));
ipcMain.handle('posnet:close', guard((id) => posnetNet.close(id)));

// ---------- Окно и автозапуск (кнопки в программе: «Свернуть», «Запускать вместе с компьютером») ----------
function setAutostart(on) { writeState({ ...loadState(), autostart: !!on }); app.setLoginItemSettings({ openAtLogin: !!on }); return !!on; }
ipcMain.handle('win:min', guard(() => { if (win) win.minimize(); }));
// 1.0.7: масштаб экранов (null — 100%)
function setZoom(z) {
  const v = typeof z === 'number' && z >= 0.7 && z <= 1.5 ? Math.round(z * 100) / 100 : null;
  writeState({ ...loadState(), zoom: v }); applyZoom();
  return zoomInfo();
}
function zoomInfo() { return { zoom: zoomFor() }; }
ipcMain.handle('zoom:get', guard(() => zoomInfo()));
ipcMain.handle('zoom:set', guard((z) => setZoom(z)));
// Обновление программы: состояние для полоски «Готова новая версия» и кнопка «Обновить сейчас».
ipcMain.handle('upd:status', guard(() => ({ current: app.getVersion(), ready: updateReady, version: updateVersion, auto: !!updater, failed: updateFailed })));
ipcMain.handle('upd:now', guard(() => installNow()));
ipcMain.handle('auto:get', guard(() => loadState().autostart !== false));
ipcMain.handle('auto:set', guard((on) => setAutostart(!!on)));
// Какое устройство подключают: 'fiscal' — Posnet (ищем сами), 'other' — чековый принтер и т. п. (без Posnet, при нескольких — выбор).
let portKind = 'fiscal';
ipcMain.handle('serial:kind', guard((k) => { portKind = k === 'other' ? 'other' : 'fiscal'; }));

// Компьютер выключают (Mac, Linux): не держать его вопросом о несохранённом.
app.whenReady().then(() => powerMonitor.on('shutdown', () => { closing = true; setTimeout(() => { closing = false; }, 60000); }));

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  // Разрешаем программе только уведомления и буфер обмена; камеру/микрофон/геолокацию — нет.
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_wc, perm, cb) => {
    cb(['notifications', 'clipboard-read', 'clipboard-sanitized-write', 'fullscreen'].includes(perm));
  });
  // Фискальный принтер (Web Serial): только для страниц Florytm. Выбранный порт запоминается (getPorts находит его сам).
  const ours = (u) => { try { return ALLOWED_HOSTS.includes(new URL(u).hostname); } catch { return false; } };
  ses.setPermissionCheckHandler((_wc, perm, origin) => perm === 'serial' ? ours(origin) : true);
  ses.setDevicePermissionHandler((d) => d.deviceType === 'serial' && ours(d.origin));
  // В Electron нет окна выбора порта: ищем Posnet сами. Один USB/COM-порт — берём его; «Posnet» в названии — его;
  // несколько — спрашиваем коротким окном; ни одного — сообщение.
  ses.on('select-serial-port', (event, ports, _wc, callback) => {
    event.preventDefault();
    const kind = portKind; portKind = 'fiscal';
    const nm = (p) => `${p.displayName || ''} ${p.portName || ''}`;
    // Posnet — только кабель; чековый принтер может быть и по Bluetooth (виртуальный COM)
    const list = kind === 'other' ? ports.filter(p => !/posnet/i.test(nm(p))) : ports.filter(p => !/bluetooth/i.test(nm(p)));
    const named = kind === 'fiscal' && list.find(p => /posnet/i.test(nm(p)));
    if (named) return callback(named.portId);
    // чековый принтер — всегда спрашиваем: порт Posnet может называться просто «USB Serial Device»
    if (kind === 'fiscal' && list.length === 1) return callback(list[0].portId);
    if (!list.length) { toast(kind === 'other' ? T().noPortOther : T().noPort); return callback(''); }
    const labels = list.map(p => [p.portName, p.displayName].filter(Boolean).join(' — ') || p.portId);
    dialog.showMessageBox(win, { type: 'question', message: kind === 'other' ? T().pickOther : T().pick, buttons: [...labels, T().cancel], cancelId: labels.length, noLink: true })
      .then(r => callback(r.response < list.length ? list[r.response].portId : ''))
      .catch(() => callback(''));
  });
  createWindow();
  setupUpdater();
});

app.on('window-all-closed', () => app.quit());
