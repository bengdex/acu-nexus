// 人工標註資料庫（V2）：單穴／透針／穴組三類基礎標註，獨立 ID 互相引用，座標不重複建立。
// V2 加門派層（單門派）；V3 把門派改為多值 lineages（一穴可跨派），其餘不變。
// 只存本機 localStorage 與 JSON 匯入匯出，不寫入正式 361 穴資料檔；未人工核對的定位不作正式定位。
// 模型直線距離為 mm 幾何距離，不可當一寸；寸數以骨度分寸資料或教材備註為準。

export type AnnoSide = 'L' | 'R' | 'M';
export type Vec3 = [number, number, number];
export type AnnoRole = 'main' | 'aux';

/** 來源層：builtin＝內建範本（唯讀）；personal＝使用者自建（可編輯）。 */
export type AnnoOrigin = 'builtin' | 'personal';

/** 門派（流派）定義。id 為權威識別，名稱可重複。 */
export interface LineageDef {
  id: string;
  name: string;
  /** 十六進位色值，供 3D 標記與面板著色。 */
  color?: string;
  note?: string;
  /** 範本門派唯讀；個人門派可改可刪。 */
  origin: AnnoOrigin;
  createdAt: number;
  updatedAt: number;
}

/** 端點引用：既有穴碼 code，或已標單穴 annoId；V1 不開放純自訂位置當端點。 */
export interface AnnoEndpoint { code?: string; annoId?: string }

/** 單穴的參考點：既有穴位或已標單穴，附定位說明。 */
export interface AnnoRef { kind: 'point' | 'anno'; code?: string; annoId?: string; note?: string }

export interface AnnoPoint {
  id: string;
  kind: 'point';
  name: string;
  side: AnnoSide;
  pos: Vec3;
  refs: AnnoRef[];
  note: string;
  source: string;
  hidden: boolean;
  /** 'ref'＝參考點（解剖標誌、自定基準），非正式穴位；未標即普通單穴。 */
  tag?: 'ref';
  /** 雙側配對：同一穴的左右兩點共用同一 pairId；無此欄位即單側。 */
  pairId?: string;
  /** V3：門派歸屬可多值（一個穴可同時屬幾個流派），值為 AnnoDoc.lineages 的 id；空即未指定。 */
  lineages?: string[];
  /** 穴組名（如「腕順」）；批量匯入時帶入，供分組瀏覽，不參與 3D 呈現。 */
  grp?: string;
  /** 教材分區鍵（head_neck／chest_abdomen／back／upper_limb／lower_limb）；內建奇穴才有。 */
  block?: string;
  /** 主治：自訂穴的常見主治，多條以「；」分隔；正經穴不填，沿用資料集。 */
  ind?: string;
  /** V2：自訂穴代號（非 361 WHO 穴碼，例如 WX1）。正經穴沿用正規穴碼，不填此欄。 */
  code?: string;
  /** V2：來源層。builtin 唯讀，personal 可編輯；未標視為 personal。 */
  origin?: AnnoOrigin;
  createdAt: number;
  updatedAt: number;
}

/** 鏡像側別：L↔R，正中線 M 維持 M。 */
export function mirrorSide(side: AnnoSide): AnnoSide {
  if (side === 'L') return 'R';
  if (side === 'R') return 'L';
  return 'M';
}

