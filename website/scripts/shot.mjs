// Screenshot pages at exact device widths via the Chrome DevTools Protocol.
// Headless Chrome enforces a 500px minimum window, so mobile widths need
// Emulation.setDeviceMetricsOverride instead of --window-size.
//
// Usage: node scripts/shot.mjs <outDir> <width> <url> [<url> ...]
// Requires Google Chrome; set CHROME_PATH if it is not in the default location.

import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [outDir, widthArg, ...urls] = process.argv.slice(2);
if (!outDir || !widthArg || urls.length === 0) {
  console.error('usage: node scripts/shot.mjs <outDir> <width> <url> [<url> ...]');
  process.exit(1);
}
const width = Number(widthArg);
const mobile = width < 768;
const chromePath = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(path.join(tmpdir(), 'shot-'));
mkdirSync(outDir, { recursive: true });

const chrome = spawn(chromePath, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let nextId = 0;
const pending = new Map();
const events = [];
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  } else if (msg.method) events.push(msg.method);
});
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = ++nextId;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });

await send('Page.enable');
for (const url of urls) {
  await send('Emulation.setDeviceMetricsOverride', { width, height: mobile ? 844 : 900, deviceScaleFactor: 1, mobile });
  events.length = 0;
  await send('Page.navigate', { url });
  for (let i = 0; i < 100 && !events.includes('Page.loadEventFired'); i++) await sleep(100);
  await sleep(1000);
  // Scroll through the page like a visitor so lazy-loaded images load.
  await send('Runtime.evaluate', {
    expression: `(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0, 0); })()`,
    awaitPromise: true,
  });
  await sleep(1500);
  const { result } = await send('Runtime.evaluate', {
    expression: 'JSON.stringify({h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth})',
    returnByValue: true,
  });
  const { h, w } = JSON.parse(result.result.value);
  // Grow the viewport to the full page so every lazy image is in view and loads.
  await send('Emulation.setDeviceMetricsOverride', { width, height: Math.min(h, 12000), deviceScaleFactor: 1, mobile });
  await sleep(2500);
  const shot = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width, height: Math.min(h, 12000), scale: 1 },
  });
  const name = (new URL(url).pathname.replace(/\//g, '_') || '_') + `-${width}.png`;
  writeFileSync(path.join(outDir, name), Buffer.from(shot.result.data, 'base64'));
  console.log(`${name}  page ${w}x${h}${w > width ? '  ⚠ horizontal overflow' : ''}`);
}
ws.close();
chrome.kill();
