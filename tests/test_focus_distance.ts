/**
 * 標註點聚焦距離：驗證「大部位退遠、小部位不貼臉、極端視窗有上下限」。
 */
import { annoFocusDistance } from '../site/src/ui/focus';

let bad = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { console.log('  ok  ' + name); return; }
  bad++; console.error('  FAIL ' + name + (detail ? ' — ' + detail : ''));
}

// 手部（部位對角約 380 mm）：比舊固定值 420 遠，避免貼臉
const hand = annoFocusDistance(380, 24, 1.4);
check('hand > 420', hand > 420, String(hand));
check('hand ≤ 900', hand <= 900, String(hand));

// 背部（對角約 640 mm）：明顯退遠，看得到周邊結構
const back = annoFocusDistance(640, 24, 1.4);
check('back ≥ 900', back >= 900, String(back));
check('back > hand', back > hand, `${back} vs ${hand}`);

// 頭面（對角約 430 mm）
const head = annoFocusDistance(430, 24, 1.4);
check('head between hand and back', head >= hand && head <= back, String(head));

// 直式手機視窗（aspect 0.5）：畫面窄，必須退更遠
const portrait = annoFocusDistance(380, 24, 0.5);
check('portrait farther than landscape', portrait > hand, `${portrait} vs ${hand}`);

// 上下限
check('never below 420', annoFocusDistance(20, 24, 1.4) >= 420, String(annoFocusDistance(20, 24, 1.4)));
check('never above 1150', annoFocusDistance(4000, 24, 1.4) <= 1150, String(annoFocusDistance(4000, 24, 1.4)));
check('unknown part uses default', annoFocusDistance(0, 24, 1.4) > 420, String(annoFocusDistance(0, 24, 1.4)));

if (bad) { console.error(`\n${bad} 項失敗`); process.exit(1); }
console.log('\n標註聚焦距離 全部通過');