export interface AnnoThrough {
  id: string;
  kind: 'through';
  name: string;
  from: AnnoEndpoint;
  to: AnnoEndpoint;
  note: string;
  source: string;
  hidden: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface AnnoGroupItem { ref: string; role: AnnoRole }

export interface AnnoGroup {
  id: string;
  kind: 'group';
  name: string;
  items: AnnoGroupItem[];
  note: string;
  hidden: boolean;
  createdAt: number;
  updatedAt: number;
}

/** 區域標註的形狀：多邊形（四神聰的方形圍界、三角灸的三角）、縱帶（夾脊沿脊旁的一條帶）。 */
export type AnnoAreaShape = 'polygon' | 'band';

/** 區域標註：用一片貼皮的範圍表示「這一塊」，不是離散的點。 */
export interface AnnoArea {
  id: string;
  kind: 'area';
  name: string;
  shape: AnnoAreaShape;
  /** polygon＝輪廓頂點（依序）；band＝中心線折點。世界座標，單位 mm。 */
  pts: Vec3[];
  /** band 的帶寬（mm）；polygon 不用。 */
  width?: number;
  color?: string;
  note: string;
  source: string;
  hidden: boolean;
  origin?: AnnoOrigin;
  /** 屬於此區域的成員點 id，供面板展開與搜尋。 */
  items?: string[];
  createdAt: number;
  updatedAt: number;
}

export type AnnoEntity = AnnoPoint | AnnoThrough | AnnoGroup | AnnoArea;

export interface AnnoDoc {
  /** 1＝V1 舊檔（無門派）；2＝單門派；3＝多門派。記憶體與匯出一律升到 3。 */
  version: 1 | 2 | 3;
  lineages: LineageDef[];
  points: AnnoPoint[];
  throughs: AnnoThrough[];
  groups: AnnoGroup[];
  /** 區域標註（貼皮的一片範圍）。舊檔讀入時補空陣列，不影響 v3 相容。 */
  areas: AnnoArea[];
}

export const ANNO_SCHEMA_VERSION = 3;
/** V3 主鍵；V2／V1 舊鍵只讀不刪，搬移後仍保留一份。 */
export const ANNO_KEY = 'acu-nexus.annotations.v3';
const LEGACY_KEYS = ['acu-nexus.annotations.v2', 'acu361.annotations.v1'] as const;
/** 覆寫匯入前的自動備份鍵。 */
export const ANNO_BACKUP_KEY = 'acu-nexus.annotations.v3.bak';

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isSide = (x: unknown): x is AnnoSide => x === 'L' || x === 'R' || x === 'M';
const isRole = (x: unknown): x is AnnoRole => x === 'main' || x === 'aux';
const str = (x: unknown): string => (typeof x === 'string' ? x : '');

export function newAnnoId(): string {
  return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function emptyDoc(): AnnoDoc {
  return { version: ANNO_SCHEMA_VERSION, lineages: [], points: [], throughs: [], groups: [], areas: [] };
}

function sanitizeOrigin(x: unknown): AnnoOrigin {
  return x === 'builtin' ? 'builtin' : 'personal';
}

function sanitizeLineage(x: unknown): LineageDef | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (!str(o.name)) return null;
  const now = Date.now();
  return {
    id: str(o.id) || 'L' + newAnnoId().slice(1),
    name: str(o.name),
    ...(str(o.color) ? { color: str(o.color) } : {}),
    ...(str(o.note) ? { note: str(o.note) } : {}),
    origin: sanitizeOrigin(o.origin),
    createdAt: isNum(o.createdAt) ? o.createdAt : now,
    updatedAt: isNum(o.updatedAt) ? o.updatedAt : now,
  };
}

function sanitizePos(x: unknown): Vec3 | null {
  if (!Array.isArray(x) || x.length !== 3 || !x.every(isNum)) return null;
  return [x[0], x[1], x[2]];
}

function sanitizeEndpoint(x: unknown): AnnoEndpoint | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const code = str(o.code) || undefined;
  const annoId = str(o.annoId) || undefined;
  if (!code && !annoId) return null;
  return { ...(code ? { code } : {}), ...(annoId ? { annoId } : {}) };
}

function sanitizeRef(x: unknown): AnnoRef | null {
  const ep = sanitizeEndpoint(x);
  if (!ep) return null;
  const o = x as Record<string, unknown>;
  const kind = ep.annoId ? 'anno' : 'point';
  return { kind, ...(ep.code ? { code: ep.code } : {}), ...(ep.annoId ? { annoId: ep.annoId } : {}), note: str(o.note) || undefined };
}

