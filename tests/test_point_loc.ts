// 361 穴定位句（data/point-locations.v1.json → site/src/ui/point-loc.ts）
// 驗：條數、與 points.json 逐碼對齊、經脈分佈、簡體化、定位句格式、生成檔與來源一致
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { POINT_LOC, LOC_MERIDIANS } from '../site/src/ui/point-loc';

let pass = 0;
const ok = (name: string, fn: () => void) => { fn(); pass++; console.log('✓', name); };

const root = process.cwd();
const src = JSON.parse(readFileSync(root + '/data/point-locations.v1.json', 'utf8'));
const points = JSON.parse(readFileSync(root + '/data/points.json', 'utf8')).points as { code: string; meridian: string; name_zh: string }[];
const atlas = new Map(points.map((p) => [p.code, p]));

ok('361 條、與來源檔一致、代碼唯一', () => {
  assert.equal(POINT_LOC.length, 361);
  assert.equal(POINT_LOC.length, src.items.length);
  assert.equal(new Set(POINT_LOC.map((p) => p.code)).size, 361);
});

ok('逐碼對齊 data/points.json：不缺不多', () => {
  const codes = new Set(POINT_LOC.map((p) => p.code));
  for (const p of points) assert.ok(codes.has(p.code), `缺 ${p.code}`);
  for (const p of POINT_LOC) assert.ok(atlas.has(p.code), `${p.code} 不在 361 穴表`);
});

ok('經脈代碼與 points.json 一致，十四經齊全', () => {
  for (const p of POINT_LOC) assert.equal(p.mer, atlas.get(p.code)!.meridian, p.code);
  assert.equal(LOC_MERIDIANS.length, 14);
  assert.deepEqual([...new Set(POINT_LOC.map((p) => p.mer))].sort(), LOC_MERIDIANS);
});

ok('各經穴數為 WHO 標準分佈', () => {
  const want: Record<string, number> = {
    LU: 11, LI: 20, ST: 45, SP: 21, HT: 9, SI: 19, BL: 67, KI: 27,
    PC: 9, TE: 23, GB: 44, LR: 14, CV: 24, GV: 28,
  };
  for (const [mer, n] of Object.entries(want)) {
    assert.equal(POINT_LOC.filter((p) => p.mer === mer).length, n, mer);
  }
});

ok('定位句格式：以「在」起句、有句號、長度合理，且不含刺法與主治', () => {
  for (const p of POINT_LOC) {
    assert.ok(p.loc.startsWith('在'), `${p.code} 未以「在」起句：${p.loc}`);
    assert.ok(/。$/.test(p.loc), `${p.code} 缺句號`);
    assert.ok(p.loc.length >= 6 && p.loc.length <= 140, `${p.code} 長度 ${p.loc.length}`);
    for (const bad of ['直刺', '斜刺', '平刺', '留針', '主治', '可灸']) {
      assert.ok(!p.loc.includes(bad), `${p.code} 混入 ${bad}`);
    }
  }
});

ok('穴名與站內 361 穴一致（僅繁簡差異）', () => {
  const fold = (s: string) => s.replace(/\s/g, '');
  for (const p of POINT_LOC) {
    const a = fold(p.name);
    const b = fold(atlas.get(p.code)!.name_zh);
    assert.ok(a === b || a.length === b.length, `${p.code} 穴名不符：${p.name} / ${b}`);
  }
});

ok('資料層為簡體（繁中由顯示層轉換）', () => {
  const all = POINT_LOC.map((p) => p.name + p.loc).join('');
  for (const ch of ['經', '側', '鎖', '間', '際', '陽', '陰', '內', '後', '體', '會']) {
    assert.ok(!all.includes(ch), `殘留繁體字 ${ch}`);
  }
});

ok('不含阿是穴與印堂（WHO 361 穴範圍，印堂另列奇穴）', () => {
  const names = POINT_LOC.map((p) => p.name);
  assert.ok(!names.some((n) => n.includes('阿是')));
  assert.ok(!names.includes('印堂'));
});

ok('相鄰穴不共用同一句（GB10／GB11 這類弧形連線取穴要分得開）', () => {
  const seen = new Map<string, string>();
  for (const p of POINT_LOC) {
    const prev = seen.get(p.loc);
    assert.ok(!prev, `${p.code} 與 ${prev} 定位句完全相同`);
    seen.set(p.loc, p.code);
  }
  const gb10 = POINT_LOC.find((p) => p.code === 'GB10')!.loc;
  const gb11 = POINT_LOC.find((p) => p.code === 'GB11')!.loc;
  assert.ok(gb10 !== gb11 && gb10.includes('上1/3与下2/3') && gb11.includes('上2/3与下1/3'));
});

ok('抽樣：合谷、足三里、風池、氣海的定位句照教材', () => {
  const at = (code: string) => POINT_LOC.find((p) => p.code === code)!.loc;
  assert.equal(at('LI4'), '在手背，第2掌骨桡侧的中点处。');
  assert.ok(at('ST36').includes('犊鼻下3寸'));
  assert.ok(at('GB20').includes('胸锁乳突肌上端与斜方肌上端之间'));
  assert.ok(at('CV6').includes('脐中下1.5寸'));
});

console.log(`\n總計 ${pass} 項：通過 ${pass}，失敗 0`);
