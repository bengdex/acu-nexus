// 针方（针灸处方）静态表：首期人工策展，每方标出处与流派，不新增数据文件、零 runtime 依赖。
// 四类：classic 传统经穴｜classicThrough 传统经穴＋透针｜classicOther 传统经穴＋其他流派｜
//       classicOtherThrough 传统经穴＋其他流派＋透针。
// points 为 361 经穴穴码（可 3D 定位）；extra 为模型未收录的流派点；through 为透针起讫穴对。

export type RxCategory = 'classic' | 'classicThrough' | 'classicOther' | 'classicOtherThrough';
export const RX_CATEGORIES: RxCategory[] = ['classic', 'classicThrough', 'classicOther', 'classicOtherThrough'];

export interface RxThrough { from: string; to: string }
export interface RxExtra { name: string }
export interface Prescription {
  id: string;
  name: string;
  category: RxCategory;
  school?: string;
  source: string;
  points: string[];
  extra?: RxExtra[];
  through?: RxThrough[];
}

export const PRESCRIPTIONS: Prescription[] = [
  // —— 1. 传统经穴 ——
  {
    id: 'shouzu12', name: '手足十二针', category: 'classic', school: '王乐亭',
    source: '王乐亭常用针灸方',
    points: ['LI4', 'PC6', 'LI11', 'SP6', 'ST36', 'GB34'],
  },
  {
    id: 'bushen3-jing', name: '补肾三针（经穴版）', category: 'classic',
    source: '99 健康网《针灸补肾三针是哪三针》',
    points: ['CV4', 'BL23', 'KI3'],
  },
  {
    id: 'bushen3-kidney', name: '补肾三针（肾经穴版）', category: 'classic',
    source: '肾经三针配伍：太溪、复溜、水泉',
    points: ['KI3', 'KI7', 'KI5'],
  },
  {
    id: 'sizong', name: '四总穴', category: 'classic',
    source: '《针灸大成》四总穴歌',
    points: ['ST36', 'BL40', 'LU7', 'LI4'],
  },
  // —— 2. 传统经穴＋透针 ——
  {
    id: 'shiertou', name: '十二透穴', category: 'classicThrough', school: '王乐亭',
    source: '王乐亭常用针灸方（腋缝透胛缝为经外奇穴，未收录）',
    points: ['LI15', 'HT1', 'LI11', 'HT3', 'TE5', 'PC6', 'TE4', 'PC7', 'LI4', 'PC8',
      'GB30', 'GB20', 'GB33', 'LR8', 'GB34', 'SP9', 'GB39', 'SP6', 'BL60', 'KI3', 'LR3', 'KI1'],
    through: [
      { from: 'LI15', to: 'HT1' }, { from: 'LI11', to: 'HT3' }, { from: 'TE5', to: 'PC6' },
      { from: 'TE4', to: 'PC7' }, { from: 'LI4', to: 'PC8' }, { from: 'GB30', to: 'GB20' },
      { from: 'GB33', to: 'LR8' }, { from: 'GB34', to: 'SP9' }, { from: 'GB39', to: 'SP6' },
      { from: 'BL60', to: 'KI3' }, { from: 'LR3', to: 'KI1' },
    ],
  },
  {
    id: 'hegu-laogong', name: '合谷透劳宫', category: 'classicThrough',
    source: '王乐亭十二透穴（单条）',
    points: ['LI4', 'PC8'],
    through: [{ from: 'LI4', to: 'PC8' }],
  },
  // —— 3. 传统经穴＋其他流派 ——
  {
    id: 'bi3', name: '鼻三针', category: 'classicOther', school: '靳三针',
    source: '靳三针疗法（鼻三针）',
    points: ['LI20'],
    extra: [{ name: '上迎香（鼻通）' }, { name: '印堂' }],
  },
  {
    id: 'linggu-dabai', name: '灵骨大白', category: 'classicOther', school: '董氏奇穴',
    source: '董氏奇穴倒马针法（大白即三间 LI3）',
    points: ['LI3'],
    extra: [{ name: '灵骨' }],
  },
  // —— 4. 传统经穴＋其他流派＋透针 ——
  {
    id: 'baihui-qianding', name: '百会透前顶', category: 'classicOtherThrough', school: '头皮针',
    source: "Tai's Scalp Acupuncture 头皮针沿皮透刺",
    points: ['GV20', 'GV21'],
    through: [{ from: 'GV20', to: 'GV21' }],
  },
];

export const RX_BY_ID = new Map(PRESCRIPTIONS.map((p) => [p.id, p]));

/** 针方可定位的 361 穴码。 */
export function rxPoints(id: string): string[] {
  return RX_BY_ID.get(id)!.points;
}

/** 搜索用：针方名（含流派名）折叠匹配，回传命中的针方。 */
export function searchPrescriptions(folded: string, foldZhOf: (s: string) => string): Prescription[] {
  if (!folded) return [];
  return PRESCRIPTIONS.filter((p) => {
    const names = [p.name, ...(p.school ? [p.school] : [])];
    return names.some((n) => foldZhOf(n).includes(folded));
  });
}