/** 讀檔時把舊版單值 lineage 與新版陣列統一成陣列，並去重、去掉空值。 */
function pointLineageIds(o: Record<string, unknown>): string[] | null {
  const raw = Array.isArray(o.lineages) ? o.lineages : str(o.lineage) ? [str(o.lineage)] : [];
  const ids = raw.filter((x): x is string => typeof x === 'string' && !!x.trim()).map((x) => x.trim());
  return [...new Set(ids)].length ? [...new Set(ids)] : null;
}

function sanitizePoint(x: unknown): AnnoPoint | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const pos = sanitizePos(o.pos);
  if (!pos || !str(o.name)) return null;
  const now = Date.now();
  const linIds = pointLineageIds(o) ?? undefined;
  return {
    id: str(o.id) || newAnnoId(),
    kind: 'point',
    name: str(o.name),
    side: isSide(o.side) ? o.side : 'M',
    pos,
    refs: Array.isArray(o.refs) ? o.refs.map(sanitizeRef).filter((r): r is AnnoRef => !!r) : [],
    ...(o.tag === 'ref' ? { tag: 'ref' as const } : {}),
    ...(str(o.pairId) ? { pairId: str(o.pairId) } : {}),
    ...(linIds ? { lineages: linIds } : {}),
    ...(str(o.grp) ? { grp: str(o.grp) } : {}),
    ...(str(o.ind) ? { ind: str(o.ind) } : {}),
    ...(str(o.code) ? { code: str(o.code) } : {}),
    origin: sanitizeOrigin(o.origin),
    note: str(o.note),
    source: str(o.source),
    hidden: o.hidden === true,
    createdAt: isNum(o.createdAt) ? o.createdAt : now,
    updatedAt: isNum(o.updatedAt) ? o.updatedAt : now,
  };
}

function sanitizeThrough(x: unknown): AnnoThrough | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const from = sanitizeEndpoint(o.from);
  const to = sanitizeEndpoint(o.to);
  if (!from || !to || !str(o.name)) return null;
  const now = Date.now();
  return {
    id: str(o.id) || newAnnoId(),
    kind: 'through',
    name: str(o.name),
    from, to,
    note: str(o.note),
    source: str(o.source),
    hidden: o.hidden === true,
    createdAt: isNum(o.createdAt) ? o.createdAt : now,
    updatedAt: isNum(o.updatedAt) ? o.updatedAt : now,
  };
}

function sanitizeGroup(x: unknown): AnnoGroup | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (!str(o.name)) return null;
  const items = Array.isArray(o.items)
    ? o.items.map((it): AnnoGroupItem | null => {
        if (!it || typeof it !== 'object') return null;
        const r = it as Record<string, unknown>;
        const ref = str(r.ref);
        return ref ? { ref, role: isRole(r.role) ? r.role : 'main' } : null;
      }).filter((i): i is AnnoGroupItem => !!i)
    : [];
  const now = Date.now();
  return {
    id: str(o.id) || newAnnoId(),
    kind: 'group',
    name: str(o.name),
    items,
    note: str(o.note),
    hidden: o.hidden === true,
    createdAt: isNum(o.createdAt) ? o.createdAt : now,
    updatedAt: isNum(o.updatedAt) ? o.updatedAt : now,
  };
}

function sanitizeArea(x: unknown): AnnoArea | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (!str(o.name)) return null;
  const pts = Array.isArray(o.pts)
    ? o.pts.map(sanitizePos).filter((p): p is Vec3 => !!p)
    : [];
  if (pts.length < (o.shape === 'band' ? 2 : 3)) return null;
  const now = Date.now();
  return {
    id: str(o.id) || newAnnoId(),
    kind: 'area',
    name: str(o.name),
    shape: o.shape === 'band' ? 'band' : 'polygon',
    pts,
    ...(isNum(o.width) && o.width > 0 ? { width: o.width } : {}),
    ...(str(o.color) ? { color: str(o.color) } : {}),
    note: str(o.note),
    source: str(o.source),
    hidden: o.hidden === true,
    origin: sanitizeOrigin(o.origin),
    ...(Array.isArray(o.items) ? { items: o.items.filter((i): i is string => typeof i === 'string' && !!i) } : {}),
    createdAt: isNum(o.createdAt) ? o.createdAt : now,
    updatedAt: isNum(o.updatedAt) ? o.updatedAt : now,
  };
}

