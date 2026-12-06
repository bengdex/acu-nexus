// V2 無頭 E2E 回歸：新建（批量匯入）→ 對側鏡像 → 匯出 → 覆寫 → 匯入還原
// 用法：
//   1. cd site && npm run build
//   2. cd site && node node_modules/vite/bin/vite.js preview --port 4173 --host 127.0.0.1 &
//   3. cd .. && node tests/e2e/v2-lineage.mjs          （或 E2E_BASE=http://127.0.0.1:4173 指定）
// 退出碼 0 表示全通過。
import pw from '../../site/node_modules/playwright-core/index.js';
import { readFileSync } from 'node:fs';

const { chromium } = pw;
const BASE = process.env.E2E_BASE || 'http://127.0.0.1:4173';
const KEY = 'acu-nexus.annotations.v3';
const EXPORT_PATH = '/tmp/acu_e2e_export.json';

const ARGS = [
  '--use-gl=swiftshader',
  '--enable-unsafe-swiftshader',
  '--no-sandbox',
  '--disable-dev-shm-usage',
];

let pass = 0;
let fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) {
    pass++;
    console.log('✓', name);
  } else {
    fail++;
    console.log('✗', name, detail ? `｜${detail}` : '');
  }
};

const BATCH = [
  '| 門派 | 穴組 | 穴名 | 代號 | 分區 | 側 | 主治 |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  '| 測試派 | 三針 | 靈骨 | TT1 | 一一 | B | 坐骨神經痛 |',
  '| 測試派 | 三針 | 大白 | TT2 | 一一 | B | 頭痛 |',
].join('\n');

const store = (page) =>
  page.evaluate((k) => {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : null;
  }, KEY);

const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', headless: true, args: ARGS });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });

try {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-anno-batch]', { timeout: 30_000 });
  await page.click('[data-set-lang="zh-Hant"]');

  // ---- 1. 新建：批量匯入 ----
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-anno-batch]', { timeout: 30_000 });
  await page.click('[data-set-lang="zh-Hant"]');

  await page.fill('[data-anno-batch]', BATCH);
  await page.click('[data-anno-batch-go]');
  await page.waitForFunction(() => /(Imported|已[汇匯]入)\s*2/.test(document.querySelector('[data-anno-msg]')?.textContent || ''), null, {
    timeout: 10_000,
  });

  let doc = await store(page);
  check('批量匯入 2 穴寫入儲存', doc?.points?.length === 2, JSON.stringify(doc?.points?.length));
  check('自動建立門派「測試派」', doc?.lineages?.some((l) => l.name === '測試派'), JSON.stringify(doc?.lineages));
  check(
    '穴組與主治分欄寫入',
    doc?.points?.every((p) => p.grp === '三針') && doc.points.map((p) => p.ind).sort().join() === '坐骨神經痛,頭痛',
    JSON.stringify(doc?.points?.map((p) => [p.grp, p.ind])),
  );

  await page.click('.anno-name >> nth=0');
  await page.waitForSelector('[data-anno-field="grp"]');
  const cardVals = await page.evaluate(() => ({
    grp: document.querySelector('[data-anno-field="grp"]')?.value,
    ind: document.querySelector('[data-anno-field="ind"]')?.value,
  }));
  check('編輯卡顯示穴組與主治', cardVals.grp === '三針' && !!cardVals.ind, JSON.stringify(cardVals));

  // ---- 2. 對側鏡像 ----
  await page.click('[data-anno-mirror-all]');
  await page.waitForTimeout(600);
  doc = await store(page);
  check('補齊對側後 4 穴', doc?.points?.length === 4, String(doc?.points?.length));
  check(
    '兩兩成對（pairId 相同且左右各一）',
    doc?.points?.filter((p) => p.pairId).length === 4 &&
      new Set(doc.points.map((p) => p.pairId)).size === 2 &&
      doc.points.filter((p) => p.side === 'L').length === 2 &&
      doc.points.filter((p) => p.side === 'R').length === 2,
  );

  // ---- 3. 匯出 ----
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10_000 }), page.click('[data-anno-export]')]);
  await download.saveAs(EXPORT_PATH);
  const exported = JSON.parse(readFileSync(EXPORT_PATH, 'utf8'));
  check('匯出檔含 4 穴', exported.points?.length === 4, String(exported.points?.length));
  check('匯出檔保留門派與主治', exported.points?.every((p) => p.lineages?.length === 1 && p.ind) && exported.lineages?.length === 1);

  // ---- 4. 覆寫：清空儲存 ----
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-anno-batch]', { timeout: 30_000 });
  doc = await store(page);
  check('清空後儲存為空', doc === null || doc?.points?.length === 0, JSON.stringify(doc));

  // ---- 5. 匯入還原 ----
  await page.setInputFiles('[data-anno-file]', EXPORT_PATH);
  await page.waitForSelector('[data-anno-imp-over]', { timeout: 10_000 });
  await page.click('[data-anno-imp-over]');
  await page.waitForFunction(
    () => {
      const raw = localStorage.getItem('acu-nexus.annotations.v3');
      return raw && JSON.parse(raw).points?.length === 4;
    },
    null,
    { timeout: 10_000 },
  );
  doc = await store(page);
  check('匯入還原 4 穴', doc?.points?.length === 4, String(doc?.points?.length));
  check('還原後門派仍在', doc?.lineages?.some((l) => l.name === '測試派'));
  const rows = await page.evaluate(() => document.querySelectorAll('.anno-name[data-anno-pick]').length);
  check('面板列表顯示 4 列', rows === 4, String(rows));
} catch (e) {
  fail++;
  console.log('✗ E2E 中斷：', e.message);
} finally {
  await browser.close();
}

console.log(`\n===== E2E：通過 ${pass}，失敗 ${fail} =====`);
process.exit(fail ? 1 : 0);
