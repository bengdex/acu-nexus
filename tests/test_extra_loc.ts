/**
 * 奇穴位置句（data/extra-points.json 的 loc 欄）：條數、來源、寫法一致。
 * 資料層只存簡體；顯示由 zhDisplay 轉繁，所以這裡不比對繁體寫法。
 */
import { readFileSync } from 'node:fs';

let pass = 0;
const fails: string[] = [];
function check(name: string, ok: boolean, got?: unknown) {
  if (ok) pass++;
  else fails.push(`${name}${got === undefined ? '' : ` → ${JSON.stringify(got)}`}`);
}

type Item = {
  num: number; name: string; code: string; kind: 'one' | 'group'; part: string; fen: string;
  ind: string; page: string; loc?: string; partLabel?: string; locSource?: string;
  members: { label: string; side: string; pos: [number, number, number] }[];
};

const doc = JSON.parse(readFileSync('data/extra-points.json', 'utf8')) as {
  version: string; source?: string; note?: string; items: Item[];
};
const items = doc.items;

check('奇穴 41 條目', items.length === 41, items.length);

const noLoc = items.filter((it) => !it.loc || !it.loc.trim()).map((it) => it.name);
check('每條都有位置句', noLoc.length === 0, noLoc);

const badEnd = items.filter((it) => it.loc && !it.loc.trim().endsWith('。')).map((it) => it.name);
check('位置句以句號收尾', badEnd.length === 0, badEnd);

const tooShort = items.filter((it) => it.loc && it.loc.trim().length < 5).map((it) => it.name);
check('位置句不短於 5 字', tooShort.length === 0, tooShort);

const l = items.map((it) => (it.loc ?? '').trim());
check('位置句不重複', new Set(l).size === l.length, l.length - new Set(l).size);

const noLabel = items.filter((it) => !it.partLabel).map((it) => it.name);
check('每條都有部位標籤', noLabel.length === 0, noLabel);

// 印堂：國標 EX-HN3，位置寫「兩眉頭之間中點」，不併督脈、不寫 GV29 作為穴碼
const yt = items.find((it) => it.name === '印堂');
check('印堂在資料裡', !!yt);
check('印堂穴碼為 EX-HN3', yt?.code === 'EX-HN3', yt?.code);
check('印堂位置寫兩眉頭之間', !!yt?.loc && yt.loc.includes('眉頭') && yt.loc.includes('中點'), yt?.loc);
check('印堂為正中線單點', yt?.kind === 'one' && yt?.members.length === 1 && yt.members[0].side === 'M', yt?.members.length);
check('印堂標國標來源', !!yt?.locSource && yt.locSource.includes('GB/T 12346'), yt?.locSource);

// 來源與邊界要寫清楚：位置是讀書用概略位置，不作臨床定位
check('note 說明概略位置與不作臨床定位', !!doc.note && doc.note.includes('不作臨床下針定位'), doc.note);
check('source 指到教材與國標', !!doc.source && doc.source.includes('針灸學') && doc.source.includes('GB/T 12346'), doc.source);
check('版本已升到 1.1', doc.version === '1.1', doc.version);

// 先分部位：宣告在頭頸的穴，落點就必須落在頭頸的高度帶裡，不能跑到腳上。
// 包絡是 PARTS 的放寬版（頸與骶正好跨在 head/backWaist/thigh 的分界線上，故 y 帶各讓 40–60 mm），
// 只抓「跑錯部位」這種大落差，不管幾毫米的微調。
type Band = { ymin: number; ymax: number; axmin?: number; axmax?: number };
const BANDS: Record<string, Band> = {
  head: { ymin: 1430, ymax: 1800 },
  chestAbdomen: { ymin: 880, ymax: 1470, axmax: 200 },
  backWaist: { ymin: 780, ymax: 1560, axmax: 200 },
  upperArm: { ymin: 1060, ymax: 1480, axmin: 120 },
  forearm: { ymin: 800, ymax: 1120, axmin: 120 },
  hand: { ymin: 580, ymax: 850, axmin: 120 },
  thigh: { ymin: 440, ymax: 920, axmax: 200 },
  knee: { ymin: 370, ymax: 490, axmax: 200 },
  lowerLeg: { ymin: 40, ymax: 420, axmax: 200 },
  foot: { ymin: -50, ymax: 90 },
};
const wrongPart = items.flatMap((it) => {
  const b = BANDS[it.part];
  if (!b) return [{ n: `${it.name}`, why: `part ${it.part} 沒有包絡` }];
  return it.members.flatMap((m) => {
    const [x, y, z] = m.pos;
    const ax = Math.max(Math.abs(x), Math.abs(z));
    const bad = y < b.ymin || y > b.ymax
      || (b.axmin !== undefined && ax < b.axmin)
      || (b.axmax !== undefined && ax > b.axmax);
    return bad ? [{ n: `${it.name}·${m.label}`, why: `${it.part} 應在 y ${b.ymin}–${b.ymax}${b.axmin !== undefined ? `、ax ≥ ${b.axmin}` : ''}${b.axmax !== undefined ? `、ax ≤ ${b.axmax}` : ''}，實為 y ${Math.round(y)}、ax ${Math.round(ax)}` }] : [];
  });
});
check('每個落點都落在宣告部位的包絡內（頭部穴不會跑到腳上）', wrongPart.length === 0, wrongPart);

// 再補一層：落點離最近的 361 穴不遠，奇穴不會憑空長在體外
// （實測最遠 58 mm：肩前→中府；頸百勞、夾脊頸段、腰奇落在部位分界線上，屬分區慣例，不算落差）
const p361 = JSON.parse(readFileSync('data/points.json', 'utf8')) as { points: { name_zh: string; pos: [number, number, number] }[] };
const near = (v: [number, number, number]) => {
  let best = Infinity;
  let who = '';
  for (const q of p361.points) {
    const dd = Math.hypot(q.pos[0] - v[0], q.pos[1] - v[1], q.pos[2] - v[2]);
    if (dd < best) { best = dd; who = q.name_zh; }
  }
  return { best, who };
};
const far = items.flatMap((it) => it.members
  .map((m) => ({ n: `${it.name}·${m.label}`, d: near(m.pos).best, who: near(m.pos).who }))
  .filter((x) => x.d > 120));
check('每個落點離最近 361 穴不超過 120 mm', far.length === 0, far);

const outOfBody = items.flatMap((it) => it.members
  .map((m) => ({ n: `${it.name}·${m.label}`, y: m.pos[1] }))
  .filter((x) => x.y < 0 || x.y > 1800));
check('落點高度在人體範圍內', outOfBody.length === 0, outOfBody);

// 每個位置的落點座標都是三個有限數（新加的條目也不能缺座標）
const badPos = items.filter((it) => it.members.some((m) => !Array.isArray(m.pos) || m.pos.length !== 3 || m.pos.some((v) => !Number.isFinite(v)))).map((it) => it.name);
check('落點座標齊全', badPos.length === 0, badPos);

console.log(`extra-loc: ${pass} 項通過`);
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
