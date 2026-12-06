// 針方功能驗收：數量、四類分布、穴碼存在性、透針起訖、rx: 解析、名稱搜索
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  PRESCRIPTIONS, RX_CATEGORIES, RX_BY_ID, rxPoints, searchPrescriptions,
} from '../site/src/ui/prescriptions';
import type { Point } from '../site/src/data';

const root = process.cwd();
const realPoints: Point[] = JSON.parse(readFileSync(root + '/data/points.json', 'utf8')).points;
const realCodes = new Set(realPoints.map((p) => p.code));
let pass = 0;
const ok = (name: string, fn: () => void) => { fn(); pass++; console.log('✓', name); };

ok('首期 9 個針方，id 唯一，四類分類齊全', () => {
  assert.equal(PRESCRIPTIONS.length, 9);
  assert.equal(new Set(PRESCRIPTIONS.map((p) => p.id)).size, 9);
  for (const rx of PRESCRIPTIONS) {
    assert.ok(RX_CATEGORIES.includes(rx.category), rx.id);
    assert.ok(rx.source.length > 0, `${rx.id} 需標出處`);
  }
});

ok('四類分布：4 經穴、2 經穴＋透針、2 經穴＋流派、1 流派＋透針', () => {
  const count = (c: string) => PRESCRIPTIONS.filter((p) => p.category === c).length;
  assert.equal(count('classic'), 4);
  assert.equal(count('classicThrough'), 2);
  assert.equal(count('classicOther'), 2);
  assert.equal(count('classicOtherThrough'), 1);
});

ok('全部經穴穴碼均存在於 361 資料集，方內無重複', () => {
  for (const rx of PRESCRIPTIONS) {
    assert.equal(new Set(rx.points).size, rx.points.length, rx.id);
    for (const c of rx.points) assert.ok(realCodes.has(c), `${rx.id}: ${c}`);
  }
});

ok('透針起訖穴均在該方 points 內，成對且不重複', () => {
  for (const rx of PRESCRIPTIONS) {
    if (!rx.through) continue;
    const set = new Set(rx.points);
    for (const th of rx.through) {
      assert.ok(set.has(th.from), `${rx.id}: ${th.from}`);
      assert.ok(set.has(th.to), `${rx.id}: ${th.to}`);
      assert.notEqual(th.from, th.to);
    }
  }
  assert.equal(PRESCRIPTIONS.find((p) => p.id === 'shiertou')!.through!.length, 11);
});

ok('流派方有 extra 未收錄點，且 extra 不混入可定位 points', () => {
  const bi3 = RX_BY_ID.get('bi3')!;
  assert.equal(bi3.extra!.length, 2);
  const lg = RX_BY_ID.get('linggu-dabai')!;
  assert.equal(lg.extra!.length, 1);
  assert.equal(bi3.points.length, 1);
});

ok('rxPoints 依 id 回傳可定位穴碼', () => {
  assert.deepEqual(rxPoints('bushen3-jing'), ['CV4', 'BL23', 'KI3']);
  assert.deepEqual(rxPoints('bushen3-kidney'), ['KI3', 'KI7', 'KI5']);
  assert.equal(rxPoints('shiertou').length, 22);
});

ok('腎經版補腎三針：太溪 KI3、復溜 KI7、水泉 KI5', () => {
  const rx = RX_BY_ID.get('bushen3-kidney')!;
  assert.deepEqual([...rx.points].sort(), ['KI3', 'KI5', 'KI7']);
});

ok('搜索：方名與流派名折疊命中，空字串不命中', () => {
  const id = (s: string) => searchPrescriptions(s, (x) => x).map((p) => p.id);
  assert.deepEqual(id('补肾三针').sort(), ['bushen3-jing', 'bushen3-kidney']);
  assert.deepEqual(id('董氏'), ['linggu-dabai']);
  assert.deepEqual(id('手足十二针'), ['shouzu12']);
  assert.deepEqual(searchPrescriptions('', (x) => x), []);
});

console.log(`\n針方功能 ${pass} 項：通過 ${pass}，失敗 0`);
