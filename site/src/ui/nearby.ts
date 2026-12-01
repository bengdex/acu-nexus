// 鄰近穴位：以選取點為圓心，用模型 3D 直線距離（同身寸半徑）找同側＋中線的穴位。
// 模型幾何距離，非體表實際路徑；資料檔不動、零新增依賴。
import type { Point } from '../data';
import { MM_PER_CUN } from './bone';

export const NEARBY_RADII_CUN = [0.5, 1, 2, 3] as const;

// 同側＋中線：L 只找 L/M，R 只找 R/M，中線點則兩側都算
function sideOk(selSide: string, candSide: string): boolean {
  if (selSide === 'M') return true;
  return candSide === selSide || candSide === 'M';
}

/** 回傳鄰近點在 atlas.points 中的索引（不含選取點本身），半徑含邊界。 */
export function nearbyIndices(points: Point[], selIndex: number, radiusCun: number): number[] {
  const sel = points[selIndex];
  const rMm = radiusCun * MM_PER_CUN;
  const [sx, sy, sz] = sel.pos;
  const out: number[] = [];
  for (let i = 0; i < points.length; i++) {
    if (i === selIndex) continue;
    const q = points[i];
    if (!sideOk(sel.side, q.side)) continue;
    const d = Math.hypot(q.pos[0] - sx, q.pos[1] - sy, q.pos[2] - sz);
    if (d <= rMm) out.push(i);
  }
  return out;
}
