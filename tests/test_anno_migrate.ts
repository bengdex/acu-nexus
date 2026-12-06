// V2 S1 驗收：門派層 schema 2、localStorage 鍵遷移（舊鍵保留）、v1 檔相容、lineages 合併
import assert from 'node:assert';
import {
  loadDoc, persistDoc, exportJSON, importJSON, appendDoc, emptyDoc, ANNO_KEY, ANNO_SCHEMA_VERSION,
  type AnnoDoc,
} from '../site/src/ui/annotate';

const LEGACY_KEY = 'acu361.annotations.v1';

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

const v1File = {
  version: 1,
  points: [
    { id: 'p1', kind: 'point', name: '木穴', side: 'L', pos: [1, 2, 3], refs: [], note: '', source: '', hidden: false, createdAt: 1, updatedAt: 1 },
  ],
  throughs: [],
  groups: [],
};

ok('主鍵名稱為 acu-nexus.annotations.v3', () => {
  assert.equal(ANNO_KEY, 'acu-nexus.annotations.v3');
  assert.equal(ANNO_SCHEMA_VERSION, 3);
});

ok('空儲存回 schema 3 且含空 lineages', () => {
  const d = loadDoc(memStorage());
  assert.equal(d.version, 3);
  assert.deepEqual(d.lineages, []);
});

ok('舊鍵存在時可讀，並雙寫新鍵，舊鍵保留不刪', () => {
  const st = memStorage();
  st.setItem(LEGACY_KEY, JSON.stringify(v1File));
  const d = loadDoc(st);
  assert.equal(d.points.length, 1);
  assert.equal(d.points[0].name, '木穴');
  assert.notEqual(st.getItem(ANNO_KEY), null, '應寫入新鍵');
  assert.notEqual(st.getItem(LEGACY_KEY), null, '舊鍵不可刪');
  const written = JSON.parse(st.getItem(ANNO_KEY)!);
  assert.equal(written.version, 3);
});

ok('v1 單穴升到 v2：無 lineages、origin 補 personal', () => {
  const st = memStorage();
  st.setItem(LEGACY_KEY, JSON.stringify(v1File));
  const d = loadDoc(st);
  assert.deepEqual(d.lineages, []);
  assert.equal(d.points[0].origin, 'personal');
  assert.equal(d.points[0].lineages, undefined);
  assert.equal(d.points[0].code, undefined);
});

ok('新鍵優先於舊鍵', () => {
  const st = memStorage();
  st.setItem(LEGACY_KEY, JSON.stringify(v1File));
  const v2: AnnoDoc = {
    version: 2, lineages: [],
    points: [{ id: 'p2', kind: 'point', name: '新鍵穴', side: 'M', pos: [0, 0, 0], refs: [], note: '', source: '', hidden: false, origin: 'personal', createdAt: 2, updatedAt: 2 }],
    throughs: [], groups: [],
  };
  persistDoc(v2, st);
  const d = loadDoc(st);
  assert.equal(d.points.length, 1);
  assert.equal(d.points[0].name, '新鍵穴');
});

ok('builtin 來源保留、personal 明確、門派與代號保留', () => {
  const st = memStorage();
  const v2: AnnoDoc = {
    version: 2,
    lineages: [{ id: 'Lb', name: '內建範本', origin: 'builtin', color: '#8ab', createdAt: 1, updatedAt: 1 }],
    points: [
      { id: 'b1', kind: 'point', name: '範本穴', side: 'L', pos: [0, 1, 0], refs: [], note: '', source: '', hidden: false, origin: 'builtin', lineage: 'Lb', code: 'MB1', createdAt: 1, updatedAt: 1 },
      { id: 'b2', kind: 'point', name: '自建穴', side: 'R', pos: [0, 1, 0], refs: [], note: '', source: '', hidden: false, origin: 'personal', code: 'MY1', createdAt: 1, updatedAt: 1 },
    ],
    throughs: [], groups: [],
  };
  persistDoc(v2, st);
  const d = loadDoc(st);
  assert.equal(d.lineages.length, 1);
  assert.equal(d.lineages[0].origin, 'builtin');
  assert.equal(d.lineages[0].color, '#8ab');
  assert.equal(d.points[0].origin, 'builtin');
  assert.deepEqual(d.points[0].lineages, ['Lb']);
  assert.equal(d.points[0].code, 'MB1');
  assert.equal(d.points[1].origin, 'personal');
});

