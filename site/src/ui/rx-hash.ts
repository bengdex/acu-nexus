// 針方的位址（深連結）：貼給同門就能直達同一方、同一種亮法。
//   tb:RX-TB-018        → #rx=RX-TB-018          只亮主穴＋配穴
//   tbmod:RX-TB-018     → #rx=RX-TB-018,mod      連加減穴一起亮
//   ni:RX-NH-001        → #rx=RX-NH-001          倪師針方（無加減層，,mod 不適用）
// 非針方的分組 id 一律不產生位址（穴位維持原本的 #<point id>）。

const TB = /^(tb|tbmod|ni):(RX-TB|RX-NH)-(\d{3})$/;
const HASH = /^rx=(RX-TB|RX-NH)-(\d{3})(,mod)?$/;

/** 分組 id → 位址片段（不含 #）；不是針方就回 null。 */
export function rxHashOf(id: string | null | undefined): string | null {
  const m = TB.exec(id ?? '');
  return m ? `#rx=${m[2]}-${m[3]}${m[1] === 'tbmod' ? ',mod' : ''}` : null;
}

/** 位址（含或不含 #）→ 分組 id 與是否連加減亮；不是針方位址就回 null。 */
export function parseRxHash(hash: string): { id: string; mod: boolean } | null {
  const m = HASH.exec(hash.replace(/^#/, ''));
  return m ? { id: `${m[1]}-${m[2]}`, mod: !!m[3] } : null;
}

/** 深連結用的完整網址（給「複製連結」按鈕與複製文字尾巴）。 */
export function rxUrlOf(siteUrl: string, id: string, mod: boolean): string {
  const h = rxHashOf(`tb${mod ? 'mod' : ''}:${id}`);
  return `${siteUrl}${h ?? ''}`;
}
