// Updates the screenshots next to this file from a running app. Needs Node 22+ and Chrome or Edge, no npm packages.
// The app needs the templates from example-templates.yaml and a few runs of them.
// Usage: node docs/screenshots.mjs [http://localhost:7008]   (set CHROME to use another browser)
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = process.argv[2] ?? 'http://localhost:7008';
const port = 9333;
// name, theme, path, selector to wait for
const shots = [
  ['templates', 'light', '/create/templates', '.cp-card'],
  ['form', 'light', '/create/templates/default/demo-website', '.cp-preview'],
  ['tasks', 'light', '/create/tasks', '.cp-table'],
  ['actions', 'light', '/create/actions#debug:log', '.cp-detail'],
  ['editor', 'light', '/create/edit', '.cp-stock .MuiCard-root'],
  ['dark', 'dark', '/create/templates', '.cp-card'],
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

  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 860, deviceScaleFactor: 1.5, mobile: false });
  const evaluate = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.value;
  for (const [name, scheme, path, ready] of shots) {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    await send('Page.navigate', { url: base + path });
    let found = false;
    for (let i = 0; i < 60 && !found; i++) {
      await sleep(500);
      found = await evaluate(`!!document.querySelector('${ready}')`) === true;
    }
    if (!found) throw new Error(`${path} did not load`);
    await sleep(1500);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(fileURLToPath(new URL(`./${name}.png`, import.meta.url)), Buffer.from(data, 'base64'));
    process.stdout.write(`${name}.png\n`);
  }
  ws.close();
} finally {
  child.kill();
}
