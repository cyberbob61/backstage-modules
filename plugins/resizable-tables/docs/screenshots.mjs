// Updates the screenshots next to this file from a running app. Needs Node 22+ and Chrome or Edge, no npm packages.
// Usage: node docs/screenshots.mjs [http://localhost:7008]   (set CHROME to use another browser)
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = process.argv[2] ?? 'http://localhost:7008';
const port = 9333;
// name, theme, zoom, moves as [column, pixels]
const shots = [
  ['columns', 'light', 1, [[0, -180], [1, -100]]],
  ['small', 'light', 0.8, []],
  ['large', 'dark', 1.2, []],
];
const browser = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find(p => p && existsSync(p));
if (!browser) throw new Error('Chrome or Edge not found, set CHROME');

const sleep = ms => new Promise(r => setTimeout(r, ms));
const child = spawn(browser, [
  '--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', '--hide-scrollbars',
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'portal-shots-'))}`, 'about:blank',
], { stdio: 'ignore' });

try {
  let page;
  for (let i = 0; i < 50 && !page; i++) {
    await sleep(300);
    const list = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).catch(() => []);
    page = list.find(t => t.type === 'page');
  }
  if (!page) throw new Error('Browser did not start');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    pending.get(m.id)?.(m.result);
    pending.delete(m.id);
  };
  const send = (method, params = {}) =>
    new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });

  const evaluate = async expression =>
    (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
  const mouse = (type, x, y, buttons = 0) =>
    send('Input.dispatchMouseEvent', { type, x, y, buttons, button: buttons || type === 'mouseReleased' ? 'left' : 'none', clickCount: 1 });
  const click = async (x, y) => { await mouse('mousePressed', x, y, 1); await mouse('mouseReleased', x, y); };
  const edge = column => evaluate(`(() => { const b = document.querySelector('table[data-rt]').tHead.rows[0].cells[${column}].getBoundingClientRect(); return [b.right - 1, b.top + b.height / 2]; })()`);

  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1.5, mobile: false });
  for (const [name, scheme, zoom, moves] of shots) {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    await send('Page.navigate', { url: `${base}/catalog` });
    let found = false;
    for (let i = 0; i < 60 && !found; i++) {
      await sleep(500);
      found = await evaluate("!!document.querySelector('table[data-rt] tbody tr')") === true;
    }
    if (!found) throw new Error('/catalog did not load');
    await sleep(1500);
    const [x, y] = await edge(0);
    await mouse('mouseMoved', x - 60, y);
    await click(...await evaluate("(() => { const b = document.querySelector('.rt-panel button:nth-child(2)').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()"));
    for (let i = 0; i < Math.round(Math.abs(zoom - 1) * 10); i++) {
      await mouse('mouseMoved', x - 60, y);
      await click(...await evaluate(`(() => { const b = document.querySelector('.rt-panel button:nth-child(${zoom > 1 ? 3 : 1})').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`));
      await sleep(200);
    }
    await mouse('mouseMoved', x - 60, y);
    for (const [column, pixels] of moves) {
      const [left, top] = await edge(column);
      await mouse('mouseMoved', left, top);
      await mouse('mousePressed', left, top, 1);
      await mouse('mouseMoved', left + pixels / 2, top, 1);
      await mouse('mouseMoved', left + pixels, top, 1);
      await mouse('mouseReleased', left + pixels, top);
      await mouse('mouseMoved', left + pixels, top);
    }
    await sleep(300);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(fileURLToPath(new URL(`./${name}.png`, import.meta.url)), Buffer.from(data, 'base64'));
    process.stdout.write(`${name}.png\n`);
  }
  ws.close();
} finally {
  child.kill();
}
