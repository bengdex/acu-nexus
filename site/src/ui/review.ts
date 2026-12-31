/**
 * 複習卡排程：箱式間隔重複（1、3、5、7、14、28 天）。
 *
 * 這一層只管「什麼時候該再看一次」與「選項怎麼挑」，不碰 DOM、不碰題目文案，
 * 所以可以單獨測。統計存在本機（localStorage），壞資料一律當空，不讓面板白屏。
 */

export const INTERVALS = [1, 3, 5, 7, 14, 28] as const;
export const MAX_BOX = INTERVALS.length - 1;
export const MASTER_STREAK = 2;

/** 配穴題難度三檔，依日期三天一循環（易→中→難）。 */
export const RA_TIERS = ['easy', 'mid', 'hard'] as const;
export type RaTier = (typeof RA_TIERS)[number];

/** 今天該出哪一檔，只看日期，同一天重開不變。 */
export function raTierOfDay(now = Date.now()): RaTier {
  const day = Math.floor(now / 86400000);
  return RA_TIERS[((day % 3) + 3) % 3];
}
const KEY = 'acu-nexus.review.v1';
const DAY = 86400000;

export interface Stat {
  /** 目前在第幾箱（0 起） */
  box: number;
  /** 連續答對次數；答錯歸零。用來判「已掌握」，與箱號分開記 */
  streak: number;
  /** 上一次作答是否正確；舊資料沒有這個欄位時視為 true，免得全部被列進「上次答錯」 */
  lastOk: boolean;
  /** 下次到期時間（毫秒） */
  due: number;
  seen: number;
  right: number;
  wrong: number;
  /** 最後作答時間 */
  last: number;
}

export type Stats = Record<string, Stat>;

export function emptyStat(now = Date.now()): Stat {
  return { box: 0, streak: 0, lastOk: true, due: now, seen: 0, right: 0, wrong: 0, last: 0 };
}

function sane(n: unknown, fallback: number): number {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : fallback;
}

/** 讀本機統計；任何一格壞掉就丟掉那一格，不整體報廢。 */
export function loadStats(raw?: string | null): Stats {
  const text = raw ?? (typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY));
  if (!text) return {};
  let obj: unknown;
  try { obj = JSON.parse(text); } catch { return {}; }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out: Stats = {};
  for (const [id, v] of Object.entries(obj as Record<string, unknown>)) {
    if (!id || !v || typeof v !== 'object') continue;
    const o = v as Record<string, unknown>;
    out[id] = {
      box: Math.min(MAX_BOX, Math.floor(sane(o.box, 0))),
      // 舊資料沒有 streak：從箱號推回（已升過箱視為已達標），寧可少列、不多列
      streak: typeof o.streak === 'number' ? Math.min(99, Math.floor(sane(o.streak, 0))) : Math.min(MASTER_STREAK, Math.floor(sane(o.box, 0))),
      lastOk: o.lastOk === false ? false : true,
      due: sane(o.due, 0),
      seen: Math.floor(sane(o.seen, 0)),
      right: Math.floor(sane(o.right, 0)),
      wrong: Math.floor(sane(o.wrong, 0)),
      last: sane(o.last, 0),
    };
  }
  return out;
}

export function saveStats(stats: Stats): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(stats));
}

/** 到期且看得到的卡：沒記錄過的算「新卡」，也該出現在今天。 */
export function dueIds(stats: Stats, ids: string[], now = Date.now()): string[] {
  return ids.filter((id) => {
    const s = stats[id];
    return !s || s.due <= now;
  });
}

/**
 * 作答後的新統計（不修改傳入物件）。
 * 答對升一箱並按該箱間隔排下次；答錯退回第 0 箱，明天再看。
 */
