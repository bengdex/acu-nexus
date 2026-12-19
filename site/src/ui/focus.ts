/**
 * 標註點聚焦距離（純函式，便於單元測試）。
 *
 * 以前單穴跳轉固定用 420 mm，在背部這種大面上會貼到皮膚、看不到周邊結構。
 * 現在改由「該點所屬最小部位的包圍盒對角長」決定：手部小、軀幹大，各自取景。
 *
 * 幾何：畫面在距離 d 處的較短邊長 = 2·d·tan(較窄半視角)，
 * 故要讓長度 L 入鏡，需要 d = L / (2·tan(較窄半視角))。
 *
 * @param sizeMm 所屬部位包圍盒對角長（mm）；未知時傳 0
 * @param fovDeg 相機垂直視角（度）
 * @param aspect 視窗寬高比
 */
export function annoFocusDistance(sizeMm: number, fovDeg: number, aspect: number): number {
  const vfov = (fovDeg * Math.PI) / 180;
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * Math.max(aspect, 0.2));
  const halfTan = Math.tan(Math.min(vfov, hfov) / 2);
  // 部位對角的八成五要入鏡；部位未知時退用 420 mm 的等效取景
  const need = sizeMm > 0 ? sizeMm * 0.85 : 420;
  const fit = need / (2 * halfTan);
  // 最小保證：畫面較短邊至少 240 mm，避免小部位貼臉
  const floorDist = 240 / (2 * halfTan);
  return Math.min(1150, Math.max(420, fit, floorDist));
}
