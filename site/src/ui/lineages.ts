// 門派（流派）定義層：新建／改名／改色／刪除，以及依門派篩選自訂穴。
// 純函式、不碰 DOM 與 localStorage，方便單元測試；UI 只負責渲染與呼叫。
// 唯讀判定以資料層為準：origin === 'builtin' 的門派不可改名、不可改色、不可刪除。

import { newAnnoId, type AnnoDoc, type AnnoPoint, type LineageDef, type AnnoOrigin } from './annotate';

/** 新建門派時自動輪替的色盤；刻意避開正經穴的十二經配色，避免在 3D 上混淆。 */
export const LINEAGE_COLORS = ['#c8553d', '#3d7ec8', '#2f8f6f', '#8a6fc8', '#c8973d', '#5b6b7c'];

/** 篩選條件：all＝全部自訂穴，none＝未指定門派，其餘視為門派 id。 */
export type LineageFilter = 'all' | 'none' | (string & {});

export type LineageError = 'empty-name' | 'not-found' | 'readonly';
export type LineageWarning = 'duplicate-name';

export interface LineageWriteResult {
  doc: AnnoDoc;
  /** 成功時為該門派 id；失敗時為 undefined。 */
  id?: string;
  error?: LineageError;
  /** 非阻斷提示：已有同名門派（名稱可重複，只提醒）。 */
  warning?: LineageWarning;
}

export function newLineageId(): string {
  return 'L' + newAnnoId().slice(1);
}

export function lineageById(doc: AnnoDoc, id: string | null | undefined): LineageDef | null {
  if (!id) return null;
  return doc.lineages.find((l) => l.id === id) ?? null;
}

/** 內建範本唯讀；未標 origin 視為個人門派（可編輯）。 */
export function isLineageReadOnly(l: LineageDef | null | undefined): boolean {
  return !!l && l.origin === 'builtin';
}

/** 單穴是否唯讀（範本穴）。S5 的 UI 灰化與刪除保護共用此判定。 */
export function isPointReadOnly(p: AnnoPoint | null | undefined): boolean {
  return !!p && p.origin === 'builtin';
}

function nextColor(doc: AnnoDoc): string {
  const used = new Set(doc.lineages.map((l) => l.color));
  const free = LINEAGE_COLORS.find((c) => !used.has(c));
  return free ?? LINEAGE_COLORS[doc.lineages.length % LINEAGE_COLORS.length];
}

function hasSameName(doc: AnnoDoc, name: string, exceptId?: string): boolean {
  const key = name.trim();
  return doc.lineages.some((l) => l.id !== exceptId && l.name.trim() === key);
}

/** 建立門派。名稱只做去空白與非空檢查，重名允許但回報 warning。 */
export function createLineage(
  doc: AnnoDoc,
  name: string,
  opts: { color?: string; note?: string; origin?: AnnoOrigin } = {},
): LineageWriteResult {
  const trimmed = name.trim();
  if (!trimmed) return { doc, error: 'empty-name' };
  const now = Date.now();
  const def: LineageDef = {
    id: newLineageId(),
    name: trimmed,
    color: opts.color || nextColor(doc),
    origin: opts.origin === 'builtin' ? 'builtin' : 'personal',
    ...(opts.note ? { note: opts.note } : {}),
    createdAt: now,
    updatedAt: now,
  };
  const next: AnnoDoc = { ...doc, lineages: [...doc.lineages, def] };
  return {
    doc: next,
    id: def.id,
    ...(hasSameName(next, trimmed, def.id) ? { warning: 'duplicate-name' as const } : {}),
  };
}