export function grade(stats: Stats, id: string, ok: boolean, now = Date.now()): Stats {
  const prev = stats[id] ?? emptyStat(now);
  const box = ok ? Math.min(MAX_BOX, prev.box + 1) : 0;
  const streak = ok ? Math.min(99, prev.streak + 1) : 0;
  const next: Stat = {
    box,
    streak,
    lastOk: ok,
    due: now + INTERVALS[box] * DAY,
    seen: prev.seen + 1,
    right: prev.right + (ok ? 1 : 0),
    wrong: prev.wrong + (ok ? 0 : 1),
    last: now,
  };
  return { ...stats, [id]: next };
}

/** 以字串算一個穩定種子，讓同一張卡的選項順序每次一樣（測試與重播都靠這個）。 */
export function seedOf(s: string): number {
  let h = 2166136261;
  for (const ch of s) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 固定種子的亂數（mulberry32），給選項洗牌用。 */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 挑干擾項並把正解插進固定位置。
 * pool 需已去掉正解；不足 n 個就回傳現有數量（寧可少一項，也不重複同一個字串）。
 */
export function buildOptions(answer: string, pool: string[], n: number, seed: number): { options: string[]; answer: number } {
  const uniq = [...new Set(pool.filter((p) => p && p !== answer))];
  const rand = rng(seed);
  for (let i = uniq.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [uniq[i], uniq[j]] = [uniq[j], uniq[i]];
  }
  const picks = uniq.slice(0, Math.max(0, n - 1));
  const options = [...picks];
  const at = Math.floor(rand() * (options.length + 1));
  options.splice(at, 0, answer);
  return { options, answer: at };
}

/**
 * 未掌握：答錯過、而且還沒連對兩次。
 * 連對兩次（streak 到 MASTER_STREAK）才離開名單，但卡片照箱式間隔繼續複習，不畢業。
 */
export function weakIds(stats: Stats, ids: string[]): string[] {
  return ids.filter((id) => {
    const s = stats[id];
    return !!s && s.wrong > 0 && s.streak < MASTER_STREAK;
  });
}

/** 上次答錯：最近一次作答是錯的，不論之後排到哪一箱之前都先列著。 */
export function lastWrongIds(stats: Stats, ids: string[]): string[] {
  return ids.filter((id) => stats[id]?.lastOk === false);
}

/**
 * 一輪十題的類型配額：卡池有多種題型（穴位、奇穴、針方…）時，
 * 單純照到期順序取前十會整輪都是同一類，所以按類型輪替取牌。
 *
 * 類內順序不動，因此「上次答錯 → 未掌握 → 其他」的優先序仍然有效；
 * 某一類抽完就跳過，不會卡住。
 */
const MIX_ORDER = ['p', 'pl', 'x', 'xl', 'xa', 'r', 'ra', 'rm'];

function kindOf(id: string): string {
  const i = id.indexOf(':');
  return i > 0 ? id.slice(0, i) : 'p';
}

export function mixDeck(ids: string[], n: number, order: string[] = MIX_ORDER): string[] {
  const buckets = new Map<string, string[]>();
  for (const id of ids) {
    const k = kindOf(id);
    const arr = buckets.get(k);
    if (arr) arr.push(id); else buckets.set(k, [id]);
  }
  const keys = [...order.filter((k) => buckets.has(k)), ...[...buckets.keys()].filter((k) => !order.includes(k))];
  const out: string[] = [];
  while (out.length < n) {
    let moved = false;
    for (const k of keys) {
      const arr = buckets.get(k)!;
      const next = arr.shift();
      if (next === undefined) continue;
      out.push(next);
      moved = true;
      if (out.length >= n) break;
    }
    if (!moved) break;
  }
  return out;
}

/** 每日牌組上限：到期回顧幾張、沒答過的新卡幾張。 */
export const DAILY_RECALL = 30;
export const DAILY_FRESH = 10;

/**
 * 今日牌組：到期卡（箱號小的先，同箱按到期時間）最多 DAILY_RECALL 張，
 * 加上沒答過的新卡按當天種子洗牌最多 DAILY_FRESH 張。
 * 已經存過 ids 就沿用它（同一天重開同一組），只濾掉卡池裡已經不存在的 id。
 */
export function dailyDeck(stats: Stats, ids: string[], saved: string[] = [], now = Date.now()): string[] {
  const pool = new Set(ids);
  const kept = saved.filter((id) => pool.has(id));
  if (kept.length) return kept;
  const due = ids
    .filter((id) => { const s = stats[id]; return !!s && s.due <= now; })
    .sort((a, b) => (stats[a].box - stats[b].box) || (stats[a].due - stats[b].due) || (a < b ? -1 : 1))
    .slice(0, DAILY_RECALL);
  const take = new Set(due);
  const fresh: string[] = [];
  const r = rng(seedOf(todayKey(now)));
  for (const id of ids) {
    if (stats[id] || take.has(id)) continue;
    const j = Math.floor(r() * (fresh.length + 1));
    fresh.splice(j, 0, id);
  }
  return [...due, ...fresh.slice(0, DAILY_FRESH)];
}

/**
 * 每日作答計數：只記「今天答了幾題、對了幾個」，跨日自動歸零。
 * 和排程統計分開存，因為排程是跨日的長期狀態，日計數每天都要重來。
 */
const DKEY = 'acu-nexus.review.daily.v1';

export interface Daily {
  /** 本地日期 YYYY-MM-DD */
  date: string;
  done: number;
  right: number;
  /** 今天這一組牌的 id，存下來讓同一天重開時還是同一組 */
  ids: string[];
}

export function todayKey(now = Date.now()): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function loadDaily(raw?: string | null, now = Date.now()): Daily {
  const fresh: Daily = { date: todayKey(now), done: 0, right: 0, ids: [] };
  const text = raw ?? (typeof localStorage === 'undefined' ? null : localStorage.getItem(DKEY));
  if (!text) return fresh;
  try {
    const o = JSON.parse(text) as Partial<Daily>;
    if (typeof o.date !== 'string' || o.date !== fresh.date) return fresh;
    const ids = Array.isArray(o.ids) ? o.ids.filter((x): x is string => typeof x === 'string') : [];
    return { date: fresh.date, done: sane(o.done, 0), right: sane(o.right, 0), ids };
  } catch {
    return fresh;
  }
}

export function saveDaily(d: Daily): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(DKEY, JSON.stringify(d));
}

