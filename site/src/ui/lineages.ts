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

/** 該穴的門派清單（容錯：舊資料可能只有單值，統一由 point's lineages 提供）。 */
export function pointLineages(p: AnnoPoint): string[] {
  return p.lineages ?? [];
}

/** 該穴是否屬於指定門派。 */
export function pointInLineage(p: AnnoPoint, id: string): boolean {
  return pointLineages(p).includes(id);
}

/** 該門派下的自訂穴數量。 */
export function countPointsInLineage(points: AnnoPoint[], id: string): number {
  return points.filter((p) => pointInLineage(p, id)).length;
}

/** 刪除門派並解除其穴的歸屬（穴本身保留，不連帶刪穴）。 */
export function deleteLineage(doc: AnnoDoc, id: string): LineageWriteResult & { cleared: number } {
  const target = lineageById(doc, id);
  if (!target) return { doc, error: 'not-found', cleared: 0 };
  if (isLineageReadOnly(target)) return { doc, error: 'readonly', cleared: 0 };
  const now = Date.now();
  let cleared = 0;
  const points = doc.points.map((p) => {
    if (!pointInLineage(p, id)) return p;
    cleared++;
    const rest = pointLineages(p).filter((x) => x !== id);
    const next: AnnoPoint = { ...p, updatedAt: now };
    if (rest.length) next.lineages = rest; else delete next.lineages;
    return next;
  });
  return { doc: { ...doc, lineages: doc.lineages.filter((l) => l.id !== id), points }, id, cleared };
}

/** 依門派篩選自訂穴；hidden 的點仍保留在結果中，由 3D 層自行決定是否顯示。 */
export function filterPoints(doc: AnnoDoc, filter: LineageFilter): AnnoPoint[] {
  if (filter === 'all') return doc.points;
  if (filter === 'none') return doc.points.filter((p) => !pointLineages(p).length);
  return doc.points.filter((p) => pointInLineage(p, filter));
}

/** 單點是否符合當前篩選（供 3D 顯隱與透針端點判定共用）。 */
export function pointMatchesFilter(p: AnnoPoint, filter: LineageFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'none') return !pointLineages(p).length;
  return pointInLineage(p, filter);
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
  const ids = pointLineages(p);
  for (const id of ids) {
    const c = lineageById(doc, id)?.color;
    if (c) return c;
  }
  return null;
}

/** 該穴各門派的顏色（依掛載順序，最多三段），供 3D 環分色使用。 */
export function pointLineageColors(doc: AnnoDoc, p: AnnoPoint): string[] {
  return pointLineages(p).slice(0, 3).map((id) => lineageColor(doc, id));
}

/** 把穴加入門派（已在其中則原樣返回）。 */
export function addLineageToPoint(doc: AnnoDoc, pointId: string, id: string): AnnoDoc {
  const points = doc.points.map((p) => {
    if (p.id !== pointId || pointInLineage(p, id)) return p;
    return { ...p, lineages: [...pointLineages(p), id], updatedAt: Date.now() };
  });
  return { ...doc, points };
}

/** 把穴從門派移除（只解除該項，其餘門派與穴本身不受影響）。 */
export function removeLineageFromPoint(doc: AnnoDoc, pointId: string, id: string): AnnoDoc {
  const now = Date.now();
  const points = doc.points.map((p) => {
    if (p.id !== pointId) return p;
    const rest = pointLineages(p).filter((x) => x !== id);
    const next: AnnoPoint = { ...p, updatedAt: now };
    if (rest.length) next.lineages = rest; else delete next.lineages;
    return next;
  });
  return { ...doc, points };
}
