import assert from 'node:assert';

import { TOC_CHAPTERS, TOC_GROUPS, TOC_SECTIONS } from '../site/src/ui/rx-toc';
import { TEXTBOOK_RX } from '../site/src/ui/rx-textbook';

// 章級索引：12 章，頁碼遞增
assert.equal(TOC_CHAPTERS.length, 12);
{
  const pages = TOC_CHAPTERS.map((c) => Number(c.page));
  for (let i = 1; i < pages.length; i++) assert.ok(pages[i] > pages[i - 1], TOC_CHAPTERS[i].title);
  assert.ok(TOC_CHAPTERS.some((c) => c.title.includes('第七章')));
  assert.equal(TOC_CHAPTERS.find((c) => c.title.includes('第七章'))!.page, '206');
}

// 速查組：經絡腧穴 15 項（12 經＋奇經八脈、十五絡脈、奇穴），經名全部對上經脈碼
assert.equal(TOC_GROUPS.length, 3);
{
  const mer = TOC_GROUPS[0].items;
  assert.equal(mer.length, 15);
  const coded = mer.filter((i) => i.mer);
  assert.equal(coded.length, 12);
  assert.deepEqual(coded.map((i) => i.mer), ['LU', 'LI', 'ST', 'SP', 'HT', 'SI', 'BL', 'KI', 'PC', 'TE', 'GB', 'LR']);
  assert.ok(mer.some((i) => i.name === '常用经外奇穴' && i.page === '114' && !i.mer));
  assert.equal(TOC_GROUPS[1].items.length, 8);
  assert.equal(TOC_GROUPS[2].items.length, 6);
}

// 各科病名：內科 30 病，有教材方的病才給跳轉
assert.equal(TOC_SECTIONS.length, 6);
{
  const inner = TOC_SECTIONS[0];
  assert.equal(inner.name, '内科病证');
  assert.equal(inner.page, '206');
  assert.equal(inner.diseases.length, 30);
  const jump = inner.diseases.filter((d) => d.jump).map((d) => d.name);
  // 站內有方且頁碼表也有的病
  const rxDis = new Set(TEXTBOOK_RX.map((r) => r.disease));
  for (const d of jump) assert.ok(rxDis.has(d), d);
  assert.ok(jump.includes('中风') && jump.includes('痹证') && jump.includes('面痛'));
  // 1.18 之後內科 30 病全都有方，含痿證、瘧疾（原誤作疝疾）
  assert.equal(jump.length, 30);
  assert.ok(jump.includes('痿证') && jump.includes('疟疾'), '痿證、瘧疾應可跳轉');
  assert.ok(!jump.includes('疝疾'), '疝疾是誤字，已改瘧疾');
  // 附節寫在同列
  assert.equal(inner.diseases.find((d) => d.name === '中风')!.extra, '附假性延髓麻痹 207');
  assert.equal(inner.diseases.find((d) => d.name === '痿证')!.extra,
    '附小儿麻痹后遗症 215、重症肌无力 216、脊髓空洞症 216');
  // 其餘五科目前只有科級頁碼
  for (const s of TOC_SECTIONS.slice(1)) assert.equal(s.diseases.length, 0);
  assert.deepEqual(TOC_SECTIONS.map((s) => s.page), ['206', '244', '260', '281', '290', '295']);
}