/** 改名；唯讀門派拒絕。 */
export function renameLineage(doc: AnnoDoc, id: string, name: string): LineageWriteResult {
  const target = lineageById(doc, id);
  if (!target) return { doc, error: 'not-found' };
  if (isLineageReadOnly(target)) return { doc, error: 'readonly' };
  const trimmed = name.trim();
  if (!trimmed) return { doc, error: 'empty-name' };
  const now = Date.now();
  const lineages = doc.lineages.map((l) => (l.id === id ? { ...l, name: trimmed, updatedAt: now } : l));
  const next: AnnoDoc = { ...doc, lineages };
  return { doc: next, id, ...(hasSameName(next, trimmed, id) ? { warning: 'duplicate-name' as const } : {}) };
}

/** 改色；唯讀門派拒絕。color 傳空字串代表清回預設。 */
export function setLineageColor(doc: AnnoDoc, id: string, color: string | null): LineageWriteResult {
  const target = lineageById(doc, id);
  if (!target) return { doc, error: 'not-found' };
  if (isLineageReadOnly(target)) return { doc, error: 'readonly' };
  const now = Date.now();
  const lineages = doc.lineages.map((l) => {
    if (l.id !== id) return l;
    const base: LineageDef = { id: l.id, name: l.name, origin: l.origin, createdAt: l.createdAt, updatedAt: now };
    const note = l.note;
    return { ...base, ...(note ? { note } : {}), ...(color ? { color } : {}) };
  });
  return { doc: { ...doc, lineages }, id };
}

/** 該門派下的自訂穴數量。 */
export function countPointsInLineage(points: AnnoPoint[], id: string): number {
  return points.filter((p) => p.lineage === id).length;
}

/** 刪除門派並解除其穴的歸屬（穴本身保留，不連帶刪穴）。 */
export function deleteLineage(doc: AnnoDoc, id: string): LineageWriteResult & { cleared: number } {
  const target = lineageById(doc, id);
  if (!target) return { doc, error: 'not-found', cleared: 0 };
  if (isLineageReadOnly(target)) return { doc, error: 'readonly', cleared: 0 };
  const now = Date.now();
  let cleared = 0;
  const points = doc.points.map((p) => {
    if (p.lineage !== id) return p;
    cleared++;
    const { lineage: _drop, ...rest } = p;
    return { ...rest, updatedAt: now } as AnnoPoint;
  });
  return { doc: { ...doc, lineages: doc.lineages.filter((l) => l.id !== id), points }, id, cleared };
}

/** 依門派篩選自訂穴；hidden 的點仍保留在結果中，由 3D 層自行決定是否顯示。 */
export function filterPoints(doc: AnnoDoc, filter: LineageFilter): AnnoPoint[] {
  if (filter === 'all') return doc.points;
  if (filter === 'none') return doc.points.filter((p) => !p.lineage);
  return doc.points.filter((p) => p.lineage === filter);
}

/** 單點是否符合當前篩選（供 3D 顯隱與透針端點判定共用）。 */
export function pointMatchesFilter(p: AnnoPoint, filter: LineageFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'none') return !p.lineage;
  return p.lineage === filter;
}

/** 篩選條件是否仍有效（門派被刪後回退到 all，避免列表一片空白）。 */
export function normalizeFilter(doc: AnnoDoc, filter: LineageFilter): LineageFilter {
  if (filter === 'all' || filter === 'none') return filter;
  return lineageById(doc, filter) ? filter : 'all';
}

/** 門派顯示色：未指定時回中性灰，供列表色點與 3D 標記共用。 */
export const LINEAGE_FALLBACK_COLOR = '#9aa3ad';

export function lineageColor(doc: AnnoDoc, id: string | null | undefined): string {
  return lineageById(doc, id)?.color ?? LINEAGE_FALLBACK_COLOR;
}

/** 該穴所屬門派的自訂色；未歸派或門派沒設色時回 null，由呼叫端退回預設配色。
 *  3D 標記與面板色點共用同一判定，避免兩處顏色不一致。 */
export function pointLineageColor(doc: AnnoDoc, p: AnnoPoint): string | null {
  const l = lineageById(doc, p.lineage);
  return l?.color ?? null;
}
