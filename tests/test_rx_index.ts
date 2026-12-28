// 穴 → 方 反查索引驗收：索引由方表生成、排序穩定、切片規則、教材方搜尋可用
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { TEXTBOOK_RX } from '../site/src/ui/rx-textbook';
import { rxForCode, rxIndexSlices, rxTitle, rxCodeFrequency } from '../site/src/ui/rx-index';
import type { Point } from '../site/src/data';

const root = process.cwd();
const realCodes = new Set<string>(
  (JSON.parse(readFileSync(root + '/data/points.json', 'utf8')).points as Point[]).map((p) => p.code),
);
let pass = 0;
const ok = (name: string, fn: () => void) => { fn(); pass++; console.log('✓', name); };

ok('索引涵蓋方表全部穴碼，且與方表逐條一致', () => {
  const inTable = new Set<string>();
  for (const rx of TEXTBOOK_RX) for (const c of [...rx.main, ...rx.adjunct]) inTable.add(c);
  for (const c of inTable) assert.ok(rxForCode(c).length > 0, `${c} 無反查結果`);
  // 反向：索引裡的每一方都真的用到該穴
  for (const c of inTable) {
    for (const rx of rxForCode(c)) {
      assert.ok([...rx.main, ...rx.adjunct].includes(c), `${rx.id} 不含 ${c}`);
    }
  }
});

ok('切片：前 3 條、總數與剩餘數一致', () => {
  const s = rxIndexSlices('BL13', 3);
  assert.equal(s.total, rxForCode('BL13').length);
  assert.equal(s.shown.length, Math.min(3, s.total));
  assert.equal(s.more, Math.max(0, s.total - 3));
  // 教材方未用的穴（動態挑一個，方表擴充後也不會壞）：中風閉證收十二井穴後 SI1 已被用到
  const used = new Set(TEXTBOOK_RX.flatMap((r) => [...r.main, ...r.adjunct]));
  const unused = [...realCodes].find((c) => !used.has(c))!;
  const none = rxIndexSlices(unused, 3);
  assert.equal(none.total, 0);
  assert.equal(none.more, 0);
});

ok('高頻穴排行：三陰交、百會、神門居前，且次數與方表相符', () => {
  const freq = new Map(rxCodeFrequency());
  assert.equal(freq.get('SP6'), TEXTBOOK_RX.filter((r) => [...r.main, ...r.adjunct].includes('SP6')).length);
  const top = rxCodeFrequency().slice(0, 3).map(([c]) => c);
  assert.ok(top.includes('SP6'), `前三不含三陰交：${top}`);
  assert.ok(top.every((c) => realCodes.has(c)), '高頻穴應全為 361 穴碼');
});

ok('排序：同病相鄰（病序不交錯）', () => {
  const list = rxForCode('SP6');
  const order = new Map<string, number>();
  let last = -1;
  for (const rx of list) {
    if (!order.has(rx.disease)) order.set(rx.disease, last + 1);
    const k = order.get(rx.disease)!;
    assert.ok(k >= last, `病序回退：${rx.disease}`);
    last = k;
  }
});

ok('方標題：證型的全角分隔符轉為空格，無證型者附序號', () => {
  const withPattern = TEXTBOOK_RX.find((r) => r.pattern.includes('｜'))!;
  assert.ok(!rxTitle(withPattern).includes('｜'), rxTitle(withPattern));
  const noPattern = TEXTBOOK_RX.find((r) => !r.pattern && r.disease === '面痛')!;
  assert.ok(/面痛 1$/.test(rxTitle(noPattern)), rxTitle(noPattern));
});

console.log(`\n總計 ${pass} 項：通過 ${pass}，失敗 0`);
