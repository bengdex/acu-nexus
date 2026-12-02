// Crop a screenshot to the cells that a feature actually occupies.
//
//   node scripts/dev_shot.mjs --url='http://127.0.0.1:4173/?grid=4&lang=zh-Hant' \
//        --sel='.anno-sec' --sel='.anno-body' --mode=cell --pad=0
//
// Every --sel gets its own file. --mode=cell crops to the grid cells the element
// touches (default, keeps the r,c label visible so the crop is self-describing);
// --mode=rect crops tight to the element plus --pad pixels.
//
// Prints one JSON line per shot: selector, grid cells, crop rectangle, file and
// pixel size. Nothing is written unless a selector matches a visible element.

import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const argv = process.argv.slice(2);
const opt = { mode: 'cell', pad: '0', out: '.devtmpshots', width: '1440', height: '900', grid: '4' };
const sels = [];
for (const a of argv) {
  const m = /^--([a-z]+)=(.*)$/.exec(a);
  if (!m) continue;
  const [, k, v] = m;
  if (k === 'sel') sels.push(v);
  else if (k === 'url') opt.url = v;
  else if (k in opt) opt[k] = v;
}
if (!opt.url) {
  console.error('usage: node scripts/dev_shot.mjs --url=<url with ?grid=N> --sel=<css> [--sel=...] [--mode=cell|rect] [--pad=0] [--out=dir]');
  process.exit(2);
}

const url = new URL(opt.url);
if (!url.searchParams.has('grid')) url.searchParams.set('grid', opt.grid);

const exe = process.env.CHROME_PATH || '/usr/local/bin/chromium';
const outDir = path.resolve(opt.out);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader'] });
const page = await browser.newPage({ viewport: { width: Number(opt.width), height: Number(opt.height) }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url.toString(), { waitUntil: 'load' });
await page.waitForFunction(() => window.acu361?.ready === true, { timeout: 60000 }).catch(() => {});

for (const sel of sels) {
  const info = await page.evaluate((s) => window.acu361Cells(s), sel);
  if (!info) {
    console.log(JSON.stringify({ sel, error: 'no visible element' }));
    continue;
  }
  const crop = opt.mode === 'rect' ? info.elementRect : info.cellsRect;
  const pad = Number(opt.pad);
  const x = Math.max(0, crop[0] - pad);
  const y = Math.max(0, crop[1] - pad);
  const w = Math.min(Number(opt.width) - x, crop[2] + pad * 2);
  const h = Math.min(Number(opt.height) - y, crop[3] + pad * 2);
  const slug = sel.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');
  const file = path.join(outDir, `${slug}_${info.cells.join('-').replace(/,/g, '')}.png`);
  await page.screenshot({ path: file, clip: { x, y, width: w, height: h } });
  console.log(JSON.stringify({ sel, cells: info.cells, matched: info.matched, element: info.elementRect, crop: [x, y, w, h], file, bytes: (await import('node:fs')).statSync(file).size }));
}

console.log(JSON.stringify({ console_errors: errors.slice(0, 5), count: errors.length }));
await browser.close();
