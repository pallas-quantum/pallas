// Renders website/src/app/icon.svg to build/icon.png (512x512) for the installer.
// Run with Electron: `electron scripts/render-icon.cjs`.
const { app, BrowserWindow } = require('electron');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const svg = readFileSync(join(root, '../../website/src/app/icon.svg'), 'utf8');
const html = `<html><body style="margin:0;background:transparent">${svg.replace('<svg ', '<svg width="512" height="512" ')}</body></html>`;

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  mkdirSync(join(root, 'build'), { recursive: true }); // build/ is not in git on a fresh checkout
  const win = new BrowserWindow({ width: 512, height: 512, show: false, transparent: true, frame: false, useContentSize: true, webPreferences: { offscreen: true } });
  win.webContents.setZoomFactor(1);
  await win.loadURL('data:text/html;base64,' + Buffer.from(html).toString('base64'));
  await new Promise((r) => setTimeout(r, 300));
  const img = (await win.webContents.capturePage({ x: 0, y: 0, width: 512, height: 512 })).resize({ width: 512, height: 512 });
  writeFileSync(join(root, 'build/icon.png'), img.toPNG());
  console.log('wrote build/icon.png', img.getSize());
  app.quit();
}).catch((err) => {
  console.error(err);
  app.exit(1);
});
