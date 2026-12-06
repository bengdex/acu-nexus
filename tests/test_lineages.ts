// V2 S3 驗收：門派定義層——新建／改名／改色／刪除（解除歸屬）、唯讀範本保護、篩選與回退
import assert from 'node:assert';
import { emptyDoc, type AnnoDoc, type AnnoPoint } from '../site/src/ui/annotate';
import {
  createLineage, renameLineage, setLineageColor, deleteLineage, isLineageReadOnly, isPointReadOnly,
  countPointsInLineage, filterPoints, normalizeFilter, lineageById, lineageColor, pointLineageColor, pointMatchesFilter,
} from '../site/src/ui/lineages';

let pass = 0;
const ok = (name: string, fn: () => void) => { fn(); pass++; console.log('✓', name); };

const pt = (id: string, lineage?: string, origin: 'builtin' | 'personal' = 'personal'): AnnoPoint => ({
  id, kind: 'point', name: id, side: 'L', pos: [0, 0, 0], refs: [], note: '', source: '', hidden: false,
  origin, ...(lineage ? { lineages: [lineage] } : {}), createdAt: 1, updatedAt: 1,
});

ok('空文件新建門派：給 id、非空名、預設色', () => {
  const r = createLineage(emptyDoc(), ' 董氏奇穴 ');
  assert.equal(r.error, undefined);
  assert.ok(r.id && r.id.startsWith('L'));
  const l = lineageById(r.doc, r.id!)!;
  assert.equal(l.name, '董氏奇穴', '名稱去前後空白');
  assert.equal(l.origin, 'personal');
  assert.ok(/^#[0-9a-f]{6}/i.test(l.color!));
});

ok('空名稱被拒，文件不變', () => {
  const base = emptyDoc();
  const r = createLineage(base, '   ');
  assert.equal(r.error, 'empty-name');
  assert.equal(r.doc.lineages.length, base.lineages.length);
});

ok('重名允許但回報 duplicate-name', () => {
  const a = createLineage(emptyDoc(), '譚氏');
  const b = createLineage(a.doc, '譚氏');
  assert.equal(b.error, undefined, '重名不該擋下');
  assert.equal(b.warning, 'duplicate-name');
  assert.equal(b.doc.lineages.length, 2, '仍建立獨立門派');
  assert.notEqual(a.id, b.id, '以 id 為準');
});

ok('第二個門派自動換色，不與既有重複', () => {
  const a = createLineage(emptyDoc(), 'A');
  const b = createLineage(a.doc, 'B');
  const ca = lineageById(b.doc, a.id!)!.color;
  const cb = lineageById(b.doc, b.id!)!.color;
  assert.notEqual(ca, cb);
});

ok('改名成功並更新 updatedAt', () => {
  const a = createLineage(emptyDoc(), '舊名');
  const r = renameLineage(a.doc, a.id!, '新名');
  assert.equal(r.error, undefined);
  const l = lineageById(r.doc, a.id!)!;
  assert.equal(l.name, '新名');
  assert.ok(l.updatedAt >= l.createdAt);
});

ok('改名為空被拒；不存在 id 回 not-found', () => {
  const a = createLineage(emptyDoc(), '甲');
  assert.equal(renameLineage(a.doc, a.id!, '  ').error, 'empty-name');
  assert.equal(renameLineage(a.doc, 'L_nope', '乙').error, 'not-found');
});

ok('改色可設可清；清空後 color 欄位消失', () => {
  const a = createLineage(emptyDoc(), '甲');
  const set = setLineageColor(a.doc, a.id!, '#123456');
  assert.equal(lineageById(set.doc, a.id!)!.color, '#123456');
  const clear = setLineageColor(set.doc, a.id!, null);
  assert.equal(lineageById(clear.doc, a.id!)!.color, undefined);
  assert.equal(lineageColor(clear.doc, a.id!), lineageColor(clear.doc, null), '清空後回退色');
});

ok('唯讀判定：builtin 不可改不可刪', () => {
  const built = { ...emptyDoc(), lineages: [{ id: 'Lb', name: '內建範本', origin: 'builtin' as const, createdAt: 1, updatedAt: 1 }] };
  assert.equal(isLineageReadOnly(lineageById(built, 'Lb')), true);
  assert.equal(renameLineage(built, 'Lb', '偷改').error, 'readonly');
  assert.equal(setLineageColor(built, 'Lb', '#000000').error, 'readonly');
  assert.equal(deleteLineage(built, 'Lb').error, 'readonly');
  assert.equal(deleteLineage(built, 'Lb').doc.lineages.length, 1, '唯讀門派仍在');
});

ok('刪除門派：解除其穴歸屬、穴本身保留', () => {
  const a = createLineage(emptyDoc(), '甲');
  const doc: AnnoDoc = { ...a.doc, points: [pt('p1', a.id!), pt('p2'), pt('p3', a.id!)] };
  assert.equal(countPointsInLineage(doc.points, a.id!), 2);
  const r = deleteLineage(doc, a.id!);
  assert.equal(r.error, undefined);
  assert.equal(r.cleared, 2);
  assert.equal(r.doc.lineages.length, 0);
  assert.equal(r.doc.points.length, 3, '不連帶刪穴');
  assert.equal(r.doc.points[0].lineages, undefined, '歸屬欄位被移除');
  assert.deepEqual(filterPoints(r.doc, 'none').map((p) => p.id), ['p1', 'p2', 'p3']);
});

ok('範本穴唯讀判定走資料層 origin', () => {
  assert.equal(isPointReadOnly(pt('x', undefined, 'builtin')), true);
  assert.equal(isPointReadOnly(pt('y')), false);
  assert.equal(isPointReadOnly(undefined), false);
});

ok('篩選：all／none／單門派', () => {
  const a = createLineage(emptyDoc(), '甲');
  const b = createLineage(a.doc, '乙');
  const doc: AnnoDoc = { ...b.doc, points: [pt('p1', a.id!), pt('p2', b.id!), pt('p3'), pt('p4', a.id!)] };
  assert.equal(filterPoints(doc, 'all').length, 4);
  assert.deepEqual(filterPoints(doc, 'none').map((p) => p.id), ['p3']);
  assert.deepEqual(filterPoints(doc, a.id!).map((p) => p.id), ['p1', 'p4']);
});

ok('篩選回退：門派被刪後回 all', () => {
  const a = createLineage(emptyDoc(), '甲');
  assert.equal(normalizeFilter(a.doc, a.id!), a.id!);
  const gone = deleteLineage(a.doc, a.id!).doc;
  assert.equal(normalizeFilter(gone, a.id!), 'all');
  assert.equal(normalizeFilter(a.doc, 'none'), 'none');
});

ok('3D 顏色：已歸派取門派色，未歸派或門派無色回 null', () => {
  const made = createLineage(emptyDoc(), '甲');
  const lid = made.id!;
  const colored = setLineageColor(made.doc, lid, '#123456').doc;
  const doc: AnnoDoc = { ...colored, points: [pt('p1', lid), pt('p2')] };
  assert.equal(pointLineageColor(doc, doc.points[0]), '#123456', '已歸派用門派色');
  assert.equal(pointLineageColor(doc, doc.points[1]), null, '未歸派回 null，交給預設配色');
  const noColor = setLineageColor(doc, lid, null).doc;
  assert.equal(pointLineageColor(noColor, noColor.points[0]), null, '門派沒設色也回 null');
});

ok('篩選判定：all／none／單門派逐點比對', () => {
  const a = createLineage(emptyDoc(), '甲');
  const lid = a.id!;
  assert.equal(pointMatchesFilter(pt('p1', lid), 'all'), true);
  assert.equal(pointMatchesFilter(pt('p2'), 'none'), true);
  assert.equal(pointMatchesFilter(pt('p1', lid), 'none'), false);
  assert.equal(pointMatchesFilter(pt('p1', lid), lid), true);
  assert.equal(pointMatchesFilter(pt('p2'), lid), false);
});

console.log(`\n總計 ${pass} 項：通過 ${pass}，失敗 0`);
