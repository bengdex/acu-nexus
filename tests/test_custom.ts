// 自訂組合驗收：穴碼合併去重、本機存取往返、畸形資料過濾、id 唯一
import assert from 'node:assert';
import { loadCustomRx, persistCustomRx, mergeCodes, newCustomId, type CustomRx } from '../site/src/ui/custom-rx';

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

ok('mergeCodes 去重保序，過濾空值', () => {
  assert.deepEqual(mergeCodes(['KI3', 'KI7'], ['KI7', 'KI5', '']), ['KI3', 'KI7', 'KI5']);
  assert.deepEqual(mergeCodes([], []), []);
});

ok('空儲存讀回空陣列', () => {
  assert.deepEqual(loadCustomRx(memStorage()), []);
});

ok('persist → load 往返一致', () => {
  const st = memStorage();
  const list: CustomRx[] = [{ id: 'c1', name: '組合一', codes: ['LU7', 'LI4', 'LU7'] }];
  persistCustomRx(list, st);
  const back = loadCustomRx(st);
  assert.equal(back.length, 1);
  assert.equal(back[0].name, '組合一');
  assert.deepEqual(back[0].codes, ['LU7', 'LI4']); // 儲存前已去重
});

ok('畸形條目（缺名稱/穴碼非陣列）被過濾，其餘保留', () => {
  const st = memStorage();
  st.setItem('acu361.customRx.v1', JSON.stringify([
    { id: 'x1', name: 'ok', codes: ['KI3'] },
    { id: 'x2', codes: ['KI7'] },
    { id: 'x3', name: 'bad', codes: 'not-array' },
    null,
  ]));
  const back = loadCustomRx(st);
  assert.equal(back.length, 1);
  assert.equal(back[0].id, 'x1');
});

ok('newCustomId 連續生成不重複', () => {
  const ids = new Set(Array.from({ length: 20 }, () => newCustomId()));
  assert.equal(ids.size, 20);
});

console.log(`\n自訂組合 ${pass} 項：通過 ${pass}，失敗 0`);
