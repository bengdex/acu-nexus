// 繁中搜索驗收測試：直接呼叫 searchCodes()，不經瀏覽器
import { readFileSync } from 'node:fs';
import { searchCodes } from '../site/src/ui/search';

const data = JSON.parse(readFileSync('./data/points.json', 'utf8'));
const codes = data.points.map((p: any) => ({
  code: p.code, meridian: p.meridian, index: p.index,
  pinyin: p.name_pinyin, zh: p.name_zh, ids: [p.id],
}));
const atlas: any = { codes };

const cases: [string, string, string][] = [
  // 繁體輸入
  ['風池', 'GB20', '繁中'], ['尺澤', 'LU5', '繁中'], ['內關', 'PC6', '繁中'],
  ['太衝', 'LR3', '繁中'], ['崑崙', 'BL60', '繁中'], ['陰陵泉', 'SP9', '繁中'],
  ['鳩尾', 'CV15', '繁中'], ['攢竹', 'BL2', '繁中'], ['顴髎', 'SI18', '繁中'],
  ['靈道', 'HT4', '繁中'], ['風池穴', 'GB20', '繁體+後綴'],
  // 繁簡混輸
  ['太冲', 'LR3', '簡體'], ['阴陵泉', 'SP9', '簡體'],
  // 簡體回歸
  ['列缺', 'LU7', '簡體'], ['合谷', 'LI4', '簡體'],
  ['LU7', 'LU7', '穴位碼'], ['lieque', 'LU7', '拼音'],
];

let pass = 0, fail = 0;
for (const [q, want, kind] of cases) {
  const got = searchCodes(atlas, q, 5);
  const ok = got.some((c: any) => c.code === want);
  const top = got[0] ? `${got[0].code} ${got[0].zh}` : '(無結果)';
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${kind.padEnd(7)} "${q}" -> 期望 ${want}，首位 ${top}`);
  ok ? pass++ : fail++;
}
// 查無結果
const empty = searchCodes(atlas, '这套穴不存在', 5);
console.log(`${empty.length === 0 ? 'PASS' : 'FAIL'}  空結果  "这套穴不存在" -> ${empty.length} 筆`);
if (empty.length === 0) pass++; else fail++;

console.log(`\n總計 ${cases.length + 1} 項：通過 ${pass}，失敗 ${fail}`);
process.exit(fail ? 1 : 0);
