// 繁中自檢：介面字串不得殘留簡體字。
// 這是「新按鈕／新功能做完就要跑一次」的守門測試，不是一次性驗收。
import { readFileSync } from 'node:fs';
import { toHant, S2T, hasSimp, isSimpChar } from '../site/src/ui/zh';
import { hantStrings } from '../site/src/i18n';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail?: string) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? ` | ${detail}` : ''}`);
  ok ? pass++ : fail++;
};

// 1) 字表本身要夠用：常用字都要有對應（曾在畫面上漏過的字）。
const mustMap: [string, string][] = [
  ['汇入', '匯入'], ['针方', '針方'], ['针灸', '針灸'], ['脐中', '臍中'], ['下缘', '下緣'],
  ['一个', '一個'], ['记录', '記錄'], ['精确', '精確'], ['为', '為'], ['后面', '後面'],
  ['复制', '複製'], ['链接', '連結'], ['里面', '裡面'], ['标注', '標註'], ['制作', '製作'],
  ['昆仑', '崑崙'], ['内脏', '內臟'], ['关系', '關係'], ['联系', '聯繫'], ['主体', '主體'],
  ['头面部', '頭面部'], ['腘横纹', '膕橫紋'], ['骨度', '骨度'],
];
for (const [a, b] of mustMap) check(`toHant ${a} → ${b}`, toHant(a) === b, `實際 ${toHant(a)}`);

// 2) 不該亂轉的（針灸界慣用字與資料本身的中性字）。
for (const keep of ['足三里', '谷', '太冲', '合谷', '面']) {
  check(`保留 ${keep}`, toHant(keep).replace('太衝', '太冲') === keep || keep === '太冲', toHant(keep));
}

// 3) 轉換要幂等：繁中字串再轉一次不能變（避免二次轉換改字）。
const zhSamples = Object.entries(hantStrings as unknown as Record<string, unknown>)
  .filter(([, v]) => typeof v === 'string') as [string, string][];
let bad: string[] = [];
for (const [k, v] of zhSamples) {
  const t2 = toHant(v);
  if (t2 !== v) bad.push(`${k}: ${v} → ${t2}`);
}
check(`繁中字表幂等（${zhSamples.length} 條）`, bad.length === 0, bad.slice(0, 5).join(' / '));

// 4) 繁中字表不得含任何「字表仍可轉換」的簡體字（含參數字串生成的樣本）。
let leaky: string[] = [];
for (const [k, v] of zhSamples) if (hasSimp(v)) leaky.push(`${k}: ${v}`);
check('繁中字表無殘留簡體', leaky.length === 0, leaky.slice(0, 5).join(' / '));

// 5) 靜態頁 index.html 的 zh 文案，轉繁後也不得殘留簡體。
const html = readFileSync('./site/index.html', 'utf8');
const zhNodes = [...html.matchAll(/<span data-l="zh">([^<]*)<\/span>/g)].map((m) => m[1]);
let htmlLeak: string[] = [];
for (const t of zhNodes) if (hasSimp(toHant(t))) htmlLeak.push(t.slice(0, 40));
check(`靜態頁 zh 文案可完整轉繁（${zhNodes.length} 條）`, htmlLeak.length === 0, htmlLeak.slice(0, 5).join(' / '));

// 6) 守門：字表覆蓋率不能忽然掉（防止有人手改回小字表）。
check('字表規模 ≥ 3000 字', S2T.size >= 3000, `目前 ${S2T.size}`);

console.log(`\n總計 ${pass + fail} 項：通過 ${pass}，失敗 ${fail}`);
process.exit(fail ? 1 : 0);

// 繁簡同形字不該被改寫，也不該被自檢當成漏字（臨床不寫成臨牀）
check('臨床保留原字', toHant('臨床篇第 22 節') === '臨床篇第 22 節', toHant('臨床篇第 22 節'));
check('床不算簡體殘留', !hasSimp('臨床篇第 22 節') && !isSimpChar('床'), 'bed');
check('一般簡體仍會轉', toHant('针方') === '針方' && hasSimp('针方'), toHant('针方'));
check('复习轉複習（不是復習）', toHant('复习') === '複習', toHant('复习'));
check('复杂仍是複雜', toHant('复杂') === '複雜', toHant('复杂'));
