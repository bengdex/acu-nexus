// 「加減」穴位切分（site/src/ui/rx-modify.ts）
// 驗：基本切分、最長匹配、六經名排除、奇穴標記、實方抽樣、全 42 方覆蓋率
import { readFileSync } from 'node:fs';
import { splitModify, foldName, type ModifyDictEntry } from '../site/src/ui/rx-modify';
import { TEXTBOOK_RX } from '../site/src/ui/rx-textbook';

let pass = 0;
const ok = (cond: boolean, msg: string) => {
  if (!cond) { console.error(`✗ ${msg}`); process.exit(1); }
  pass++; console.log(`✓ ${msg}`);
};

const dict: ModifyDictEntry[] = [
  { name: '少商', code: 'LU11' },
  { name: '孔最', code: 'LU6' },
  { name: '足三里', code: 'ST36' },
  { name: '三里', code: 'ST36' },        // 短名：不得搶走「足三里」
  { name: '太阳', code: 'EX-HN5', extra: true },
  { name: '手太阳', code: 'SI' },        // 造一個經名假穴，驗排除邏輯
];

const parts = splitModify('咽痛加少商；咯血加孔最。', dict);
ok(parts.length === 5, `基本切分：段數 5（實際 ${parts.length}）`);
ok(parts[1].t === 'p' && (parts[1] as { v: string }).v === '少商', '第 2 段是少商');
ok(parts[3].t === 'p' && (parts[3] as { v: string }).v === '孔最', '第 4 段是孔最');
ok(parts[0].t === 's' && (parts[0] as { v: string }).v === '咽痛加', '第 1 段保原文「咽痛加」');

const long = splitModify('腹脹加足三里。', dict);
ok(long.filter((p) => p.t === 'p').length === 1, '足三里只切一段');
ok(long.some((p) => p.t === 'p' && (p as { v: string }).v === '足三里'), '最長匹配命中足三里');

const mer = splitModify('手太阳经循行處加太阳。', dict);
const names = mer.filter((p) => p.t === 'p').map((p) => (p as { v: string }).v);
ok(!names.includes('手太阳'), '「手太阳」不當穴位');
ok(names.filter((n) => n === '太阳').length === 1, '真正的太阳穴保留一段');
ok(mer.some((p) => p.t === 's' && (p as { v: string }).v === '手太阳经循行處加'), '「手太阳经…」留在文字段');

const exPart = splitModify('頭痛加太阳。', dict).find((p) => p.t === 'p') as { extra: boolean; code: string };
ok(exPart.extra === true && exPart.code === 'EX-HN5', '奇穴標 extra 並帶 EX 碼');

ok(splitModify('', dict).length === 0, '空字串回空陣列');
ok(foldName(' 足三里穴 ') === '足三里', 'foldName 去空白與尾「穴」');

// 實際資料：42 方逐一切，字典用 points.json + extra-points.json
const pts = JSON.parse(readFileSync('data/points.json', 'utf-8')).points as { name_zh: string; code: string }[];
const exs = JSON.parse(readFileSync('data/extra-points.json', 'utf-8')).items as { name: string; code: string }[];
const fullDict: ModifyDictEntry[] = [
  ...pts.map((p) => ({ name: p.name_zh, code: p.code })),
  ...exs.filter((e) => e.code).map((e) => ({ name: e.name, code: e.code, extra: true })),
];

const withMod = TEXTBOOK_RX.filter((r) => r.modify);
let hitPts = 0;
for (const r of withMod) {
  const ps = splitModify(r.modify, fullDict).filter((p) => p.t === 'p');
  hitPts += ps.length;
  console.log(`  ${r.id} ${r.modify} → ${ps.map((p) => (p as { v: string }).v).join('/') || '（無穴位）'}`);
}
ok(withMod.length > 0, `有加減的方 ${withMod.length} 個`);
ok(hitPts >= withMod.length, `加減共切出穴位 ${hitPts} 處，平均每方 ≥1（${(hitPts / withMod.length).toFixed(1)}）`);

// 抽樣：RX-TB-004 教材原文「咽痛加少商。」
const tb004 = TEXTBOOK_RX.find((r) => r.id === 'RX-TB-004')!;
const p004 = splitModify(tb004.modify, fullDict).filter((p) => p.t === 'p') as { v: string; code: string }[];
ok(p004.length === 1 && p004[0].code === 'LU11', `RX-TB-004 命中少商 LU11（實際 ${JSON.stringify(p004)}）`);

console.log(`\n全部通過：${pass} 項`);
