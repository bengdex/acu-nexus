// 人工標註資料庫驗收：模型欄位、本機存取往返、畸形過濾、JSON 進出、距離計算、ID 查詢
import assert from 'node:assert';
import {
  loadDoc, persistDoc, exportJSON, importJSON, appendDoc, entityById, distMm, newAnnoId, emptyDoc, mirrorSide,
  type AnnoDoc,
} from '../site/src/ui/annotate';

function memStorage(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    key: () => null,
    length: 0,
  } as unknown as Storage;
}

let pass = 0;
const ok = (name: string, fn: () => void) => { fn(); pass++; console.log('✓', name); };

const sample = (): AnnoDoc => ({
  version: 3,
  lineages: [{ id: 'L1', name: '示例門派', origin: 'personal', createdAt: 1, updatedAt: 1 }],
  points: [{
    id: 'p1', kind: 'point', name: '駟馬中', side: 'R', pos: [10, 200, 5],
    refs: [{ kind: 'point', code: 'LI4', note: '參考合谷' }],
    note: '手背', source: '教材 A', hidden: false, createdAt: 1, updatedAt: 1,
  }],
  throughs: [{
    id: 't1', kind: 'through', name: '透針示例',
    from: { code: 'LI4' }, to: { annoId: 'p1' },
    note: '沿皮', source: '教材 B', hidden: false, createdAt: 1, updatedAt: 1,
  }],
  groups: [{
    id: 'g1', kind: 'group', name: '上三黃',
    items: [{ ref: 'p1', role: 'main' }, { ref: 't1', role: 'aux' }],
    note: '', hidden: false, createdAt: 1, updatedAt: 1,
  }],
});

ok('空儲存回預設文件（三類空陣列）', () => {
  const d = loadDoc(memStorage());
  assert.equal(d.version, 3);
  assert.deepEqual(d.points, []);
  assert.deepEqual(d.throughs, []);
  assert.deepEqual(d.groups, []);
});

ok('persist → load 往返一致', () => {
  const st = memStorage();
  persistDoc(sample(), st);
  const back = loadDoc(st);
  assert.equal(back.points.length, 1);
  assert.equal(back.throughs.length, 1);
  assert.equal(back.groups.length, 1);
  assert.deepEqual(back.points[0].pos, [10, 200, 5]);
  assert.equal(back.groups[0].items[1].role, 'aux');
});

ok('畸形單穴被過濾：座標非數字、缺名稱', () => {
  const st = memStorage();
  st.setItem('acu361.annotations.v1', JSON.stringify({
    version: 1,
    points: [
      { id: 'ok', name: '甲', pos: [1, 2, 3] },
      { id: 'bad-pos', name: '乙', pos: [1, 'x', 3] },
      { id: 'no-name', pos: [1, 2, 3] },
      null,
    ],
    throughs: [], groups: [],
  }));
  const back = loadDoc(st);
  assert.equal(back.points.length, 1);
  assert.equal(back.points[0].id, 'ok');
});

ok('預設值補齊：側別 M、角色 main、refs 空陣列', () => {
  const st = memStorage();
  st.setItem('acu361.annotations.v1', JSON.stringify({
    version: 1,
    points: [{ id: 'p', name: '丙', pos: [0, 0, 0], side: 'X' }],
    throughs: [],
    groups: [{ id: 'g', name: '丁', items: [{ ref: 'p', role: 'bad' }] }],
  }));
  const back = loadDoc(st);
  assert.equal(back.points[0].side, 'M');
  assert.deepEqual(back.points[0].refs, []);
  assert.equal(back.groups[0].items[0].role, 'main');
});

ok('端點必須有 code 或 annoId，否則透針被丟棄', () => {
  const st = memStorage();
  st.setItem('acu361.annotations.v1', JSON.stringify({
    version: 1, points: [],
    throughs: [
      { id: 't-ok', name: '甲', from: { code: 'LI4' }, to: { annoId: 'p1' } },
      { id: 't-bad', name: '乙', from: {}, to: { code: 'LI4' } },
    ],
    groups: [],
  }));
  const back = loadDoc(st);
  assert.equal(back.throughs.length, 1);
});

ok('exportJSON → importJSON 往返一致', () => {
  const json = exportJSON(sample());
  const back = importJSON(json);
  assert.equal(back.points[0].name, '駟馬中');
  assert.equal(back.groups[0].items.length, 2);
});

ok('importJSON 錯誤型別：壞 JSON／版本不符／空文件', () => {
  assert.throws(() => importJSON('{not json'), /invalid-json/);
  assert.throws(() => importJSON(JSON.stringify({ version: 99, points: [] })), /version-mismatch/);
  assert.throws(() => importJSON(JSON.stringify({ foo: 1 })), /invalid-doc/);
});

ok('entityById 三類皆可查，查無回 null', () => {
  const d = sample();
  assert.equal(entityById(d, 'p1')?.kind, 'point');
  assert.equal(entityById(d, 't1')?.kind, 'through');
  assert.equal(entityById(d, 'g1')?.kind, 'group');
  assert.equal(entityById(d, 'nope'), null);
});

ok('distMm 直線距離正確（含零距離）', () => {
  assert.equal(Math.round(distMm([0, 0, 0], [3, 4, 0])), 5);
  assert.equal(distMm([1, 2, 3], [1, 2, 3]), 0);
});

ok('newAnnoId 連續生成不重複', () => {
  const ids = new Set(Array.from({ length: 20 }, () => newAnnoId()));
  assert.equal(ids.size, 20);
});

ok('emptyDoc 為可變乾淨文件', () => {
  const d = emptyDoc();
  d.points.push({} as never);
  assert.equal(emptyDoc().points.length, 0);
});

