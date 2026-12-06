// 骨度分寸分區驗收：資料完整性 + RulerSet 分區篩選
import { readFileSync } from 'node:fs';
import { RulerSet } from '../site/src/viewer/rulers';
import type { Atlas } from '../site/src/data';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` | ${detail}` : ''}`);
  ok ? pass++ : fail++;
};

const data = JSON.parse(readFileSync('./site/public/data/rulers.json', 'utf8'));
const rulers = data.rulers;

// 1) 資料完整性
check('共 27 條分寸', rulers.length === 27, `實際 ${rulers.length}`);
const regions = [...new Set(rulers.map((r: any) => r.region))];
check('共 5 個分區', regions.length === 5, regions.join(', '));
check('每條 cun 為正數', rulers.every((r: any) => r.cun > 0));
check('每個實例都有端點與長度', rulers.every((r: any) =>
  r.instances.every((i: any) => i.a.length === 3 && i.b.length === 3 && i.length_mm > 0)));

// 2) RulerSet 分區篩選（構造只需要 atlas.rulers）
const set = new RulerSet({ rulers: data } as Atlas, '#2a2622');
const expected: Record<string, number> = {
  'head and face': 4, 'chest and abdomen': 4, 'back': 1, 'upper limb': 4, 'lower limb': 14,
};
for (const region of Object.keys(expected)) {
  const n = set.setRegion(region);
  const vis = set.groups.filter((g) => g.group.visible).length;
  check(`篩選 ${region} 只顯示 ${expected[region]} 條`, n === expected[region] && vis === expected[region],
    `回傳 ${n}，可見 ${vis}`);
  const sample = set.groups.find((g) => g.ruler.region === region)!;
  check(`isRulerVisible 對該區為真`, set.isRulerVisible(sample.ruler.id));
  const other = set.groups.find((g) => g.ruler.region !== region)!;
  check(`isRulerVisible 對別區為假`, !set.isRulerVisible(other.ruler.id));
}
const all = set.setRegion(null);
check('設為 null 顯示全部 27 條', all === 27 && set.groups.every((g) => g.group.visible), `回傳 ${all}`);

console.log(`\n骨度分区分區 ${pass + fail} 項：通過 ${pass}，失敗 ${fail}`);
process.exit(fail ? 1 : 0);
