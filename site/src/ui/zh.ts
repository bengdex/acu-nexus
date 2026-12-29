// 繁簡互轉：字表來自 han-convert-data.ts（OpenCC 開放字表 + 本專案歧義字決策）。
// 轉換只作用在顯示與查詢字串上，資料檔一律保留簡體。
import { S2T_PAIRS, T2S_PAIRS, S2T_PHRASES } from './han-convert-data';

/** 把「簡繁\n簡繁\n…」表拆成 Map（按行取碼點，不用奇偶位移）。 */
function parsePairs(s: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const line of s.split('\n')) {
    const [a, b] = Array.from(line);
    if (a && b) m.set(a, b);
  }
  return m;
}

export const S2T = parsePairs(S2T_PAIRS);
export const T2S = parsePairs(T2S_PAIRS);

// 詞組先於單字套用，處理歧義字（複製、裏面、關係、標註…）。
const PHRASES: [string, string][] = [...S2T_PHRASES].sort((a, b) => b[0].length - a[0].length);

/**
 * 繁簡同形、或現代台灣已通用而不該改寫的字。
 * S2T 字表沿用 OpenCC，裡面有「床→牀」這類舊式用字；顯示時保留原字（臨床不寫成臨牀）。
 * 自檢（isSimpChar）與轉換（toHant）共用這份名單，兩邊才不會互相打臉。
 */
const KEEP_AS_IS = new Set(['床', '秘']);

/** 臨床用字：教材寫「吞嚥功能」，逐字轉換只會得到「吞咽」，故按詞組補回。 */
const EXTRA_PHRASES: [string, string][] = [['吞咽', '吞嚥']];

/** 這個字在繁體顯示時真的需要換掉嗎。 */
export const isSimpChar = (ch: string) => S2T.has(ch) && !KEEP_AS_IS.has(ch);

/** 簡體轉繁體（詞組優先，再逐字）。 */
export function toHant(s: string): string {
  let out = s;
  for (const [a, b] of PHRASES) if (out.includes(a)) out = out.split(a).join(b);
  for (const [a, b] of EXTRA_PHRASES) if (out.includes(a)) out = out.split(a).join(b);
  let acc = '';
  for (const ch of out) acc += KEEP_AS_IS.has(ch) ? ch : S2T.get(ch) ?? ch;
  return acc;
}

/** 把繁體查詢折回簡體，並去掉結尾的「穴」與空白、間隔號。 */
export function foldZh(input: string): string {
  const s = input.trim().replace(/[\s\u3000·・]/g, '').replace(/穴$/u, '');
  let out = '';
  for (const ch of s) out += T2S.get(ch) ?? ch;
  return out;
}

export const isZh = (lang: string) => lang === 'zh' || lang === 'zh-Hant';
/** 依語言回傳穴位名顯示用字：繁體模式轉繁，其餘原樣。 */
export const zhDisplay = (name: string, lang: string) => lang === 'zh-Hant' ? toHant(name) : name;
/** 名稱元素的 lang 標記。 */
export const zhLangAttr = (lang: string) => lang === 'zh-Hant' ? 'zh-Hant' : 'zh-Hans';

/** 這段顯示文字還殘留簡體字嗎（自檢與測試用）。 */
export const hasSimp = (s: string) => [...s].some((ch) => isSimpChar(ch));
