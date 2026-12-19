// 區域標註的 3D 圖層：把「一塊範圍」畫在皮膚上，與單穴的圓盤分開。
// 兩種形狀：polygon＝依序頂點圍出的多邊形（四神聰四方、三角灸三角）；
//          band＝沿一條中心線向兩側各展半個帶寬（夾脊沿脊旁的一條縱帶）。
// 幾何由呼叫端投到皮膚並沿法線抬起，本類只負責三角化與描邊；座標單位 mm。

import * as THREE from 'three';

export interface AreaItem {
  shape: 'polygon' | 'band';
  /** 已貼皮並抬起的點列 */
  pts: [number, number, number][];
  /** band 帶寬（mm），預設 12 */
  width?: number;
  color?: string;
  opacity?: number;
}

const INK = '#241f1b';

export class AnnoAreas {
  readonly group = new THREE.Group();
  private fills: THREE.Mesh[] = [];
  private lines: THREE.Line[] = [];
  private shown = true;
  /** 每個區域自己的填充不透明度，供 hover 高亮後還原。 */
  private baseOpacity: number[] = [];
  private hl = -1;

  constructor() {
    this.group.renderOrder = 3;
  }

  private clear() {
    for (const m of this.fills) {
      this.group.remove(m);
      (m.geometry as THREE.BufferGeometry).dispose();
      (m.material as THREE.Material).dispose();
    }
    for (const l of this.lines) {
      this.group.remove(l);
      (l.geometry as THREE.BufferGeometry).dispose();
      (l.material as THREE.Material).dispose();
    }
    this.fills = [];
    this.lines = [];
    this.baseOpacity = [];
    this.hl = -1;
  }

  /** band：把中心線折點向左右各推 width/2，回傳兩條側線。 */
  private bandEdges(pts: [number, number, number][], width: number) {
    const half = width / 2;
    const left: THREE.Vector3[] = [];
    const right: THREE.Vector3[] = [];
    const up = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < pts.length; i++) {
      const p = new THREE.Vector3(...pts[i]);
      const a = new THREE.Vector3(...pts[Math.max(0, i - 1)]);
      const b = new THREE.Vector3(...pts[Math.min(pts.length - 1, i + 1)]);
      const t = b.clone().sub(a);
      if (t.lengthSq() < 1e-6) t.set(0, 1, 0);
      t.normalize();
      let side = new THREE.Vector3().crossVectors(t, up);
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      side.normalize().multiplyScalar(half);
      left.push(p.clone().add(side));
      right.push(p.clone().sub(side));
    }
    return { left, right };
  }

  set(items: AreaItem[]) {
    this.clear();
    for (const it of items) {
      const color = new THREE.Color(it.color ?? '#b0713a');
      // 三角形這種小面積要濃一點才看得出範圍；長條帶放淡，免得蓋住經絡線
      const baseOpacity = it.opacity ?? (it.shape === 'polygon' ? 0.38 : 0.28);
      const fillMat = new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: baseOpacity,
        side: THREE.DoubleSide, depthWrite: false, polygonOffset: true,
        polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      const lineMat = new THREE.LineBasicMaterial({ color: new THREE.Color(INK), transparent: true, opacity: 0.95, depthWrite: false });

      let verts: THREE.Vector3[] = [];
      let outline: THREE.Vector3[] = [];
      if (it.shape === 'band') {
        const { left, right } = this.bandEdges(it.pts, it.width ?? 12);
        // 三角帶：左 i、右 i、右 i+1 / 左 i、右 i+1、左 i+1
        for (let i = 0; i < left.length - 1; i++) {
          verts.push(left[i], right[i], right[i + 1], left[i], right[i + 1], left[i + 1]);
        }
        outline = [...left, ...right.slice().reverse(), left[0]];
      } else {
        const pts3 = it.pts.map((p) => new THREE.Vector3(...p));
        // 以首點為扇心三角化（凸多邊形足夠；奇穴範圍都是凸的）
        for (let i = 1; i < pts3.length - 1; i++) verts.push(pts3[0], pts3[i], pts3[i + 1]);
        outline = [...pts3, pts3[0]];
      }

      const g = new THREE.BufferGeometry().setFromPoints(verts);
      const fill = new THREE.Mesh(g, fillMat);
      fill.frustumCulled = false;
      fill.renderOrder = 3;
      this.group.add(fill);
      this.fills.push(fill);
      this.baseOpacity.push(baseOpacity);

      const lg = new THREE.BufferGeometry().setFromPoints(outline);
      const line = new THREE.Line(lg, lineMat);
      line.frustumCulled = false;
      line.renderOrder = 5;
      this.group.add(line);
      this.lines.push(line);
    }
    this.group.visible = this.shown && items.length > 0;
    return this.fills.length;
  }

  get count() { return this.fills.length; }

  /** 射線命中哪一塊區域：回傳 fills 的索引（與 set() 輸入順序一致）；未命中回 null。 */
  pick(ray: THREE.Raycaster): number | null {
    if (!this.group.visible || !this.fills.length) return null;
    const hits = ray.intersectObjects(this.fills, false);
    for (const h of hits) {
      const i = this.fills.indexOf(h.object as THREE.Mesh);
      if (i >= 0) return i;
    }
    return null;
  }

  /** hover 高亮：滑過時把該區域填充提亮，其餘回到各自原本的不透明度。 */
  setHighlight(i: number | null) {
    const k = i ?? -1;
    if (k === this.hl) return;
    this.hl = k;
    this.fills.forEach((m, idx) => {
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = idx === k ? Math.min(0.6, (this.baseOpacity[idx] ?? 0.3) + 0.18) : (this.baseOpacity[idx] ?? 0.3);
    });
  }

  setVisible(v: boolean) {
    this.shown = v;
    this.group.visible = v && this.fills.length > 0;
  }
}
