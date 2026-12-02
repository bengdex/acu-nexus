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
const opt = { mode: 'cell', pad: '0', out: '.devtmpshots', width: '1440', height: '900', grid: '4', point: '', world: '' };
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

// --point=LI4_L (a code from public/data/points.json) or --world=x,y,z:
// project a 3D position through the live camera and crop the cell it lands in.
if (opt.point || opt.world) {
  let w = null;
  if (opt.world) w = opt.world.split(',').map(Number);
  else {
    const { readFileSync } = await import('node:fs');
    const pts = JSON.parse(readFileSync(path.resolve('public/data/points.json'), 'utf8')).points;
    const hit = pts.find((p) => p.id === opt.point);
    if (!hit) { console.error(`point ${opt.point} not in points.json`); process.exit(3); }
    w = hit.pos;
  }
  const px = await page.evaluate(([x, y, z]) => {
    const cam = window.acu361.viewer.camera;
    cam.updateMatrixWorld(true);
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const e = cam.matrixWorldInverse.elements;
    const mv = [0, 1, 2, 3].map((r) => e[r] * x + e[4 + r] * y + e[8 + r] * z + e[12 + r]);
    const q = cam.projectionMatrix.elements;
    const clip = [0, 1, 2, 3].map((r) => q[r] * mv[0] + q[4 + r] * mv[1] + q[8 + r] * mv[2] + q[12 + r] * mv[3]);
    const canvas = document.getElementById('gl');
    const r = canvas.getBoundingClientRect();
    return {
      x: r.x + (clip[0] / clip[3] * 0.5 + 0.5) * r.width,
      y: r.y + (0.5 - clip[1] / clip[3] * 0.5) * r.height,
      depth: clip[3],
    };
  }, w);
  const cell = await page.evaluate(([x, y]) => window.acu361CellAt(x, y), [px.x, px.y]);
  if (!cell) console.log(JSON.stringify({ point: opt.point || opt.world, px, error: 'off screen' }));
  else {
    const [cr, cc] = cell.split(',').map(Number);
    const box = await page.evaluate(([r, c]) => window.acu361Cell(r, c), [cr, cc]);
    const file = path.join(outDir, `world_${opt.point || 'xyz'}_${cell.replace(',', '')}.png`);
    await page.screenshot({ path: file, clip: { x: box.x, y: box.y, width: box.width, height: box.height } });
    console.log(JSON.stringify({ point: opt.point || opt.world, px: [Math.round(px.x), Math.round(px.y)], cell, crop: [box.x, box.y, box.width, box.height], file }));
  }
}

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
