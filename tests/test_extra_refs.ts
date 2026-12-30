/**
 * 奇穴的參考點／參考經絡：奇穴不能離它命名的參考穴或參考經脈太遠。
 * 只守「大落差」：capMm 由現有落點實測距離加約三成餘量取整得來，不是定位微調依據。
 */
import { readFileSync } from 'node:fs';

let pass = 0;
const fails: string[] = [];
function check(name: string, ok: boolean, got?: unknown) {
  if (ok) pass++;
  else fails.push(`${name}${got === undefined ? '' : ` → ${JSON.stringify(got)}`}`);
}

type Extra = { name: string; members: { label: string; pos: [number, number, number] }[] };
type Ref = { name: string; kind?: 'point' | 'meridian'; refs: string[]; maxMm: number; capMm: number };

const extra = JSON.parse(readFileSync('data/extra-points.json', 'utf8')) as { items: Extra[] };
const doc = JSON.parse(readFileSync('data/extra-points-refs.v1.json', 'utf8')) as { version: string; note?: string; items: Ref[] };
const points = (JSON.parse(readFileSync('data/points.json', 'utf8')) as { points: { code: string; pos: [number, number, number] }[] }).points;

const byCode = new Map<string, [number, number, number][]>();
for (const p of points) {
  const a = byCode.get(p.code);
  if (a) a.push(p.pos); else byCode.set(p.code, [p.pos]);
}

check('參考表有 35 條', doc.items.length === 35, doc.items.length);
check('參考表說明寫明用途是防大落差', !!doc.note && doc.note.includes('大落差'), doc.note);

const names = new Set(extra.items.map((it) => it.name));
const unknown = doc.items.filter((r) => !names.has(r.name)).map((r) => r.name);
check('參考表的奇穴都在資料裡', unknown.length === 0, unknown);

const badRef = doc.items.flatMap((r) => r.kind === 'meridian'
  ? []
  : r.refs.filter((c) => !byCode.has(c)).map((c) => `${r.name}→${c}`));
check('參考穴碼都存在於 points.json', badRef.length === 0, badRef);

const badCap = doc.items.filter((r) => !(r.capMm >= r.maxMm && r.capMm <= 100)).map((r) => `${r.name}:${r.maxMm}/${r.capMm}`);
check('容忍上限高於實測、且不超過 100 mm', badCap.length === 0, badCap);

const tooFar: string[] = [];
for (const r of doc.items) {
  const it = extra.items.find((x) => x.name === r.name);
  if (!it) continue;
  for (const m of it.members) {
    const [x, , z] = m.pos;
    const d = r.kind === 'meridian'
      ? Math.abs(x)
      : Math.min(...r.refs.flatMap((c) => (byCode.get(c) ?? []).map((pos) => Math.hypot(pos[0] - x, pos[1] - m.pos[1], pos[2] - z))));
    if (d > r.capMm) tooFar.push(`${it.name}·${m.label}：${d.toFixed(1)} mm > ${r.capMm}`);
  }
}
check('每個落點都在參考點／參考經絡的容忍範圍內', tooFar.length === 0, tooFar);

// 夾脊以督脈為參考經絡，應貼著中線（半寸旁開），不能跑到側胸去
const jx = doc.items.find((r) => r.name === '夾脊');
check('夾脊以督脈為參考經脈', jx?.kind === 'meridian' && jx.refs.join() === 'GV', jx);

console.log(`extra-refs: ${pass} 項通過`);
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
