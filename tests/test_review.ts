import { INTERVALS, MAX_BOX, MASTER_STREAK, raTierOfDay, emptyStat, loadStats, saveStats, dueIds, grade, seedOf, rng, buildOptions, weakIds, lastWrongIds, mixDeck, todayKey, loadDaily, bumpDaily, typeStats } from '../site/src/ui/review';

let pass = 0;
const fails: string[] = [];
function check(name: string, ok: boolean, got?: unknown) {
  if (ok) pass++;
  else fails.push(`${name}${got === undefined ? '' : ` → ${JSON.stringify(got)}`}`);
}

const DAY = 86400000;
const t0 = 1_700_000_000_000;

// 間隔表
check('間隔為 1/3/5/7/14/28', INTERVALS.join(',') === '1,3,5,7,14,28', INTERVALS);

// 新卡沒記錄就到期
check('新卡到期', dueIds({}, ['A'], t0).length === 1);
check('未來卡不出現', dueIds({ A: { box: 2, due: t0 + DAY, seen: 1, right: 1, wrong: 0, last: t0 } }, ['A'], t0).length === 0);
check('到期卡出現', dueIds({ A: { box: 2, due: t0, seen: 1, right: 1, wrong: 0, last: t0 } }, ['A'], t0).length === 1);

// 答對升箱、答錯退箱
let s = grade({}, 'A', true, t0);
check('答對進第 1 箱', s.A.box === 1, s.A.box);
check('答對按 3 天排', s.A.due === t0 + 3 * DAY, s.A.due - t0);
s = grade(s, 'A', true, t0 + 3 * DAY);
check('再答對進第 2 箱，間隔 5 天', s.A.box === 2 && s.A.due === t0 + 3 * DAY + 5 * DAY, s.A.box);
s = grade(s, 'A', false, t0 + 9 * DAY);
check('答錯回第 0 箱、明天再看', s.A.box === 0 && s.A.due === t0 + 9 * DAY + DAY, s.A);
check('答錯累計', s.A.wrong === 1 && s.A.right === 2 && s.A.seen === 3, s.A);
check('答錯記為上次錯誤', s.A.lastOk === false, s.A.lastOk);
check('答對記為上次正確', grade(s, 'A', true, t0).A.lastOk === true);

// 到頂不再升
let top = { A: { box: MAX_BOX, due: t0, seen: 9, right: 9, wrong: 0, last: t0 } };
check('滿箱仍停在 28 天', grade(top, 'A', true, t0).A.box === MAX_BOX && grade(top, 'A', true, t0).A.due === t0 + 28 * DAY);

// 不改原物件
const before = { A: { box: 0, due: t0, seen: 0, right: 0, wrong: 0, last: 0 } };
const after = grade(before, 'A', true, t0);
check('grade 不改原物件', before.A.box === 0 && after.A.box === 1, before.A.box);

// 壞資料容錯
check('壞 JSON 當空', Object.keys(loadStats('{oops')).length === 0);
check('陣列當空', Object.keys(loadStats('[1,2]')).length === 0);
const mixed = loadStats(JSON.stringify({ A: { box: 99, due: 'x', seen: -3 }, B: 'nope' }));
check('越界箱夾回上限', mixed.A.box === MAX_BOX, mixed.A.box);
check('非數字 due 歸零', mixed.A.due === 0, mixed.A.due);
check('負數計數歸零', mixed.A.seen === 0, mixed.A.seen);
check('壞條目丟掉', !('B' in mixed));
check('舊資料沒有 lastOk 不算上次錯', loadStats(JSON.stringify({ A: { box: 1, due: 0, seen: 1, right: 1, wrong: 0 } })).A.lastOk === true);

// 未掌握與上次錯誤兩份名單
let w = grade({}, 'A', false, t0);
check('答錯後進未掌握', weakIds(w, ['A', 'B']).join() === 'A', weakIds(w, ['A', 'B']));
check('答錯後進上次錯誤', lastWrongIds(w, ['A', 'B']).join() === 'A');
w = grade(w, 'A', true, t0 + 1);
check('只答對一次還在未掌握（要連對兩次）', weakIds(w, ['A']).length === 1);
check('答對後不在上次錯誤', lastWrongIds(w, ['A']).length === 0);
w = grade(w, 'A', true, t0 + 2);
check('連對兩次才離開未掌握', weakIds(w, ['A']).length === 0);
check('連對兩次仍在排程裡（未畢業）', w.A.box === 2 && dueIds(w, ['A'], t0 + 2 + 5 * DAY).length === 1);
w = grade(w, 'A', false, t0 + 7);
check('再答錯又回未掌握與上次錯誤', weakIds(w, ['A']).length === 1 && lastWrongIds(w, ['A']).length === 1);
check('沒記錄的卡不進兩份名單', weakIds({}, ['A']).length === 0 && lastWrongIds({}, ['A']).length === 0);

// 選項：含正解、不重複、數量正確
const o = buildOptions('合谷', ['曲池', '手三里', '合谷', '內庭', '太衝'], 4, 42);
check('四個選項', o.options.length === 4, o.options.length);
check('正解只出現一次', o.options.filter((x) => x === '合谷').length === 1, o.options);
check('正解索引正確', o.options[o.answer] === '合谷', o.options[o.answer]);
check('干擾項去重', new Set(o.options).size === o.options.length);
check('同一種子結果相同', JSON.stringify(buildOptions('合谷', ['曲池', '手三里', '內庭', '太衝'], 4, 7)) === JSON.stringify(buildOptions('合谷', ['曲池', '手三里', '內庭', '太衝'], 4, 7)));
const few = buildOptions('合谷', ['曲池'], 4, 1);
check('干擾項不足就少給', few.options.length === 2 && few.options[few.answer] === '合谷', few);

