/**
 * 教材針方「加減」文字的穴位切分。
 *
 * 加減原文是一句話（「咽痛加少商；咯血加孔最」），穴位混在敘述裡。
 * 這裡把它切成「文字段 + 穴位段」，穴位段帶著穴碼，前端就能做成可點的標籤，
 * 不用逐方另外維護一份加減穴清單。
 *
 * 比對用折疊後的名字（去空白、去「穴」尾、繁轉簡），顯示仍用字典裡的原文。
 * 六經名（太陽、陽明…）在「手太陽」「太陽經」這種語境不是穴位，直接跳過。
 */

import { foldZh } from './zh';

export interface ModifyDictEntry {
  /** 顯示名（原文字，簡繁皆可） */
  name: string;
  /** 穴碼；奇穴用 EX- 開頭 */
  code: string;
  /** 是否為 361 穴以外的奇穴 */
  extra?: boolean;
}

/**
 * 這句加減文字算不算一張「加減」卡。
 * 教材加減有兩種寫法：舊章用「某症加某穴」，第七章多寫「某症配某穴」；
 * 兩者都收。純註記（「教材此處…」「見某某卡」）與無穴位的操作說明（「點刺出血」）不收。
 */
export function isModifyQuestion(text: string): boolean {
  const s = (text || '').trim();
  if (!s) return false;
  if (s.startsWith('教材') || s.includes('此方只列') || s.includes('見「') || s.includes('見“')) return false;
  return s.includes('加') || s.includes('配');
}

export type ModifyPart =
  | { t: 's'; v: string }
  | { t: 'p'; v: string; code: string; extra: boolean };

/** 折疊：去空白與間隔號、去尾「穴」、繁轉簡（字典裡奇穴名存繁體） */
export function foldName(s: string): string {
  return foldZh(s);
}

const MER_NAMES = new Set(['太阳', '阳明', '少阳', '太阴', '少阴', '厥阴']);
const MER_PREFIX = new Set(['手', '足']);

/**
 * @param text 加減原文（簡體，教材照錄）
 * @param dict 穴位字典（name 可為繁體，內部會折疊比對）
 */
export function splitModify(text: string, dict: ModifyDictEntry[]): ModifyPart[] {
  if (!text) return [];
  const items = dict
    .map((d) => ({ ...d, key: foldName(d.name) }))
    .filter((d) => d.key.length >= 2)
    .sort((a, b) => b.key.length - a.key.length);

  const out: ModifyPart[] = [];
  let buf = '';
  let i = 0;
  while (i < text.length) {
    let hit: { key: string; name: string; code: string; extra?: boolean } | null = null;
    for (const d of items) {
      if (!text.startsWith(d.key, i)) continue;
      const prev = i > 0 ? text[i - 1] : '';
      const next = text[i + d.key.length] ?? '';
      // 六經名：前接「手／足」或後接「經」時是經脈名，不是穴
      if (MER_NAMES.has(d.key) && (MER_PREFIX.has(prev) || next === '经' || next === '經')) continue;
      // 「手太陽」「足陽明」本身不是穴名條目，字典若有誤收也不切
      if (d.key.length > 2 && MER_PREFIX.has(d.key[0]) && MER_NAMES.has(d.key.slice(1))) continue;
      hit = d;
      break;
    }
    if (hit) {
      if (buf) { out.push({ t: 's', v: buf }); buf = ''; }
      // 顯示名一律取折疊後的簡體（奇穴字典存繁體），繁中模式再由 toHant 轉回
      out.push({ t: 'p', v: hit.key, code: hit.code, extra: !!hit.extra });
      i += hit.key.length;
    } else {
      buf += text[i];
      i++;
    }
  }
  if (buf) out.push({ t: 's', v: buf });
  return out;
}
