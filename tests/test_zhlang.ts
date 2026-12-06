// 繁簡三態驗收：反向轉換 + 既有搜索回歸
import { readFileSync } from 'node:fs';
import { searchCodes } from '../site/src/ui/search';
import { toHant, zhDisplay, foldZh } from '../site/src/ui/zh';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, expect?: string, got?: string) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${expect ? ` | 期望 ${expect}，實際 ${got}` : ''}`);
  ok ? pass++ : fail++;
};

// 1) 反向字表
check('风池→風池', toHant('风池') === '風池', '風池', toHant('风池'));
check('尺泽→尺澤', toHant('尺泽') === '尺澤', '尺澤', toHant('尺泽'));
check('手阳明大肠经→手陽明大腸經', toHant('手阳明大肠经') === '手陽明大腸經', '手陽明大腸經', toHant('手阳明大肠经'));
check('经脉→經脈', toHant('经脉') === '經脈', '經脈', toHant('经脉'));
check('足三里（里不強轉）', toHant('足三里') === '足三里', '足三里', toHant('足三里'));
check('台（不強轉）', toHant('台') === '台', '台', toHant('台'));
check('昆仑→崑崙', toHant('昆仑') === '崑崙', '崑崙', toHant('昆仑'));
check('zhDisplay 簡態不轉', zhDisplay('风池', 'zh') === '风池');
check('zhDisplay 繁態轉繁', zhDisplay('风池', 'zh-Hant') === '風池');
check('foldZh 雙向一致：風池→风池→風池', foldZh('風池') === '风池' && toHant(foldZh('風池')) === '風池');

// 2) 既有搜索回歸
const data = JSON.parse(readFileSync('./data/points.json', 'utf8'));
const codes = data.points.map((p: any) => ({
  code: p.code, meridian: p.meridian, index: p.index,
  pinyin: p.name_pinyin, zh: p.name_zh, ids: [p.id],
}));
const atlas: any = { codes };
const cases: [string, string][] = [
  ['風池', 'GB20'], ['尺澤', 'LU5'], ['內關', 'PC6'], ['太衝', 'LR3'], ['崑崙', 'BL60'],
  ['陰陵泉', 'SP9'], ['鳩尾', 'CV15'], ['攢竹', 'BL2'], ['顴髎', 'SI18'], ['靈道', 'HT4'],
  ['風池穴', 'GB20'], ['太冲', 'LR3'], ['阴陵泉', 'SP9'], ['列缺', 'LU7'], ['合谷', 'LI4'],
  ['LU7', 'LU7'], ['lieque', 'LU7'],
];
for (const [q, want] of cases) {
  const got = searchCodes(atlas, q, 5);
  check(`搜索 "${q}"`, got.some((c: any) => c.code === want), want, got[0]?.code ?? '(無)');
}
const empty = searchCodes(atlas, '这套穴不存在', 5);
check('空結果 0 筆', empty.length === 0, '0', String(empty.length));

console.log(`\n總計 ${pass + fail} 項：通過 ${pass}，失敗 ${fail}`);
process.exit(fail ? 1 : 0);
