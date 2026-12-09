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

/** 簡體轉繁體（詞組優先，再逐字）。 */
export function toHant(s: string): string {
  let out = s;
  for (const [a, b] of PHRASES) if (out.includes(a)) out = out.split(a).join(b);
  let acc = '';
  for (const ch of out) acc += S2T.get(ch) ?? ch;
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
export const hasSimp = (s: string) => [...s].some((ch) => S2T.has(ch));
