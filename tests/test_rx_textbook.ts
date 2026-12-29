// 教材針方（V4）驗收：數量、科病分組、穴碼有效、奇穴另列、加減原文、生成檔與來源一致
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { TEXTBOOK_NOTES, TEXTBOOK_RX, TEXTBOOK_DISEASES, TEXTBOOK_SECTIONS } from '../site/src/ui/rx-textbook';
import type { Point } from '../site/src/data';
import { foldZh } from '../site/src/ui/zh';

const root = process.cwd();
const realPoints: Point[] = JSON.parse(readFileSync(root + '/data/points.json', 'utf8')).points;
const realCodes = new Set(realPoints.map((p) => p.code));
const extra = JSON.parse(readFileSync(root + '/data/extra-points.json', 'utf8')).items as
  { name: string; code: string; members: { pos: number[] }[] }[];
const extraCodes = new Set(extra.map((e) => e.code));
const src = JSON.parse(readFileSync(root + '/data/rx-textbook.v1.json', 'utf8'));
let pass = 0;
const ok = (name: string, fn: () => void) => { fn(); pass++; console.log('✓', name); };

ok('195 方、id 唯一、與來源檔方數一致', () => {
  assert.equal(TEXTBOOK_RX.length, 195);
  assert.equal(TEXTBOOK_RX.length, src.items.length);
  assert.equal(new Set(TEXTBOOK_RX.map((r) => r.id)).size, 195);
  for (const id of src.items.map((i: { id: string }) => i.id)) {
    assert.ok(TEXTBOOK_RX.some((r) => r.id === id), `缺 ${id}`);
  }
});

ok('38 病、6 科，分組清單與方一致', () => {
  assert.equal(TEXTBOOK_DISEASES.length, 38);
  assert.equal(TEXTBOOK_SECTIONS.length, 6);
  for (const d of TEXTBOOK_DISEASES) assert.ok(TEXTBOOK_RX.some((r) => r.disease === d), d);
  for (const r of TEXTBOOK_RX) {
    assert.ok(TEXTBOOK_DISEASES.includes(r.disease), r.id);
    assert.ok(TEXTBOOK_SECTIONS.includes(r.section), r.id);
  }
});

ok('主穴非空（或以阿是穴為主穴已剔除並有配穴）；穴碼在 361 穴內或為奇穴碼', () => {
  for (const r of TEXTBOOK_RX) {
    if (!r.main.length) {
      assert.ok(r.ashiRemoved && r.adjunct.length > 0, `${r.id} 缺主穴且非阿是穴剔除`);
    }
    for (const c of [...r.main, ...r.adjunct]) assert.ok(realCodes.has(c), `${r.id} 穴碼 ${c} 不在 361 穴`);
    for (const e of [...r.mainExtra, ...r.adjunctExtra]) {
      assert.ok(extraCodes.has(e.code), `${r.id} 奇穴碼 ${e.code} 不在奇穴表`);
      assert.ok(e.name.length > 0, `${r.id} 奇穴缺名`);
    }
  }
});

ok('阿是穴已剔除：穴表不含阿是，原方有者以旗標記錄', () => {
  for (const r of TEXTBOOK_RX) {
    const parts = [...r.main, ...r.adjunct, ...r.mainExtra.map((e) => e.name), ...r.adjunctExtra.map((e) => e.name)];
    assert.ok(!parts.some((x) => x.includes('阿是') || x === 'ashi'), `${r.id} 仍含阿是穴`);
  }
  // 22＝1.16 的 17（原 42 方中 8＋痹證 4＋項痹 3＋落枕 2）＋1.18 頭痛四型與附偏頭痛 5
  assert.equal(TEXTBOOK_RX.filter((r) => r.ashiRemoved).length, 22);
  // 6＝原 2 方＋痹證 4（主穴為「阿是穴與局部經穴」，兩者皆無固定位置）
  assert.equal(TEXTBOOK_RX.filter((r) => !r.main.length).length, 6);
});

