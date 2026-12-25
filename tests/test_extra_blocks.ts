import { readFileSync } from 'node:fs';
import { BLOCK_OF_PART, EXTRA_BLOCKS, blockOfPart } from '../site/src/ui/extra-blocks';

let pass = 0;
const fails: string[] = [];
function check(name: string, ok: boolean, got?: unknown) {
  if (ok) pass++;
  else fails.push(`${name}${got === undefined ? '' : ` → ${JSON.stringify(got)}`}`);
}

// 五個分區的鍵與教材順序（頭頸、胸腹、背、上肢、下肢）
check('五個分區', EXTRA_BLOCKS.length === 5, EXTRA_BLOCKS);
check('分區順序依教材', EXTRA_BLOCKS.join() === 'head_neck,chest_abdomen,back,upper_limb,lower_limb');
check('分區鍵無重複', new Set(EXTRA_BLOCKS).size === 5);

// 細部位 → 分區
check('頭 → 頭頸', blockOfPart('head') === 'head_neck');
check('胸腹 → 胸腹', blockOfPart('chestAbdomen') === 'chest_abdomen');
check('背腰 → 背', blockOfPart('backWaist') === 'back');
check('掌 → 上肢', blockOfPart('hand') === 'upper_limb');
check('前臂 → 上肢', blockOfPart('forearm') === 'upper_limb');
check('膝 → 下肢', blockOfPart('knee') === 'lower_limb');
check('足 → 下肢', blockOfPart('foot') === 'lower_limb');
check('大腿 → 下肢', blockOfPart('thigh') === 'lower_limb');
check('空值回 null', blockOfPart(undefined) === null && blockOfPart('') === null && blockOfPart(null) === null);
check('未知部位回 null', blockOfPart('tail') === null);

// 每個細部位都必須落在五區之一，不能有映射到不存在的區
check('映射值都在五區內', Object.values(BLOCK_OF_PART).every((b) => EXTRA_BLOCKS.includes(b)));

// 真實資料：41 條目全部能歸區，且各區條目數與教材分節一致
type Item = { num: number; name: string; part: string; members: unknown[] };
const data = JSON.parse(readFileSync('data/extra-points.json', 'utf8')) as { items: Item[] };
const items = data.items;
const blockOf = (it: Item) => blockOfPart(it.part);
const unmapped = items.filter((it) => !blockOf(it)).map((it) => it.name);
check('資料 41 條目', items.length === 41, items.length);
check('每條都能歸區', unmapped.length === 0, unmapped);
const count = (b: string) => items.filter((it) => blockOf(it) === b).length;
check('頭頸 14 條', count('head_neck') === 14, count('head_neck'));
check('胸腹 2 條', count('chest_abdomen') === 2, count('chest_abdomen'));
check('背 7 條', count('back') === 7, count('back'));
check('上肢 11 條', count('upper_limb') === 11, count('upper_limb'));
check('下肢 7 條', count('lower_limb') === 7, count('lower_limb'));
check('五區合計等於全部', EXTRA_BLOCKS.reduce((n, b) => n + count(b), 0) === 41);

// 角落條目：教材未列的穴也要有區（夾承漿在頭、三角灸在胸腹、肩前在上肢）
const byName = (n: string) => items.find((it) => it.name === n);
check('夾承漿歸頭頸', blockOf(byName('夾承漿')!) === 'head_neck');
check('三角灸歸胸腹', blockOf(byName('三角灸')!) === 'chest_abdomen');
check('肩前歸上肢', blockOf(byName('肩前')!) === 'upper_limb');
check('印堂歸頭頸', blockOf(byName('印堂')!) === 'head_neck');

console.log(`extra-blocks: ${pass} 項通過`);
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
