// 定位文字驗收：152 骨名覆蓋 + 翻譯樣本 + 定位句三語言
import { readFileSync } from 'node:fs';
import { boneZh, locationText, mmToCun } from '../site/src/ui/bone';
import { toHant } from '../site/src/ui/zh';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' | ' + extra : ''}`);
  ok ? pass++ : fail++;
};

const d = JSON.parse(readFileSync('./data/points.json', 'utf8'));
const allBones = [...new Set(d.points.map((p: any) => p.nearest_bone))] as string[];

// 1) 覆蓋：每個骨名都翻得出、且無拉丁字母殘留
const untranslated: string[] = [];
for (const b of allBones) {
  const z = boneZh(b);
  if (!z || /[A-Za-z]/.test(z)) untranslated.push(`${b} -> ${z}`);
}
check(`全部 ${allBones.length} 個骨名完成中文翻譯且無英文殘留`, untranslated.length === 0,
  untranslated.slice(0, 5).join('；'));

// 2) 翻譯樣本
check('Second rib.l', boneZh('Second rib.l') === '第二肋骨（左）', boneZh('Second rib.l'));
check('Vertebra C5', boneZh('Vertebra C5') === '第5颈椎', boneZh('Vertebra C5'));
check('Vertebra T1', boneZh('Vertebra T1') === '第1胸椎', boneZh('Vertebra T1'));
check('Vertebra L3', boneZh('Vertebra L3') === '第3腰椎', boneZh('Vertebra L3'));
check('Distal phalanx hand.l', boneZh('Distal phalanx of first finger of hand.l') === '手第一指远节指骨（左）',
  boneZh('Distal phalanx of first finger of hand.l'));
check('Proximal phalanx foot.r', boneZh('Proximal phalanx of fifth finger of foot.r') === '足第五趾近节趾骨（右）',
  boneZh('Proximal phalanx of fifth finger of foot.r'));
check('Clavicle.r', boneZh('Clavicle.r') === '锁骨（右）', boneZh('Clavicle.r'));
check('Atlas (C1)', boneZh('Atlas (C1)') === '寰椎（第1颈椎）', boneZh('Atlas (C1)'));
check('Mandible 中線無左右', boneZh('Mandible') === '下颌骨', boneZh('Mandible'));
check('Upper medial incisor', boneZh('Upper medial incisor') === '上颌中切牙', boneZh('Upper medial incisor'));

// 3) mm→同身寸換算（1 寸 = 21.5 mm，一位小數）
check('21.5 mm = 1.0 寸', mmToCun(21.5) === '1.0', mmToCun(21.5));
check('7.3 mm = 0.3 寸', mmToCun(7.3) === '0.3', mmToCun(7.3));

// 4) 定位句三語言（距離以同身寸 cun 為單位）
const en = locationText('Clavicle.l', 12.34, 'en');
const zh = locationText('Clavicle.l', 12.34, 'zh');
const hant = locationText('Clavicle.l', 12.34, 'zh-Hant');
check('EN 定位句', /cun from the/.test(en) && /not a needling depth/.test(en), en);
check('簡 定位句', zh.includes('距') && zh.includes('锁骨（左）') && zh.includes('寸') && zh.includes('非进针深度'), zh);
check('繁 定位句轉繁', hant.includes('鎖骨（左）') && hant.includes('寸') && hant.includes('非進針深度'), hant);
check('复制→複製（不轉復）', toHant('复制链接') === '複製連結', toHant('复制链接'));

console.log(`\n定位文字 ${pass + fail} 項：通過 ${pass}，失敗 ${fail}`);
process.exit(fail ? 1 : 0);