/** 讀取本機標註；storage 可注入便於測試。畸形條目過濾，舊版/空值回預設文件。 */
function readSafely(st: Storage, key: string): string | null {
  try { return st.getItem(key); } catch { return null; }
}

function parseDoc(raw: string | null): AnnoDoc | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== 'object') return null;
    return {
      version: ANNO_SCHEMA_VERSION,
      lineages: Array.isArray((v as Record<string, unknown>).lineages)
        ? ((v as Record<string, unknown>).lineages as unknown[]).map(sanitizeLineage).filter((l): l is LineageDef => !!l)
        : [],
      points: Array.isArray((v as Record<string, unknown>).points)
        ? ((v as Record<string, unknown>).points as unknown[]).map(sanitizePoint).filter((p): p is AnnoPoint => !!p)
        : [],
      throughs: Array.isArray((v as Record<string, unknown>).throughs)
        ? ((v as Record<string, unknown>).throughs as unknown[]).map(sanitizeThrough).filter((p): p is AnnoThrough => !!p)
        : [],
      groups: Array.isArray((v as Record<string, unknown>).groups)
        ? ((v as Record<string, unknown>).groups as unknown[]).map(sanitizeGroup).filter((p): p is AnnoGroup => !!p)
        : [],
      areas: Array.isArray((v as Record<string, unknown>).areas)
        ? ((v as Record<string, unknown>).areas as unknown[]).map(sanitizeArea).filter((p): p is AnnoArea => !!p)
        : [],
    };
  } catch {
    return null;
  }
}

/** 讀取本機標註；storage 可注入便於測試。舊鍵（V1）可讀，搬進新鍵後舊鍵保留不刪。 */
export function loadDoc(storage: Storage | null = null): AnnoDoc {
  const st = storage ?? (typeof localStorage === 'undefined' ? null : localStorage);
  if (!st) return emptyDoc();
  const current = parseDoc(readSafely(st, ANNO_KEY));
  if (current) return current;
  for (const key of LEGACY_KEYS) {
    const legacy = parseDoc(readSafely(st, key));
    if (legacy) {
      persistDoc(legacy, st);   // 升級後雙寫新鍵
      return legacy;            // 舊鍵留著當保險
    }
  }
  return emptyDoc();
}

/** 寫回本機；storage 可注入。一律寫 schema 2。 */
export function persistDoc(doc: AnnoDoc, storage: Storage | null = null): void {
  try {
    (storage ?? (typeof localStorage === 'undefined' ? null : localStorage))?.setItem(
      ANNO_KEY, JSON.stringify({ ...doc, version: ANNO_SCHEMA_VERSION }),
    );
  } catch {
    /* 隱私模式等寫入失敗靜默忽略 */
  }
}

/** 匯出 JSON 字串（含 schema 版本）。
 *  預設剔除內建層實體（origin==='builtin'：教材奇穴、內建範本），因為它每次載入都會從資料檔重建，
 *  寫進個人檔只會造成重複；需要完整快照時傳 { includeBuiltin: true }。
 *  引用（點的 refs、穴組成員、透針端點）一律保留：內建點 id 穩定且會重建，指向它的組合在匯入後照樣成立。 */
export function exportJSON(doc: AnnoDoc, opts: { includeBuiltin?: boolean } = {}): string {
  const keep = opts.includeBuiltin ? doc : {
    ...doc,
    points: (doc.points ?? []).filter((p) => p.origin !== 'builtin'),
    areas: (doc.areas ?? []).filter((a) => a.origin !== 'builtin'),
  };
  return JSON.stringify({ ...keep, version: ANNO_SCHEMA_VERSION }, null, 2);
}

