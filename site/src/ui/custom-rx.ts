// 自訂針方組合：成員＝現有針方穴碼聯集＋單一穴位。存本機 localStorage，可刪除；不進資料檔。

export interface CustomRx {
  id: string;
  name: string;
  codes: string[];
}

const KEY = 'acu361.customRx.v1';

/** 去重保序合併穴碼。 */
export function mergeCodes(base: string[], add: string[]): string[] {
  return [...new Set([...base, ...add.filter(Boolean)])];
}

export function newCustomId(): string {
  return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** 讀取本機自訂組合；storage 可注入便於測試。 */
export function loadCustomRx(storage: Storage | null = null): CustomRx[] {
  try {
    const raw = (storage ?? (typeof localStorage === 'undefined' ? null : localStorage))?.getItem(KEY);
    if (!raw) return [];
    const arr: unknown = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((x): x is { id: unknown; name: unknown; codes: unknown } =>
        !!x && typeof x === 'object' && typeof (x as { name: unknown }).name === 'string' && Array.isArray((x as { codes: unknown }).codes))
      .map((x) => ({
        id: String(x.id),
        name: String(x.name),
        codes: [...new Set((x.codes as unknown[]).filter((c): c is string => typeof c === 'string'))],
      }));
  } catch {
    return [];
  }
}

/** 寫回本機；storage 可注入便於測試。 */
export function persistCustomRx(list: CustomRx[], storage: Storage | null = null): void {
  try {
    (storage ?? (typeof localStorage === 'undefined' ? null : localStorage))?.setItem(KEY, JSON.stringify(list));
  } catch {
    /* 本機寫入失敗（隱私模式等）時靜默忽略 */
  }
}
