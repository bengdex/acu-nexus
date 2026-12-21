// 教材針方收藏（書籤）：只存方 id，不放任何方內容，改版後仍有效。
// 存在 localStorage；壞資料或舊版本 cookie 一律當空清單，不讓面板因存檔壞掉而白屏。

const KEY = 'acu-nexus.rx-fav.v1';

/** 讀收藏清單（去重、只留 RX-TB- 開頭的 id）。 */
export function loadFavs(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    const ids = raw.filter((x): x is string => typeof x === 'string' && /^RX-TB-\d+$/.test(x));
    return [...new Set(ids)];
  } catch {
    return [];
  }
}

/** 寫回；配額滿或私密模式不支援時靜默失敗（收藏只是便利，不影響資料）。 */
export function persistFavs(ids: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* 忽略 */
  }
}

/** 切換一方的收藏狀態，回傳新清單（保持加入序）。 */
export function toggleFav(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}
