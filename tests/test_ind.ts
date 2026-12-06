// 主治資料驗收：結構、覆蓋、無殘留英文、條數上限
import assert from 'node:assert';
import { readFileSync } from 'node:fs';

const root = process.cwd();
const data = JSON.parse(readFileSync(root + '/data/indications.json', 'utf8'));
const pts = JSON.parse(readFileSync(root + '/site/public/data/points.json', 'utf8')).points;
const codes = new Set(pts.map((p: any) => p.code));
let pass = 0;
const ok = (name: string, fn: () => void) => { fn(); pass++; console.log('✓', name); };

ok('授權區塊標註 AcuAtlas 來源與改作', () => {
  assert.ok(data.license.source.startsWith('AcuAtlas'));
  assert.equal(data.license.adapted, true);
  assert.ok(/^https:/.test(data.license.url));
});

ok('361 穴碼全覆蓋且與 points.json 一致', () => {
  const keys = Object.keys(data.points);
  assert.equal(keys.length, 361);
  for (const c of codes) assert.ok(data.points[c], c);
});

ok('每穴 en/zh 等長且非空', () => {
  for (const [code, v] of Object.entries(data.points) as any[]) {
    assert.ok(v.en.length >= 1 && v.zh.length >= 1, code);
    assert.equal(v.en.length, v.zh.length, code);
    assert.ok(v.zh.every((z: string) => z.trim().length > 0), code);
  }
});

ok('中文主治無殘留拉丁字母（受控對照完整）', () => {
  for (const [code, v] of Object.entries(data.points) as any[])
    for (const z of v.zh) assert.ok(!/[a-zA-Z]/.test(z.replace(/[A-Z]{1,2}\d{1,3}/g, '')), `${code}: ${z}`);
});

ok('每穴最多 6 條，且僅 LU7 為 6 條', () => {
  const six: string[] = [];
  for (const [code, v] of Object.entries(data.points) as any[]) {
    assert.ok(v.en.length <= 6, code);
    if (v.en.length === 6) six.push(code);
  }
  assert.deepEqual(six, ['LU7']);
});

ok('五條上限規則：僅 LU7 觸發「等等」，其餘全顯示', () => {
  for (const [code, v] of Object.entries(data.points) as any[]) {
    const needsEtc = v.en.length > 5;
    assert.equal(needsEtc, code === 'LU7');
  }
});

ok('LI4 主治包含頭痛、牙痛等典型項', () => {
  const zh = data.points.LI4.zh;
  for (const expect of ['头痛', '牙痛', '鼻塞']) assert.ok(zh.includes(expect), expect);
});

console.log(`\n主治資料 ${pass} 項：通過 ${pass}，失敗 0`);
