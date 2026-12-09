// 繁中自檢（無頭）：模擬使用者按「繁」，逐段掃描看得見的文字與屬性，列出殘留簡體。
// 用法：先在 site 目錄 build，再起 preview，然後在 repo 根目錄執行
//   node scripts/hant_audit.mjs            # 掃描並回報，有漏字則 exit 1
//   node scripts/hant_audit.mjs --shots    # 另外存截圖到 /tmp/hant-*.png
// 「新按鈕／新功能做完 → 跑這支」，是流程規定的一步。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pw from '../site/node_modules/playwright-core/index.js';

const URL = process.env.HANT_URL ?? 'http://127.0.0.1:4173/?lang=zh-Hant';
const SHOTS = process.argv.includes('--shots');
const REGION_MODE = process.argv.includes('--regions');
const REGION_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'hant-regions.json');
const CROP_DIR = process.env.CROP_DIR ?? '/tmp/hant-regions';
const CHROME = process.env.CHROME_PATH ?? '/usr/local/bin/chromium';

const browser = await pw.chromium.launch({
  executablePath: CHROME,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(4000);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForTimeout(4500);

const stage = new Set();
const audit = async (tag) => {
  const r = await page.evaluate(() => window.acu361?.auditHant?.());
  if (!r) { console.log(`  ! ${tag}: 頁面尚未就緒`); return; }
  for (const l of r.leaks) stage.add(`${tag}｜${l.text}｜${l.simp.join('')}`);
  console.log(`  ${tag}: 檢查 ${r.checked} 段，漏字 ${r.leaks.length}`);
};

await audit('首頁');
await page.locator('.fab').click().catch(() => {});
await page.waitForTimeout(400);
await audit('面板展開');
for (const s of await page.locator('.psec').all()) { await s.click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(250); }
await audit('各段展開');
for (let i = 0; i < 10; i++) { await page.evaluate(() => window.scrollBy(0, 700)); await page.waitForTimeout(160); }
await audit('說明頁');
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(300);

await page.keyboard.press('/');
await page.keyboard.type('灵骨');
await page.waitForTimeout(900);
await audit('搜索');
for (const it of (await page.locator('.results li').all()).slice(0, 3)) { await it.click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(700); await audit('選穴卡'); }

await page.locator('.fab').click().catch(() => {});
await page.fill('[data-anno-batch]', '測試門派, 測試組, 測試甲, T1, 一一, B, 測試主治一\n測試門派, 測試組, 測試乙, T2, 一一, B, 測試主治二').catch(() => {});
await page.locator('[data-anno-batch-go]').click().catch(() => {});
await page.waitForTimeout(700);
await audit('批次匯入');
await page.locator('.anno-row').first().click().catch(() => {});
await page.waitForTimeout(600);
await audit('編輯卡');
await page.locator('[data-lin-new]').fill('腹針派').catch(() => {});
await page.locator('[data-lin-add]').click().catch(() => {});
await page.waitForTimeout(400);
await audit('門派');

if (SHOTS) await page.screenshot({ path: '/tmp/hant-audit.png', fullPage: false });

// 第二種方式：按區域裁圖 + 只掃該區域的 DOM 文字，逐格判定繁中。
// 裁圖用「整頁截圖 + 文件座標裁切」，不受面板內捲動與平滑捲動影響。
if (REGION_MODE) {
  const regs = JSON.parse(fs.readFileSync(REGION_FILE, 'utf8')).regions;
  fs.mkdirSync(CROP_DIR, { recursive: true });
  // 掃描前把面板叫回來並攤開各段，否則段落是收起的，量不到範圍。
  await page.locator('.fab').click().catch(() => {});
  await page.waitForTimeout(300);
  for (const h of await page.locator('#panel .psec h3').all()) { await h.click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(200); }
  await page.evaluate(() => { document.querySelector('#panel')?.scrollTo?.(0, 0); window.scrollTo(0, 0); });
  await page.waitForTimeout(400);
  console.log('\n=== 區域掃描 ===');
  let bad = 0;
  for (const r of regs) {
    const box = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) return null;
      return {
        x: Math.max(0, b.x + scrollX), y: Math.max(0, b.y + scrollY),
        width: Math.min(innerWidth, b.width), height: Math.min(700, b.height),
      };
    }, r.selector);
    if (!box) { console.log(`  ${r.id}: 找不到或未顯示（${r.selector}）`); continue; }
    const shot = await page.screenshot({ path: path.join(CROP_DIR, `${r.id}.png`), fullPage: true, clip: box });
    const res = await page.evaluate((sel) => window.acu361?.auditHant?.(sel), r.selector);
    const n = res?.leaks.length ?? 0;
    if (n) bad++;
    console.log(`  ${r.id}（${r.feature}）${Math.round(box.width)}×${Math.round(box.height)} 截圖 ${Math.round(shot.length / 1024)}KB→ ${n} 處漏字`);
    for (const l of res?.leaks.slice(0, 3) ?? []) console.log(`      - ${l.text}｜${l.simp.join('')}`);
    if (n) stage.add(`${r.id}｜${n} 處漏字`);
  }
  console.log(`  區域 ${regs.length} 格，有漏字 ${bad} 格；裁圖在 ${CROP_DIR}`);
}

const leaks = [...stage];
console.log(`\n漏字字串：${leaks.length}`);
for (const s of leaks.slice(0, 40)) console.log('  - ' + s);
if (errs.length) console.log('\n頁面錯誤：' + errs.slice(0, 3).join(' | '));
await browser.close();
process.exit(leaks.length ? 1 : 0);