// 種子穩定
check('種子同字串同值', seedOf('RX-TB-001') === seedOf('RX-TB-001'));
check('不同字串不同種子', seedOf('RX-TB-001') !== seedOf('RX-TB-002'));
const r1 = rng(11), r2 = rng(11);
check('rng 可重播', r1() === r2() && r1() === r2());

check('emptyStat 立即到期', emptyStat(t0).due === t0 && emptyStat(t0).box === 0);

// saveStats 不炸（無 localStorage 環境下直接跳過）
let saved = false;
try { saveStats({ A: emptyStat(t0) }); saved = true; } catch { saved = false; }
check('saveStats 不拋錯', saved);

// 每日計數：跨日歸零、只記當天
const d0 = { date: todayKey(t0), done: 0, right: 0 };
check('今日鍵是本地日期', /^\d{4}-\d{2}-\d{2}$/.test(todayKey(t0)), todayKey(t0));
const dA = bumpDaily(d0, true, t0);
const dB = bumpDaily(dA, false, t0 + 1000);
check('連答兩題計數', dB.done === 2 && dB.right === 1, dB);
check('跨日歸零', bumpDaily(dB, false, t0 + DAY).done === 1 && bumpDaily(dB, false, t0 + DAY).right === 0);
check('壞資料當空', loadDaily('{oops', t0).done === 0);
check('舊日期的紀錄不沿用', loadDaily(JSON.stringify({ date: '2000-01-01', done: 9, right: 9 }), t0).done === 0);
check('同日紀錄讀得回來', loadDaily(JSON.stringify(dB), t0).right === 1);

// 各型正確率：用 right/wrong 算，未答的型為 null
const stats2 = {
  'p:A': { box: 1, lastOk: true, due: t0, seen: 3, right: 2, wrong: 1, last: t0 },
  'x:1': { box: 0, lastOk: false, due: t0, seen: 1, right: 0, wrong: 1, last: t0 },
  'xl:1': { box: 1, lastOk: true, due: t0, seen: 2, right: 2, wrong: 0, last: t0 },
  'ra:R1': { box: 1, lastOk: false, due: t0, seen: 2, right: 1, wrong: 1, last: t0 },
  'pl:LU1': { box: 2, lastOk: true, due: t0, seen: 3, right: 2, wrong: 1, last: t0 },
  'rm:R1': { box: 2, lastOk: true, due: t0, seen: 2, right: 2, wrong: 0, last: t0 },
};
const ts = typeStats(stats2, ['p:A', 'p:B', 'pl:LU1', 'x:1', 'xl:1', 'xa:1', 'r:R1', 'ra:R1', 'rm:R1']);
check('型別順序照 MIX_ORDER', ts.map((r) => r.kind).join(',') === 'p,pl,x,xl,xa,r,ra,rm', ts.map((r) => r.kind));
check('奇穴定位型全對為 1', ts.find((r) => r.kind === 'xl')!.rate === 1);
check('未答型的正確率為 null', ts.find((r) => r.kind === 'xa')!.rate === null);
check('卡數統計到池子', ts.find((r) => r.kind === 'p')!.total === 2);
check('穴位型正確率 2/3', Math.abs(ts.find((r) => r.kind === 'p')!.rate! - 2 / 3) < 1e-9);
check('奇穴型全錯為 0', ts.find((r) => r.kind === 'x')!.rate === 0);
check('配穴型一半', Math.abs(ts.find((r) => r.kind === 'ra')!.rate! - 0.5) < 1e-9);
check('定位型 2/3', Math.abs(ts.find((r) => r.kind === 'pl')!.rate! - 2 / 3) < 1e-9);
check('加減型全對為 1', ts.find((r) => r.kind === 'rm')!.rate === 1);
check('空池回空表', typeStats({}, []).length === 0);

// 配穴難度三檔：依日期三天一循環，同一天不變
const cycl = [0, 1, 2].map((d) => raTierOfDay(t0 + d * DAY));
check('三日一循環，三檔都出現', new Set(cycl).size === 3, cycl);
check('檔位只在 easy／mid／hard 之中', cycl.every((k) => k === 'easy' || k === 'mid' || k === 'hard'), cycl);
check('同一天同一檔', raTierOfDay(t0) === raTierOfDay(t0 + 3600 * 1000));
check('第四天回到第一天的檔', raTierOfDay(t0 + 3 * DAY) === raTierOfDay(t0));

export const result = { pass, fails };
console.log(`review: ${pass} 項通過${fails.length ? `，${fails.length} 項失敗` : ''}`);
if (fails.length) { for (const f of fails) console.log('  FAIL', f); process.exitCode = 1; }

// 混合抽題：按類型輪替，類內順序不變
const deckIds = ['p:A', 'p:B', 'p:C', 'x:1', 'x:2', 'r:R1', 'rm:R1', 'xa:1'];
const deck6 = mixDeck(deckIds, 6);
check('混合抽題長度', deck6.length === 6, deck6);
check('混合抽題三類都出現', new Set(deck6.map((i) => i.slice(0, i.indexOf(':')))).size >= 3, deck6);
check('混合抽題不重複', new Set(deck6).size === 6, deck6);
check('第一題是穴位類', deck6[0] === 'p:A', deck6);
check('類內保持原序', deck6.filter((i) => i.startsWith('p:')).join(',') === 'p:A,p:B', deck6);
check('牌少不補空', mixDeck(['p:A', 'x:1'], 10).length === 2);
check('空池回空', mixDeck([], 10).length === 0);
