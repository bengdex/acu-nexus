// 解剖骨名英→中翻譯與定位句。資料只給 Z-Anatomy 英文骨名（nearest_bone），
// 這裡用規則模板翻成中文；資料檔不動、零新增依賴。
import { toHant } from './zh';
import { boneName } from '../data';

const ORD: Record<string, string> = {
  First: '第一', Second: '第二', Third: '第三', Fourth: '第四', Fifth: '第五',
  Sixth: '第六', Seventh: '第七', Eighth: '第八', Ninth: '第九', Tenth: '第十',
  Eleventh: '第十一', Twelfth: '第十二',
};

// 單一骨名與牙齒（簡體中文）
const SIMPLE: Record<string, string> = {
  'Atlas (C1)': '寰椎（第1颈椎）',
  'Body of sternum': '胸骨体',
  'Manubrium of sternum': '胸骨柄',
  'Xiphoid process': '剑突',
  Calcaneus: '跟骨',
  Clavicle: '锁骨',
  Coccyx: '尾骨',
  Femur: '股骨',
  Fibula: '腓骨',
  'Frontal bone': '额骨',
  'Hip bone': '髋骨',
  Humerus: '肱骨',
  'Hyoid bone': '舌骨',
  'Lunate bone': '月骨',
  Mandible: '下颌骨',
  Maxilla: '上颌骨',
  'Nasal bone': '鼻骨',
  'Navicular bone': '足舟骨',
  'Occipital bone': '枕骨',
  'Parietal bone': '顶骨',
  Patella: '髌骨',
  'Pisiform bone': '豌豆骨',
  Radius: '桡骨',
  Sacrum: '骶骨',
  Scapula: '肩胛骨',
  Talus: '距骨',
  'Temporal bone': '颞骨',
  Tibia: '胫骨',
  'Trapezium bone': '大多角骨',
  Ulna: '尺骨',
  'Zygomatic bone': '颧骨',
  'Upper first premolar': '上颌第一前磨牙',
  'Upper medial incisor': '上颌中切牙',
};

function coreZh(core: string): string {
  let m;
  if ((m = core.match(/^(\w+) rib$/)) && ORD[m[1]]) return ORD[m[1]] + '肋骨';
  if ((m = core.match(/^Vertebra ([CTL])(\d+)$/))) {
    const v = m[1] === 'C' ? '颈椎' : m[1] === 'T' ? '胸椎' : '腰椎';
    return '第' + m[2] + v;
  }
  if ((m = core.match(/^(Distal|Middle|Proximal) phalanx of (\w+) finger of (hand|foot)$/))) {
    const seg = m[1] === 'Distal' ? '远节' : m[1] === 'Middle' ? '中节' : '近节';
    const hand = m[3] === 'hand';
    const ord = ORD[m[2][0].toUpperCase() + m[2].slice(1)];
    return (hand ? '手' : '足') + ord + (hand ? '指' : '趾') + seg + (hand ? '指骨' : '趾骨');
  }
  if ((m = core.match(/^(\w+) metacarpal bone$/)) && ORD[m[1]]) return ORD[m[1]] + '掌骨';
  if ((m = core.match(/^(\w+) metatarsal bone$/)) && ORD[m[1]]) return ORD[m[1]] + '跖骨';
  if (SIMPLE[core]) return SIMPLE[core];
  return '';
}

/** 英文骨名（含 .l/.r）→ 中文骨名（簡體）。無法翻譯回傳空字串，由覆蓋測試把關。 */
export function boneZh(en: string): string {
  const { name, side } = boneName(en);
  const core = coreZh(name);
  if (!core) return '';
  return core + (side ? `（${side === 'L' ? '左' : '右'}）` : '');
}

/**
 * 模型標準同身寸：由上肢長骨骨度分寸校正（前臂 12 寸、上臂 9 寸，實測每寸約 21.5 mm）。
 * 同身寸為比例單位，此單一尺度用於把模型中的參考物直線距離折算為 cun。
 */
export const MM_PER_CUN = 21.5;
export const mmToCun = (mm: number) => (mm / MM_PER_CUN).toFixed(1);

/** 定位句：依語言回傳；參考物距離以同身寸（cun）為單位，固定聲明非進針深度。 */
export function locationText(en: string, distMm: number, lang: string): string {
  const cun = mmToCun(distMm);
  if (lang === 'en') {
    const { name } = boneName(en);
    return `${cun} cun from the ${name} (straight-line distance in this model, not a needling depth)`;
  }
  const zh = `距${boneZh(en)} ${cun} 寸（模型中的直线几何距离，非进针深度）`;
  return lang === 'zh-Hant' ? toHant(zh) : zh;
}
