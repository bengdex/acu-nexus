// 子部位分區：把身體切成可點選的方塊，供「選部位→飛近→標註」導航用。
// 判準用模型座標（y 為身高方向、x 為左右、z 為前後，單位 mm），不寫死包圍盒，
// 由資料點即時算出，所以換模型或補點都不必改表。
import type { Atlas, Point, Vec3 } from './data';

export type Face = 'front' | 'back';
/** 'L'／'R' 取單側；'B' 為跨左右的中軸部位（頭面、軀幹） */
export type PartSide = 'L' | 'R' | 'B';

export interface PartDef {
  id: string;
  /** 簡中標名，UI 端再用 toHant 轉繁 */
  zh: string;
  en: string;
  /** 這個部位從哪一面看得到；front 為 +z（掌側／腹側／膝前），back 為 -z（背側／膝後） */
  faces: Face[];
  /** 方塊要不要左右各畫一個；中軸部位（頭面、軀幹）只畫一個 */
  sides: PartSide[];
  test: (v: Vec3) => boolean;
}

const ax = (v: Vec3) => Math.abs(v[0]);

export const PARTS: PartDef[] = [
  { id: 'head', zh: '头面部', en: 'Head & face', faces: ['front', 'back'], sides: ['B'], test: (v) => v[1] >= 1500 },
  { id: 'chestAbdomen', zh: '胸腹部', en: 'Chest & abdomen', faces: ['front'], sides: ['B'], test: (v) => ax(v) < 150 && v[1] >= 900 && v[1] < 1455 && v[2] >= 0 },
  { id: 'backWaist', zh: '背腰部', en: 'Back & waist', faces: ['back'], sides: ['B'], test: (v) => ax(v) < 150 && v[1] >= 900 && v[1] < 1455 && v[2] < 0 },
  { id: 'upperArm', zh: '上臂', en: 'Upper arm', faces: ['front', 'back'], sides: ['L','R'], test: (v) => ax(v) >= 150 && v[1] >= 1100 && v[1] < 1460 },
  { id: 'forearm', zh: '前臂', en: 'Forearm', faces: ['front', 'back'], sides: ['L','R'], test: (v) => ax(v) >= 150 && v[1] >= 830 && v[1] < 1100 },
  { id: 'hand', zh: '手掌', en: 'Hand', faces: ['front', 'back'], sides: ['L','R'], test: (v) => ax(v) >= 150 && v[1] >= 620 && v[1] < 830 },
  { id: 'thigh', zh: '大腿', en: 'Thigh', faces: ['front', 'back'], sides: ['L','R'], test: (v) => ax(v) < 150 && v[1] >= 470 && v[1] < 900 },
  { id: 'knee', zh: '膝', en: 'Knee', faces: ['front', 'back'], sides: ['L','R'], test: (v) => ax(v) < 150 && v[1] >= 400 && v[1] < 470 },
  { id: 'lowerLeg', zh: '小腿', en: 'Lower leg', faces: ['front', 'back'], sides: ['L','R'], test: (v) => ax(v) < 150 && v[1] >= 62 && v[1] < 400 },
  { id: 'foot', zh: '足', en: 'Foot', faces: ['front', 'back'], sides: ['L','R'], test: (v) => v[1] < 62 },
];

export const PART_BY_ID = new Map(PARTS.map((p) => [p.id, p]));

/** 該部位（可限定單側）內的穴位；side 為 'B' 時左右都收 */
export function partPoints(atlas: Atlas, partId: string, side: PartSide = 'B'): Point[] {
  const def = PART_BY_ID.get(partId);
  if (!def) return [];
  return atlas.points.filter((p) => def.test(p.pos) && (side === 'B' || p.side === side));
}

export interface PartBox { min: Vec3; max: Vec3 }

/** 用部位內實際穴位座標算包圍盒，外扩 pad，並夾住最小邊長，避免只有兩三個穴時框太小 */
export function partBox(atlas: Atlas, partId: string, side: PartSide = 'B', pad = 28, minSize = 120): PartBox | null {
  const pts = partPoints(atlas, partId, side);
  if (!pts.length) return null;
  const min: Vec3 = [Infinity, Infinity, Infinity], max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const p of pts) for (let i = 0; i < 3; i++) {
    min[i] = Math.min(min[i], p.pos[i]);
    max[i] = Math.max(max[i], p.pos[i]);
  }
  for (let i = 0; i < 3; i++) {
    min[i] -= pad; max[i] += pad;
    const c = (min[i] + max[i]) / 2, s = max[i] - min[i];
    if (s < minSize) { min[i] = c - minSize / 2; max[i] = c + minSize / 2; }
  }
  return { min, max };
}

/** 從部位內隨機挑 n 個穴（同側優先，數量不足時補另一側），供方塊點擊後列清單 */
export function samplePoints(atlas: Atlas, partId: string, side: PartSide, n = 5): Point[] {
  const own = partPoints(atlas, partId, side);
  const pool = own.length >= n ? own : [...own, ...partPoints(atlas, partId, 'B').filter((p) => !own.includes(p))];
  const out: Point[] = [];
  const src = pool.slice();
  while (out.length < n && src.length) out.push(...src.splice(Math.floor(Math.random() * src.length), 1));
  return out;
}
