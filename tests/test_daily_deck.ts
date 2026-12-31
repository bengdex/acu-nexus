/**
 * 每日牌組：到期先、新卡按日種子，同一天重開同一組。
 */
import { DAILY_FRESH, DAILY_RECALL, dailyDeck, emptyStat, grade, type Stats } from '../site/src/ui/review.ts';

let pass = 0;
const fails: string[] = [];
function check(name: string, ok: boolean, got?: unknown) {
  if (ok) pass++;
  else fails.push(`${name}${got === undefined ? '' : ` → ${JSON.stringify(got)}`}`);
}

const DAY = 86400000;
const now = Date.UTC(2027, 0, 1, 2, 0, 0);
const ids = Array.from({ length: 200 }, (_, i) => `p:C${i + 1}`);

let stats: Stats = {};
for (let i = 0; i < 40; i++) stats[ids[i]] = { ...emptyStat(now - 3 * DAY), box: 2, due: now - DAY };
for (let i = 40; i < 60; i++) stats[ids[i]] = { ...emptyStat(now - DAY), box: 0, due: now + DAY }; // 未到期

const deck = dailyDeck(stats, ids, [], now);
const dueN = Math.min(DAILY_RECALL, 40);
check('到期卡先出且不超過上限', deck.filter((id) => stats[id] && stats[id].due <= now).length === dueN, deck.length);
check('到期卡落在牌組前段', deck.slice(0, dueN).every((id) => stats[id] && stats[id].due <= now));
check('新卡不超過上限', deck.length - dueN === DAILY_FRESH, deck.length);
check('新卡不含已到手但未到期的卡', !deck.some((id) => stats[id] && stats[id].due > now));
check('牌組內不重複', new Set(deck).size === deck.length, deck.length);

const again = dailyDeck(stats, ids, [], now);
check('同一天再算一次結果一樣', JSON.stringify(again) === JSON.stringify(deck));

const saved = deck.slice(0, 5);
check('存過的牌組沿用', JSON.stringify(dailyDeck(stats, ids, saved, now)) === JSON.stringify(saved));
const withGone = [...saved, 'p:ZZZ'];
check('存過的牌組會濾掉卡池裡不存在的 id', JSON.stringify(dailyDeck(stats, ids, withGone, now)) === JSON.stringify(saved));

const nextDay = dailyDeck(stats, ids, [], now + DAY);
check('跨日重新洗新卡（順序不同）', JSON.stringify(nextDay.slice(dueN)) !== JSON.stringify(deck.slice(dueN)));
check('跨日仍然只有到期卡與新卡上限', nextDay.length === dueN + DAILY_FRESH, nextDay.length);

// 答對一張 → 升箱、到期日推後，隔天不再出現在到期段
const g = grade(stats, ids[0], true, now);
check('答對後該卡當天不再列入到期段', dailyDeck(g, ids, [], now + 1000).indexOf(ids[0]) < 0 || dailyDeck(g, ids, [], now + 1000).indexOf(ids[0]) >= dueN);

console.log(`daily-deck: ${pass} 項通過`);
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
