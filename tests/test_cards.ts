/**
 * 記憶卡資料檔 data/cards.v1.json：由既有資料生成，這裡守它的結構與來源對得上。
 * 卡面一律用中文穴名與經名，不出現 LU5 這種代號。
 */
import { readFileSync } from 'node:fs';

let pass = 0;
const fails: string[] = [];
function check(name: string, ok: boolean, got?: unknown) {
  if (ok) pass++;
  else fails.push(`${name}${got === undefined ? '' : ` → ${JSON.stringify(got)}`}`);
}

type Card = { id: string; kind: string; front: string; back: string; tags: string[]; ref: string };
const doc = JSON.parse(readFileSync('data/cards.v1.json', 'utf8')) as {
  version: string; total: number; counts: Record<string, number>; cards: Card[]; source: string; note: string;
};
const cards = doc.cards;

check('version 1.0', doc.version === '1.0', doc.version);
check('total 與實際張數一致', doc.total === cards.length, [doc.total, cards.length]);
const sum = Object.values(doc.counts).reduce((a, b) => a + b, 0);
check('各類張數加總等於總數', sum === cards.length, [sum, cards.length]);
check('來源與說明都有寫', !!doc.source && !!doc.note && doc.source.includes('dongshi'));

const ids = new Set(cards.map((c) => c.id));
check('卡片 id 不重複', ids.size === cards.length, [ids.size, cards.length]);

const badText = cards.filter((c) => !c.front.trim() || !c.back.trim() || /[\t\r\n]/.test(c.front + c.back));
check('卡面都有前後且不含跳脫字元', badText.length === 0, badText.slice(0, 3).map((c) => c.id));

const badTag = cards.filter((c) => !Array.isArray(c.tags) || !c.tags.includes('acu-nexus'));
check('每張卡都帶 acu-nexus 標籤', badTag.length === 0, badTag.slice(0, 3).map((c) => c.id));

const badRef = cards.filter((c) => !c.ref.startsWith('/'));
check('每張卡都有站內或圖集參照', badRef.length === 0, badRef.slice(0, 3).map((c) => c.id));

const codeLike = cards.filter((c) => /(^|[^A-Za-z])(LU|LI|ST|SP|HT|SI|BL|KI|PC|TE|GB|LR|GV|CV)\d+/.test(c.front));
check('題幹不出現代號（只用中文穴名）', codeLike.length === 0, codeLike.slice(0, 3).map((c) => c.front));

check('361 穴兩型各 361 張', doc.counts.point_meridian === 361 && doc.counts.point_loc === 361, doc.counts);
check('奇穴三型各 41 張', doc.counts.extra_loc === 41 && doc.counts.extra_ind === 41 && doc.counts.extra_block === 41, doc.counts);
check('董氏穴組 94、單穴 57', doc.counts.dongshi_group === 94 && doc.counts.dongshi_single === 57, doc.counts);

// 科普方與教材方分層：各走各的 kind，tag 上看得出來
check('網絡科普取穴 77、配穴 75', doc.counts.rx_web_main === 77 && doc.counts.rx_web_adjunct === 75, doc.counts);
const webCards = cards.filter((c) => c.kind === 'rx_web_main' || c.kind === 'rx_web_adjunct');
check('科普方卡在 tags 標了來源類型', webCards.every((c) => c.tags.some((x) => x === '網絡科普' || x === '診療指南')));
const mixed = cards.filter((c) => (c.kind === 'rx_main' || c.kind === 'rx_adjunct') && c.tags.includes('網絡科普'));
check('教材方卡不帶科普標籤', mixed.length === 0, mixed.length);
const noSrc = webCards.filter((c) => !(c as unknown as { source?: string }).source);
check('科普方卡都記了出處原文', noSrc.length === 0, noSrc.length);

// 董氏卡的深連結要對得上圖集頁裡真的存在的 id
const atlas = readFileSync('site/public/dongshi/index.html', 'utf8');
const ds = JSON.parse(/<script type="application\/json" id="dataset">([\s\S]*?)<\/script>/.exec(atlas)![1]) as {
  main: { id: string }[]; supp: { id: string }[];
};
const atlasIds = new Set([...ds.main.map((g) => g.id), ...ds.supp.map((g) => g.id)]);
const dartBad = cards.filter((c) => c.kind.startsWith('dongshi_') && !atlasIds.has(c.ref.split('#')[1] ?? ''));
check('董氏卡深連結的 id 都在圖集裡', dartBad.length === 0, dartBad.slice(0, 3).map((c) => c.ref));

console.log(`cards: ${pass} 項通過（共 ${cards.length} 張）`);
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
