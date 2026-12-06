// Сетевой Posnet: TCP-соединения для страницы Florytm (через preload.js → main.js).
// Только локальная сеть; ответ принтера — кадр от STX (0x02) до ETX (0x03).
const net = require('net');
const socks = new Map(); let sid = 0;

const lanHost = (h) => /^(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|169\.254\.\d{1,3}\.\d{1,3}|127\.0\.0\.1)$/.test(h)
  || /^[a-z0-9][a-z0-9-]{0,62}(\.local)?$/i.test(h);

function open(host, port) {
  host = String(host || '').trim(); port = Number(port);
  if (!lanHost(host) || !(port > 0 && port < 65536)) return Promise.reject(new Error('bad-host'));
  return new Promise((resolve, reject) => {
    const s = net.createConnection({ host, port, timeout: 5000 });
    s.once('connect', () => {
      s.setTimeout(0); const id = ++sid; const c = { s, buf: [] }; socks.set(id, c);
      s.on('data', (d) => { for (const b of d) c.buf.push(b); });
      s.on('close', () => socks.delete(id)); s.on('error', () => socks.delete(id));
      resolve(id);
    });
    s.once('timeout', () => { s.destroy(); reject(new Error('no-connect')); });
    s.once('error', () => reject(new Error('no-connect')));
  });
}

async function exchange(id, bytes, ms) {
  const c = socks.get(id); if (!c) throw new Error('closed');
  c.s.write(Buffer.from(bytes));
  const end = Date.now() + Math.min(Math.max(Number(ms) || 8000, 500), 60000);
  for (;;) {
    const st = c.buf.indexOf(2), en = st >= 0 ? c.buf.indexOf(3, st) : -1;
    if (st >= 0 && en > st) { const out = c.buf.slice(st, en + 1); c.buf = c.buf.slice(en + 1); return out; }
    if (!socks.has(id)) throw new Error('closed');
    if (Date.now() > end) throw new Error('timeout');
    await new Promise(r => setTimeout(r, 15));
  }
}

function close(id) { const c = socks.get(id); if (c) { c.s.destroy(); socks.delete(id); } }

module.exports = { open, exchange, close, lanHost };