ok('參考點 tag：一般單穴不帶 tag，ref 經 JSON 與存取往返仍保留', () => {
  const doc: AnnoDoc = {
    version: 1,
    points: [
      { id: 'p1', kind: 'point', name: '靈骨', side: 'L', pos: [1, 2, 3], refs: [], note: '', source: '', hidden: false, createdAt: 1, updatedAt: 1 },
      { id: 'r1', kind: 'point', tag: 'ref', name: '內腳踝', side: 'L', pos: [4, 5, 6], refs: [], note: '', source: '', hidden: false, createdAt: 1, updatedAt: 1 },
    ],
    throughs: [], groups: [],
  };
  const back = importJSON(exportJSON(doc));
  assert.equal(back.points[0].tag, undefined);
  assert.equal(back.points[1].tag, 'ref');
  const st = memStorage();
  persistDoc(doc, st);
  assert.equal(loadDoc(st).points[1].tag, 'ref');
  // 未知 tag 值不亂收
  assert.equal(importJSON(JSON.stringify({ version: 1, points: [{ id: 'x', name: 'A', pos: [0, 0, 0], tag: 'other' }] })).points[0].tag, undefined);
});

ok('appendDoc 附加：新 ID 不與原文件衝突、總數相加', () => {
  const base: AnnoDoc = {
    version: 1,
    points: [{ id: 'p1', kind: 'point', name: '靈骨', side: 'L', pos: [1, 2, 3], refs: [], note: '', source: '', hidden: false, createdAt: 1, updatedAt: 1 }],
    throughs: [], groups: [],
  };
  const incoming: AnnoDoc = {
    version: 1,
    points: [{ id: 'p1', kind: 'point', name: '大白', side: 'L', pos: [4, 5, 6], refs: [], note: '', source: '', hidden: false, createdAt: 2, updatedAt: 2 }],
    throughs: [], groups: [],
  };
  const r = appendDoc(base, incoming);
  assert.equal(r.added, 1);
  assert.equal(r.doc.points.length, 2);
  assert.equal(r.doc.points[0].name, '靈骨');
  assert.notEqual(r.doc.points[1].id, 'p1');
});

ok('appendDoc 附加：透針端點與參考點的 annoId 同步改寫', () => {
  const mk = (id: string, name: string): never => ({ id, kind: 'point', name, side: 'L', pos: [0, 0, 0], refs: [], note: '', source: '', hidden: false, createdAt: 1, updatedAt: 1 } as never);
  const incoming = {
    version: 1,
    points: [mk('a1', 'A'), mk('a2', 'B')],
    throughs: [{ id: 't1', kind: 'through', name: 'A透B', from: { annoId: 'a1' }, to: { code: 'LI4' }, note: '', source: '', hidden: false, createdAt: 1, updatedAt: 1 }],
    groups: [],
  } as unknown as AnnoDoc;
  const r = appendDoc({ version: 1, points: [], throughs: [], groups: [] }, incoming);
  const through = r.doc.throughs[0];
  const newA = r.doc.points[0].id;
  assert.equal(through.from.annoId, newA);
  assert.equal(through.to.code, 'LI4');
  assert.equal(through.to.annoId, undefined);
  // 原檔不被就地改寫
  assert.equal(incoming.points[0].id, 'a1');
});

ok('mirrorSide 鏡像側別：L↔R，M 不變', () => {
  assert.equal(mirrorSide('L'), 'R');
  assert.equal(mirrorSide('R'), 'L');
  assert.equal(mirrorSide('M'), 'M');
});

ok('雙側 pairId 通過 persist／load 與 export／import 往返保留', () => {
  const st = memStorage();
  const doc: AnnoDoc = {
    version: 1,
    points: [
      { id: 'pL', kind: 'point', name: '駟馬', side: 'L', pos: [8, 200, 5], refs: [], note: '', source: '', hidden: false, pairId: 'pair1', createdAt: 1, updatedAt: 1 },
      { id: 'pR', kind: 'point', name: '駟馬', side: 'R', pos: [-8, 200, 5], refs: [], note: '', source: '', hidden: false, pairId: 'pair1', createdAt: 1, updatedAt: 1 },
    ],
    throughs: [], groups: [],
  };
  persistDoc(doc, st);
  const back = loadDoc(st);
  assert.equal(back.points[0].pairId, 'pair1');
  assert.equal(back.points[1].pairId, 'pair1');
  const imported = importJSON(exportJSON(doc));
  assert.equal(imported.points[0].pairId, 'pair1');
  assert.equal(imported.points[1].pairId, 'pair1');
});

ok('appendDoc 附加：雙側 pairId 原樣保留（非實體 ID，不需改寫）', () => {
  const mk = (id: string, side: 'L' | 'R', pairId: string): never => ({
    id, kind: 'point', name: '駟馬', side, pos: side === 'L' ? [8, 200, 5] : [-8, 200, 5],
    refs: [], note: '', source: '', hidden: false, pairId, createdAt: 1, updatedAt: 1,
  } as never);
  const incoming = {
    version: 1,
    points: [mk('a1', 'L', 'pair1'), mk('a2', 'R', 'pair1')],
    throughs: [], groups: [],
  } as unknown as AnnoDoc;
  const r = appendDoc({ version: 1, points: [], throughs: [], groups: [] }, incoming);
  assert.equal(r.doc.points[0].pairId, 'pair1');
  assert.equal(r.doc.points[1].pairId, 'pair1');
});

console.log(`\n標註資料庫 ${pass} 項：通過 ${pass}，失敗 0`);
