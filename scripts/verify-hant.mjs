#!/usr/bin/env node
/**
 * 繁中殘留自檢（新按鈕／新功能上線後跑一次）
 *
 * 用法：
 *   node scripts/verify-hant.mjs                       # 檢查線上站
 *   node scripts/verify-hant.mjs http://127.0.0.1:4173 # 檢查本地預覽
 *
 * 做法：載入 ?lang=zh-Hant → 展開教材針方全部折疊（病分組＋方詳情）→
 *       選一個穴讓卡片（含反查）也渲染出來 → 呼叫頁面內的 window.acu361.auditHant()
 *       對全站可見文字做「簡體殘留」掃描。有任何漏字就以非 0 結束並列出。
 *
 * 註：剛部署完的幾十秒內，GitHub Pages 的 index.html 與 JS chunk 可能新舊混搭，
 *     會出現一次性的假殘留；因此第一次有漏字時會等 45 秒重跑一次，兩次都漏才算失敗。
 */
import pw from '../site/node_modules/playwright-core/index.js';

const BASE = (process.argv[2] || 'https://bengdex.github.io/acu-nexus/').replace(/\/$/, '');
const CHROME = process.env.CHROME_PATH || '/usr/local/bin/chromium';

async function scan() {
  const browser = await pw.chromium.launch({
    executablePath: CHROME,
    args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto(`${BASE}/?lang=zh-Hant`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.acu361 && window.acu361.ready, null, { timeout: 90000 });
  await page.waitForTimeout(6000);

  const initial = await page.evaluate(() => window.acu361.auditHant());

  // 展開教材針方：先開每個病分組，再把方詳情與穴位清單全部展開
  await page.evaluate(() => document.querySelectorAll('.rx-tb [data-exp^="tb-dis:"]').forEach((b) => b.click()));
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    document.querySelectorAll('.rx-tb .grp-detail, .rx-tb .grp-subs').forEach((u) => { u.hidden = false; });
  });

  // 選一穴，讓穴位卡（含「見於這些方」）也進入掃描範圍
  const input = await page.$('#search-slot input');
  if (input) {
    await input.click();
    await input.fill('三陰交');
    await page.waitForTimeout(500);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1500);
  }

  const expanded = await page.evaluate(() => window.acu361.auditHant());
  await browser.close();

  return {
    base: BASE,
    initial: { checked: initial.checked, leaks: initial.leaks.length },
    expanded: { checked: expanded.checked, leaks: expanded.leaks.length },
    details: expanded.leaks.slice(0, 30),
    pageErrors: errors.slice(0, 5),
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let report = await scan();
if (report.expanded.leaks > 0) {
  console.error('[verify-hant] 首次掃到漏字，等 45 秒重試（可能是部署剛完成的 CDN 混搭）…');
  await sleep(45000);
  report = await scan();
}

console.log(JSON.stringify(report, null, 1));
process.exit(report.expanded.leaks === 0 && report.pageErrors.length === 0 ? 0 : 1);