ok('抽樣：面痛方主穴＝四白、下關、地倉、合谷、太沖、內庭', () => {
  const r = TEXTBOOK_RX.find((x) => x.id === 'RX-TB-001')!;
  assert.deepEqual(r.main, ['ST2', 'ST7', 'ST4', 'LI4', 'LR3', 'ST44']);
  assert.equal(r.disease, '面痛');
});

ok('抽樣：哮喘風寒方把定喘列為奇穴而非 361 穴碼', () => {
  const r = TEXTBOOK_RX.find((x) => x.id === 'RX-TB-009')!;
  assert.ok(!r.main.includes('EX-B1'));
  assert.deepEqual(r.mainExtra, [{ name: '定喘', code: 'EX-B1' }]);
});

ok('方表用到的奇穴站內都有落點，前端可跳', () => {
  const names = new Set<string>();
  for (const r of TEXTBOOK_RX) for (const e of [...r.mainExtra, ...r.adjunctExtra]) names.add(e.name);
  // 中風與 v2 七病帶進來的整組，加 1.18 內科章的四神聰、胃脘下俞、腰奇、十宣
  assert.deepEqual([...names].sort(),
    ['印堂', '外劳宫', '太阳', '夹脊', '子宫', '安眠', '定喘', '玉液', '金津',
     '四神聪', '胃脘下俞', '腰奇', '十宣'].sort());
  // 奇穴表名為繁體、生成檔存簡體，比對用互相包含
  for (const n of names) {
    const hit = extra.find((x) => foldZh(x.name) === foldZh(n));
    assert.ok(hit, `${n} 不在奇穴表`);
    assert.ok(hit!.members.length > 0, `${n} 沒有落點座標，前端會變成唯讀`);
  }
});

ok('科別、病名、加減一律簡體（繁中由顯示層轉換）', () => {
  const all = TEXTBOOK_RX.map((r) => r.section + r.disease + r.pattern + r.modify).join('');
  for (const ch of ['內', '婦', '瀉', '禿', '證', '側']) {
    assert.ok(!all.includes(ch), `殘留繁體字 ${ch}`);
  }
});

ok('加減原文有內容的方數＝來源檔非空筆數', () => {
  const nonEmpty = src.items.filter((i: { modify_raw?: string }) => (i.modify_raw ?? '').trim()).length;
  assert.equal(TEXTBOOK_RX.filter((r) => r.modify).length, nonEmpty);
});

console.log(`\n總計 ${pass} 項：通過 ${pass}，失敗 0`);

// ---- 兼症與其他療法（V4.1）----
{
  assert.equal(TEXTBOOK_NOTES.length, 1);
  const n = TEXTBOOK_NOTES[0];
  assert.equal(n.disease, '中风');
  assert.equal(n.adjuncts.length, 8);
  const whens = n.adjuncts.map((a) => a.when);
  assert.deepEqual(whens, ['口角歪斜', '上肢不遂', '下肢不遂', '头晕', '足内翻', '便秘', '复视', '尿失禁或尿潴留']);
  for (const a of n.adjuncts) assert.ok(a.codes.length + a.extra.length > 0, a.when);
  // 足內翻原書作「丘墟透照海」：兩穴照列，透針記在 through
  const foot = n.adjuncts.find((a) => a.when === '足内翻')!;
  assert.deepEqual(foot.codes, ['GB40', 'KI6']);
  assert.equal(foot.through, '丘墟透照海');
  // 復視的球後模型未收，走奇穴
  const dipl = n.adjuncts.find((a) => a.when === '复视')!;
  assert.ok(dipl.extra.some((e) => e.name === '球后' && e.code === 'EX-HN7'));
  assert.equal(n.therapies.length, 3);
  assert.ok(n.therapies.some((t) => t.includes('头针')));
  assert.equal(n.rehab.length, 3);
  assert.equal(n.prevent.length, 2);
  assert.ok(n.safety.includes('不是自行施针'));
  assert.ok(n.page.startsWith('206'));
  // 兼症穴不得與方列重複定義同一穴碼兩套
  const all = new Set(n.adjuncts.flatMap((a) => a.codes));
  assert.ok(all.has('ST6') && all.has('ST4') && all.has('CV3'));
}
