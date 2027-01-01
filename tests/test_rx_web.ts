/**
 * 網絡科普方：77 方、六種來源（五種網站科普、一種診療指南），與教材方分層。
 * 資料只照錄來源，穴名一律轉成站內穴碼；阿是穴沒有固定位置，只記文字。
 */
import { readFileSync } from 'node:fs';
import { WEB_RX, WEB_RX_SOURCES, WEB_RX_DISEASES } from '../site/src/ui/rx-web.ts';

let pass = 0;
const fails: string[] = [];
function check(name: string, ok: boolean, got?: unknown) {
  if (ok) pass++;
  else fails.push(`${name}${got === undefined ? '' : ` → ${JSON.stringify(got)}`}`);
}

type Item = {
  id: string; disease: string; pattern: string; note: string; ashi: boolean;
  main: { name: string; code: string; kind: string }[];
  adjunct: { name: string; code: string; kind: string }[];
  source: string; sourceType: 'web' | 'guideline';
};
const doc = JSON.parse(readFileSync('data/rx-web.v1.json', 'utf8')) as {
  version: string; counts: Record<string, number>; sources: typeof WEB_RX_SOURCES; items: Item[];
};
const items = doc.items;

check('version 1.0', doc.version === '1.0', doc.version);
check('77 方、20 病', items.length === 77 && doc.counts.diseases === 20, doc.counts);
check('六種來源：五科普一指南',
  doc.counts.sources === 6 && doc.counts.web === 5 && doc.counts.guideline === 1, doc.counts);
check('方 id 不重複', new Set(items.map((i) => i.id)).size === 77);
check('每方都指到一個存在的來源', items.every((i) => doc.sources.some((s) => s.id === i.source)));

const kinds = new Set(doc.sources.map((s) => s.type));
check('來源型別只有 web 與 guideline', kinds.size === 2 && kinds.has('web') && kinds.has('guideline'), [...kinds]);

const emptyCode = items.flatMap((i) => [...i.main, ...i.adjunct]).filter((p) => !p.code);
check('每個穴都轉成了站內穴碼（361 或奇穴）', emptyCode.length === 0, emptyCode.slice(0, 3));
const kindsOfPoints = new Set(items.flatMap((i) => [...i.main, ...i.adjunct]).map((p) => p.kind));
check('穴碼分 361 穴與奇穴兩種', [...kindsOfPoints].sort().join(',') === 'extra,point', [...kindsOfPoints]);

check('用阿是穴的方標了 ashi', doc.counts.ashi === 18 && items.filter((i) => i.ashi).length === 18, doc.counts.ashi);
check('阿是穴不入穴碼（只在文字裡）', !items.some((i) => [...i.main, ...i.adjunct].some((p) => p.name.includes('阿是'))));

// 資料是簡體，站內繁中模式由 toHant 即時轉；穴名要跟站內穴表一字不差
const pts = JSON.parse(readFileSync('data/points.json', 'utf8')) as { points: { code: string; name_zh: string }[] };
const extras = JSON.parse(readFileSync('data/extra-points.json', 'utf8')) as { items: { name: string }[] };
const known = new Map(pts.points.map((p) => [p.code, p.name_zh]));
for (const e of extras.items) if (!known.has('')) known.set(`extra:${e.name}`, e.name);
const drifted = items.flatMap((i) => [...i.main, ...i.adjunct])
  .filter((p) => (p.kind === 'point' ? known.get(p.code) !== p.name : !extras.items.some((e) => e.name === p.name)));
check('穴名與站內穴表一致（简体、非自譯）', drifted.length === 0, drifted.slice(0, 3));

// 站內靜態表要與資料檔同步
check('靜態表 77 方', WEB_RX.length === 77, WEB_RX.length);
check('靜態表病序與資料一致',
  JSON.stringify(WEB_RX_DISEASES) === JSON.stringify([...new Set(items.map((i) => i.disease))]));
check('靜態表來源同六條', WEB_RX_SOURCES.length === 6, WEB_RX_SOURCES.length);
check('靜態表每方的穴與資料檔一致',
  WEB_RX.every((r, i) => r.main.length === items[i].main.length && r.adjunct.length === items[i].adjunct.length));
check('靜態表帶來源型別', WEB_RX.every((r) => r.sourceType === 'web' || r.sourceType === 'guideline'));

console.log(`rx-web: ${pass} 項通過（77 方／20 病／6 來源）`);
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