/** 匯入 JSON：格式不符時拋錯，訊息供 UI 提示。 */
export function importJSON(text: string): AnnoDoc {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error('invalid-json'); }
  if (!raw || typeof raw !== 'object') throw new Error('invalid-doc');
  const o = raw as Record<string, unknown>;
  const v = o.version;
  if (v !== undefined && v !== 1 && v !== 2 && v !== 3) throw new Error('version-mismatch');
  const doc: AnnoDoc = {
    version: ANNO_SCHEMA_VERSION,
    lineages: Array.isArray(o.lineages) ? o.lineages.map(sanitizeLineage).filter((l): l is LineageDef => !!l) : [],
    points: Array.isArray(o.points) ? o.points.map(sanitizePoint).filter((p): p is AnnoPoint => !!p) : [],
    throughs: Array.isArray(o.throughs) ? o.throughs.map(sanitizeThrough).filter((p): p is AnnoThrough => !!p) : [],
    groups: Array.isArray(o.groups) ? o.groups.map(sanitizeGroup).filter((p): p is AnnoGroup => !!p) : [],
    areas: Array.isArray(o.areas) ? o.areas.map(sanitizeArea).filter((p): p is AnnoArea => !!p) : [],
  };
  if (!doc.points.length && !doc.throughs.length && !doc.groups.length && Array.isArray(o.points) === false) throw new Error('invalid-doc');
  return doc;
}

/** 附加匯入：把 incoming 併進 base，所有傳入實體改發新 ID，並同步改寫內部引用（透針端點、穴組成員、參考點）。
 *  門派按 id 併入，base 同名同 id 者優先。 */
export function appendDoc(base: AnnoDoc, incoming: AnnoDoc): { doc: AnnoDoc; added: number } {
  const idMap = new Map<string, string>();
  const reg = (id: string) => { if (!idMap.has(id)) idMap.set(id, newAnnoId()); };
  incoming.points.forEach((p) => reg(p.id));
  incoming.throughs.forEach((t) => reg(t.id));
  incoming.groups.forEach((g) => reg(g.id));
  for (const a of incoming.areas ?? []) reg(a.id);

  const mapEp = (e: AnnoEndpoint): AnnoEndpoint => {
    const id = e.annoId && idMap.get(e.annoId);
    if (!id) return { ...e };
    return { ...(e.code ? { code: e.code } : {}), annoId: id };
  };

  const points = incoming.points.map((p) => ({
    ...p,
    id: idMap.get(p.id)!,
    refs: p.refs.map((r) => {
      const id = r.annoId && idMap.get(r.annoId);
      return id ? { ...r, annoId: id } : { ...r };
    }),
  }));
  const throughs = incoming.throughs.map((t) => ({
    ...t,
    id: idMap.get(t.id)!,
    from: mapEp(t.from),
    to: mapEp(t.to),
  }));
  const groups = incoming.groups.map((g) => ({
    ...g,
    id: idMap.get(g.id)!,
    items: g.items.map((it) => (idMap.has(it.ref) ? { ...it, ref: idMap.get(it.ref)! } : { ...it })),
  }));

  const areas = (incoming.areas ?? []).map((a) => ({
    ...a,
    id: idMap.get(a.id)!,
    ...(a.items ? { items: a.items.map((r) => idMap.get(r) ?? r) } : {}),
  }));

  const lineages: LineageDef[] = [...(base.lineages ?? [])];
  for (const l of incoming.lineages ?? []) {
    if (!lineages.some((x) => x.id === l.id)) lineages.push({ ...l });
  }

  const doc: AnnoDoc = {
    version: ANNO_SCHEMA_VERSION,
    lineages,
    points: [...base.points, ...points],
    throughs: [...base.throughs, ...throughs],
    groups: [...base.groups, ...groups],
    areas: [...(base.areas ?? []), ...areas],
  };
  return { doc, added: points.length + throughs.length + groups.length + areas.length };
}

/** 依 ID 查實體（單穴/透針/穴組）。 */
export function entityById(doc: AnnoDoc, id: string): AnnoEntity | null {
  return doc.points.find((p) => p.id === id)
    ?? doc.throughs.find((t) => t.id === id)
    ?? doc.groups.find((g) => g.id === id)
    ?? null;
}

/** 兩點模型幾何直線距離（mm）。僅供參考，非骨度寸。 */
export function distMm(a: Vec3, b: Vec3): number {
  const dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
