// Мост для сетевого Posnet (LAN / Wi-Fi): браузер не умеет TCP, программа для компьютера — умеет.
// Доступен только страницам Florytm; соединения — только в локальную сеть (проверяет main.js).
const { contextBridge, ipcRenderer } = require('electron');
const OK = ['app.florytm.pl', 'florytm.pl', 'staging.florytm.pages.dev'];
if (OK.includes(location.hostname)) {
  contextBridge.exposeInMainWorld('florytmDesktop', {
    posnetOpen: (host, port) => ipcRenderer.invoke('posnet:open', String(host), Number(port)),
    posnetExchange: (id, bytes, ms) => ipcRenderer.invoke('posnet:x', id, Array.from(bytes), Number(ms)),
    posnetClose: (id) => ipcRenderer.invoke('posnet:close', id),
    // 1.0.5: окно и автозапуск
    windowMinimize: () => ipcRenderer.invoke('win:min'),
    autostartGet: () => ipcRenderer.invoke('auto:get'),
    autostartSet: (on) => ipcRenderer.invoke('auto:set', !!on),
    serialKind: (k) => ipcRenderer.invoke('serial:kind', String(k)),
    // 1.0.6: обновление программы
    updateStatus: () => ipcRenderer.invoke('upd:status'),
    updateNow: () => ipcRenderer.invoke('upd:now'),
    // 1.0.7: масштаб экранов на этом компьютере (1 = 100%)
    zoomGet: () => ipcRenderer.invoke('zoom:get'),
    zoomSet: (z) => ipcRenderer.invoke('zoom:set', z == null ? null : Number(z)),
  });
}
