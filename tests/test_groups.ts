// 特定穴分組驗收：分組數量上限、五輸結構、穴碼存在性、輸原重疊、選擇 id 解析
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { SHU_SUBS, SHU_ROLES, SIMPLE_GROUPS, codesOfSelection, ALL_GROUP_CODES, ENDPOINT_GROUP, FIRST_POINTS } from '../site/src/ui/groups';
import type { Point } from '../site/src/data';

const root = process.cwd();
const realPoints: Point[] = JSON.parse(readFileSync(root + '/data/points.json', 'utf8')).points;
const realCodes = new Set(realPoints.map((p) => p.code));
let pass = 0;
const ok = (name: string, fn: () => void) => { fn(); pass++; console.log('✓', name); };

ok('分組總數為 10：五輸 1 組＋其餘 8 組＋首尾穴 1 組，不無限擴張', () => {
  assert.equal(1 + SIMPLE_GROUPS.length + 1, 10);
});

ok('首尾穴：28 點，14 首＋14 尾，十四經各一對', () => {
  assert.equal(ENDPOINT_GROUP.length, 28);
  assert.equal(ENDPOINT_GROUP.filter((p) => p.role === 'first').length, 14);
  assert.equal(ENDPOINT_GROUP.filter((p) => p.role === 'last').length, 14);
  assert.equal(new Set(ENDPOINT_GROUP.map((p) => p.code)).size, 28);
  assert.equal(codesOfSelection('endpoints').length, 28);
  // 首穴、尾穴各自成組（UI 分兩列），不得併為一組
  assert.equal(codesOfSelection('firsts').length, 14);
  assert.equal(codesOfSelection('lasts').length, 14);
  assert.deepEqual(codesOfSelection('firsts'), FIRST_POINTS.map((p) => p.code));
});

ok('五輸穴：十二經各一組，每組恰好 5 穴且角色齊全', () => {
  assert.equal(SHU_SUBS.length, 12);
  for (const sub of SHU_SUBS) {
    assert.equal(sub.points.length, 5);
    assert.deepEqual(sub.points.map((p) => p.role), SHU_ROLES);
    assert.equal(new Set(sub.points.map((p) => p.code)).size, 5);
  }
});

ok('五輸穴合計 60 個唯一穴碼', () => {
  const all = SHU_SUBS.flatMap((s) => s.points.map((p) => p.code));
  assert.equal(new Set(all).size, 60);
});

ok('其餘 8 組穴碼數量符合標準表且組內無重複', () => {
  const expect: Record<string, number> = { yuan: 12, luo: 15, xi: 16, backShu: 12, frontMu: 12, hui: 8, lowerSea: 6, eightVessel: 8 };
  for (const g of SIMPLE_GROUPS) {
    assert.equal(g.codes.length, expect[g.id], g.id);
    assert.equal(new Set(g.codes).size, g.codes.length, g.id);
  }
});

ok('全部穴碼均存在於資料集，無缺漏', () => {
  for (const c of ALL_GROUP_CODES) assert.ok(realCodes.has(c), c);
});

ok("選擇 id 解析：'shu' 回 60、'shu:LU' 回 5、simple id 回該組", () => {
  assert.equal(codesOfSelection('shu').length, 60);
  const lu = codesOfSelection('shu:LU');
  assert.deepEqual(lu, SHU_SUBS.find((s) => s.mer === 'LU')!.points.map((p) => p.code));
  assert.equal(codesOfSelection('yuan').length, 12);
});

ok('陰經以輸為原：六條陰經原穴即其輸穴', () => {
  const yinMers = ['LU', 'SP', 'HT', 'KI', 'PC', 'LR'];
  const yuan = new Set(SIMPLE_GROUPS.find((g) => g.id === 'yuan')!.codes);
  for (const mer of yinMers) {
    const stream = SHU_SUBS.find((s) => s.mer === mer)!.points.find((p) => p.role === 'stream')!.code;
    assert.ok(yuan.has(stream), `${mer} 輸穴 ${stream} 應同時為原穴`);
  }
});

ok('八會穴 8 穴、下合穴 6 穴、八脈交會 8 穴', () => {
  assert.equal(codesOfSelection('hui').length, 8);
  assert.equal(codesOfSelection('lowerSea').length, 6);
  assert.equal(codesOfSelection('eightVessel').length, 8);
});

ok('分組重疊為正常現象：太淵 LU9 同時屬五輸、原穴、八會', () => {
  assert.ok(codesOfSelection('shu').includes('LU9'));
  assert.ok(codesOfSelection('yuan').includes('LU9'));
  assert.ok(codesOfSelection('hui').includes('LU9'));
});

console.log(`\n特定穴分組 ${pass} 項：通過 ${pass}，失敗 0`);
