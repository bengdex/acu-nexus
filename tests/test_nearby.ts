// 鄰近穴位驗收：半徑換算、同側＋中線規則、邊界、單調性
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { nearbyIndices, NEARBY_RADII_CUN } from '../site/src/ui/nearby';
import type { Point } from '../site/src/data';
import { MM_PER_CUN } from '../site/src/ui/bone';

const root = process.cwd();
const realPoints: Point[] = JSON.parse(readFileSync(root + '/data/points.json', 'utf8')).points;
let pass = 0;
const ok = (name: string, fn: () => void) => { fn(); pass++; console.log('✓', name); };

const mk = (id: string, side: string, pos: [number, number, number], meridian = 'LU'): Point =>
  ({ id, code: id.split('_')[0], side, pos, meridian, index: 1, name_pinyin: '', name_zh: '', nearest_bone: '', bone_distance_mm: 0 } as unknown as Point);

// 合成資料：原點在 L，候選點分別落在同側、對側、中線
const synth = [
  mk('LU1_L', 'L', [0, 0, 0]),
  mk('LU2_L', 'L', [MM_PER_CUN, 0, 0]),          // 同側，恰 1 寸
  mk('LU3_L', 'L', [MM_PER_CUN + 0.1, 0, 0]),    // 同側，21.6 mm，1 寸外
  mk('LU1_R', 'R', [5, 0, 0]),                   // 對側，很近但應排除
  mk('GV1_M', 'M', [0, 10, 0]),                  // 中線，10 mm
];

ok('半徑換算：1 寸＝21.5 mm，邊界含等號', () => {
  const got = nearbyIndices(synth, 0, 1).map((i) => synth[i].id);
  assert.deepEqual(got, ['LU2_L', 'GV1_M']);
});

ok('同側＋中線：排除對側 R 點', () => {
  const got = nearbyIndices(synth, 0, 3).map((i) => synth[i].id);
  assert.ok(got.includes('GV1_M') && !got.includes('LU1_R'));
});

ok('選取點本身不會出現在結果中', () => {
  assert.ok(!nearbyIndices(synth, 0, 3).includes(0));
});

ok('中線點選取時兩側都算', () => {
  const s2 = [mk('CV1_M', 'M', [0, 0, 0]), mk('LU1_L', 'L', [8, 0, 0]), mk('LU1_R', 'R', [8, 0, 0])];
  const got = nearbyIndices(s2, 0, 1).map((i) => s2[i].id);
  assert.deepEqual(got, ['LU1_L', 'LU1_R']);
});

ok('真實資料：所有回傳點都在半徑內且側別合法', () => {
  const sel = realPoints.findIndex((p) => p.id === 'LI4_L');
  for (const r of NEARBY_RADII_CUN) {
    const idx = nearbyIndices(realPoints, sel, r);
    const rMm = r * MM_PER_CUN;
    for (const i of idx) {
      const q = realPoints[i];
      const d = Math.hypot(q.pos[0] - realPoints[sel].pos[0], q.pos[1] - realPoints[sel].pos[1], q.pos[2] - realPoints[sel].pos[2]);
      assert.ok(d <= rMm, `${q.id} 距離 ${d} > ${rMm}`);
      assert.ok(q.side === 'L' || q.side === 'M', q.id);
    }
  }
});

ok('單調性：半徑越大結果為超集', () => {
  const sel = realPoints.findIndex((p) => p.id === 'LI4_L');
  let prev = new Set<number>();
  for (const r of NEARBY_RADII_CUN) {
    const cur = new Set(nearbyIndices(realPoints, sel, r));
    for (const x of prev) assert.ok(cur.has(x), `半徑 ${r} 缺少先前命中`);
    prev = cur;
  }
});

ok('下拉半徑清單為 0.5/1/2/3 寸', () => {
  assert.deepEqual([...NEARBY_RADII_CUN], [0.5, 1, 2, 3]);
});

console.log(`\n鄰近穴位 ${pass} 項：通過 ${pass}，失敗 0`);
