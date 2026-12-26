// 私有針方：公開版必須一條都沒有；本機若有私有檔，資料要齊、要標明未記錄的東西。
// 這裡只驗資料與檔案內容，不打進 Vite 的虛擬模組（單元測試環境沒有它）。

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { TCM_RX, tcmRxById } from '../site/src/ui/tcm-rx';

let pass = 0;
const fails: string[] = [];
function check(name: string, ok: boolean, got?: unknown) {
  if (ok) pass++;
  else fails.push(`${name}${got === undefined ? '' : ` → ${JSON.stringify(got)}`}`);
}

// 測試檔會被打包到 /tmp 執行，import.meta.url 不指向 repo；run.mjs 已把 cwd 設在 repo 根
const priv = resolve(process.cwd(), 'site/private/tcm-rx.local.ts');
const hasPriv = existsSync(priv);

check('TCM_RX 是陣列', Array.isArray(TCM_RX));
check('查無此方回 undefined', tcmRxById('RX-TCM-404') === undefined);
// 公開建置走空表：單元測試的替身也是空表，所以這裡必須 0 條，否則等於私方漏進公開版
check('測試環境空表（公開版不帶私方）', TCM_RX.length === 0, TCM_RX.length);

if (hasPriv) {
  const src = readFileSync(priv, 'utf8');
  check('私有檔有止痛針方', /name:\s*'止痛針方'/.test(src));
  check('私有檔主穴公孫', /main:\s*\['SP4'\]/.test(src));
  check('私有檔透針到腳跟', /to:\s*'heel'/.test(src));
  check('私有檔起針區半徑 22mm', /areaRadius:\s*22/.test(src));
  check('私有檔男左女右', /sideRule:\s*'maleLeftFemaleRight'/.test(src));
  check('私有檔聲明未記深度與療效', /深度/.test(src) && /療效/.test(src));
  check('私有檔有來源', /source:/.test(src));
  check('私有檔有老十針', /name:\s*'老十針'/.test(src));
  check('老十針取上脘中脘下脘氣海', /main:\s*\['CV13', 'CV12', 'CV10', 'CV6'/.test(src));
  check('老十針天樞足三里內關取雙', /double:\s*\['ST25', 'ST36', 'PC6'\]/.test(src));
  check('私有檔有十全大補針', /name:\s*'十全大補針'/.test(src));
  check('十全大補針取關元與水道', /'CV4'/.test(src) && /'ST28'/.test(src));
  check('水道標別名強腎', /alias:\s*\{\s*ST28:\s*'強腎'/.test(src));
  check('多穴方為雙側', (src.match(/sideRule:\s*'bilateral'/g) ?? []).length >= 2);
} else {
  // 沒有私有檔也要能過：這一支測的是「不該出現」，不是「必須存在」
  check('無私有檔時略過內容檢查', true);
}

if (fails.length) {
  console.error(`✗ test_tcm_rx：${pass} 過 / ${fails.length} 敗`);
  for (const f of fails) console.error('  - ' + f);
  process.exit(1);
}
console.log(`✓ test_tcm_rx：${pass} 項全過（私有檔${hasPriv ? '在' : '不在'}）`);
