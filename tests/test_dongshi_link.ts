/**
 * 針方區到董氏 2D 圖集的入口。圖集本身是單檔頁（site/public/dongshi/index.html），
 * 不在站內資料流裡；這裡只守它存在、可深連結、不被搜尋引擎收錄，且入口沒被改掉。
 */
import { readFileSync } from 'node:fs';

let pass = 0;
const fails: string[] = [];
function check(name: string, ok: boolean, got?: unknown) {
  if (ok) pass++;
  else fails.push(`${name}${got === undefined ? '' : ` → ${JSON.stringify(got)}`}`);
}

const atlas = readFileSync('site/public/dongshi/index.html', 'utf8');
const explorer = readFileSync('site/src/ui/explorer.ts', 'utf8');
const i18n = readFileSync('site/src/i18n.ts', 'utf8');
const index = readFileSync('site/index.html', 'utf8');

check('圖集頁存在且有內嵌資料集', atlas.includes('id="dataset"'));
check('圖集頁支援 #<id> 深連結', atlas.includes('function parseHash'));
check('圖集頁是 noindex', /noindex/.test(atlas.slice(0, 2000)));
check('針方區有圖集入口連結', explorer.includes('href="dongshi/"'));
check('入口連結另開分頁且不帶 referrer', explorer.includes('target="_blank" rel="noopener"'));
check('入口文案有 en 與 zh 兩版', (i18n.match(/rxDongshi:/g) ?? []).length === 2);
check('首頁仍保留圖集入口', index.includes('href="dongshi/"'));

console.log(`dongshi-link: ${pass} 項通過`);
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