/** 記一題；跨日就先歸零再記。 */
export function bumpDaily(d: Daily, ok: boolean, now = Date.now()): Daily {
  const base = d.date === todayKey(now) ? d : { date: todayKey(now), done: 0, right: 0, ids: [] };
  return { date: base.date, done: base.done + 1, right: base.right + (ok ? 1 : 0), ids: base.ids };
}

/** 一種題型的統計列。rate 為 null 表示這一型還沒答過，不是 0 分。 */
export interface KindStat {
  kind: string;
  /** 卡池裡這一型有幾張 */
  total: number;
  right: number;
  wrong: number;
  /** 正確率 0–1；沒答過為 null */
  rate: number | null;
}

/**
 * 按題型統計正確率。順序照 MIX_ORDER，卡池裡沒有的型不列。
 * 這裡用 right/wrong 而不是 seen：seen 含「出過但沒答」，會把正確率壓低。
 */
export function typeStats(stats: Stats, ids: string[], order: string[] = MIX_ORDER): KindStat[] {
  const m = new Map<string, KindStat>();
  for (const id of ids) {
    const k = kindOf(id);
    let row = m.get(k);
    if (!row) { row = { kind: k, total: 0, right: 0, wrong: 0, rate: null }; m.set(k, row); }
    row.total++;
    const s = stats[id];
    if (s) { row.right += s.right; row.wrong += s.wrong; }
  }
  for (const row of m.values()) {
    const n = row.right + row.wrong;
    row.rate = n > 0 ? row.right / n : null;
  }
  const keys = [...order.filter((k) => m.has(k)), ...[...m.keys()].filter((k) => !order.includes(k))];
  return keys.map((k) => m.get(k)!);
}
