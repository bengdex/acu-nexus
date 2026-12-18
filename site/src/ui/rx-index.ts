// 穴 → 方 反查索引（V4）：由教材針方表即時生成，不另存一份真相。
// 只用於「證據」陳列：某穴出現在哪些方、那些方治什麼病；不寫成主治描述。
import { TEXTBOOK_RX, TEXTBOOK_DISEASES, type TextbookRx } from './rx-textbook';

/** 出現序（病名 → 方 id）作排序鍵，避免每次重算。 */
const order = new Map<string, number>();
for (const rx of TEXTBOOK_RX) {
  const d = TEXTBOOK_DISEASES.indexOf(rx.disease);
  order.set(rx.id, d * 1000 + Number(rx.id.replace(/\D/g, '')));
}

const BY_CODE = new Map<string, TextbookRx[]>();
for (const rx of TEXTBOOK_RX) {
  for (const code of new Set([...rx.main, ...rx.adjunct])) {
    const arr = BY_CODE.get(code) ?? [];
    arr.push(rx);
    BY_CODE.set(code, arr);
  }
}
for (const arr of BY_CODE.values()) {
  arr.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

/** 含此穴碼的教材方，已排序（同病相鄰 → 方序）。 */
export function rxForCode(code: string): TextbookRx[] {
  return BY_CODE.get(code) ?? [];
}

/** 卡片用的切片：前 limit 條、總數、是否還有更多。 */
export function rxIndexSlices(code: string, limit = 3): { shown: TextbookRx[]; total: number; more: number } {
  const all = rxForCode(code);
  return { shown: all.slice(0, limit), total: all.length, more: Math.max(0, all.length - limit) };
}

/** 方的顯示標題：病名 · 證型（無證型用方序）。 */
export function rxTitle(rx: TextbookRx, indexBase = 0): string {
  return rx.pattern ? `${rx.disease} · ${rx.pattern.replace(/[|｜]/g, ' ')}` : `${rx.disease} ${indexBase + 1}`;
}

/** 高頻穴排行（內部核對用，不上頁面）。 */
export function rxCodeFrequency(): [string, number][] {
  return [...BY_CODE.entries()].map(([c, arr]) => [c, arr.length] as [string, number])
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