ok('lineages 畸形條目（無 name）被丟棄，id 缺失自動補', () => {
  const st = memStorage();
  st.setItem(ANNO_KEY, JSON.stringify({
    version: 2,
    lineages: [{ name: '' }, { name: '無 id 門派', origin: 'weird' }],
    points: [], throughs: [], groups: [],
  }));
  const d = loadDoc(st);
  assert.equal(d.lineages.length, 1);
  assert.equal(d.lineages[0].name, '無 id 門派');
  assert.equal(d.lineages[0].origin, 'personal');
  assert.ok(d.lineages[0].id.length > 0);
});

ok('importJSON 收 v1 檔，拒 v99', () => {
  const d = importJSON(JSON.stringify(v1File));
  assert.equal(d.version, 3);
  assert.equal(d.points[0].name, '木穴');
  assert.deepEqual(d.lineages, []);
  assert.throws(() => importJSON(JSON.stringify({ version: 99, points: [] })), /version-mismatch/);
});

ok('importJSON 收 v2 檔並保留 lineages', () => {
  const v2 = {
    version: 2,
    lineages: [{ id: 'Lb', name: '內建', origin: 'builtin', createdAt: 1, updatedAt: 1 }],
    points: [{ id: 'b1', name: '範本穴', pos: [0, 0, 0], origin: 'builtin', lineage: 'Lb' }],
    throughs: [], groups: [],
  };
  const d = importJSON(JSON.stringify(v2));
  assert.equal(d.lineages.length, 1);
  assert.deepEqual(d.points[0].lineages, ['Lb']);
  assert.equal(d.points[0].origin, 'builtin');
});

ok('exportJSON 版本固定為 2，且包含 lineages', () => {
  const d = importJSON(JSON.stringify(v1File));
  const out = JSON.parse(exportJSON(d));
  assert.equal(out.version, 3);
  assert.ok(Array.isArray(out.lineages));
});

ok('appendDoc 合併 lineages，base 優先，undefined 不炸', () => {
  const base = emptyDoc();
  const incoming = importJSON(JSON.stringify({
    version: 2,
    lineages: [{ id: 'L1', name: 'A 派', origin: 'personal' }, { id: 'L2', name: 'B 派', origin: 'personal' }],
    points: [], throughs: [], groups: [],
  }));
  const r = appendDoc(base, incoming);
  assert.equal(r.doc.lineages.length, 2);
  const withBase = { ...emptyDoc(), lineages: [{ id: 'L1', name: 'A 派（本機）' , origin: 'personal' as const, createdAt: 1, updatedAt: 1 }] };
  const r2 = appendDoc(withBase, incoming);
  assert.equal(r2.doc.lineages.length, 2);
  assert.equal(r2.doc.lineages[0].name, 'A 派（本機）');
  // 缺 lineages 欄位的舊文件也要能併
  const legacyBase = { version: 1 as const, points: [], throughs: [], groups: [] } as unknown as AnnoDoc;
  const r3 = appendDoc(legacyBase, incoming);
  assert.equal(r3.doc.lineages.length, 2);
});

ok('多門派穴可完整匯出再匯入，附加合併不丟第二派', () => {
  const d = emptyDoc();
  d.lineages.push(
    { id: 'Lm', name: '董氏', origin: 'personal', createdAt: 1, updatedAt: 1 },
    { id: 'Lc', name: '腹針', origin: 'personal', createdAt: 1, updatedAt: 1 },
  );
  d.points.push({
    id: 'p1', kind: 'point', name: '靈骨', side: 'L', pos: [1, 2, 3], refs: [], note: '', source: '', hidden: false,
    origin: 'personal', lineages: ['Lm', 'Lc'], createdAt: 1, updatedAt: 1,
  });
  const out = JSON.parse(exportJSON(d));
  assert.deepEqual(out.points[0].lineages, ['Lm', 'Lc']);
  const back = importJSON(exportJSON(d));
  assert.deepEqual(back.points[0].lineages, ['Lm', 'Lc']);
  const merged = appendDoc(emptyDoc(), back);
  assert.deepEqual(merged.doc.points[0].lineages, ['Lm', 'Lc']);
});

console.log(`\n${pass} 項通過`);
