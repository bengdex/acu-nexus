// 透針線圖層：以圓柱＋箭頭表示「起點→終點」，兩端沿用既有的座標解析結果，不另建座標。
// 數量少（人工標註），每次整批重建即可。

import * as THREE from 'three';

export interface LinkItem {
  a: [number, number, number];
  b: [number, number, number];
  /** 中繼點：針身貼著彎曲的表面走時，用折線繞開皮下，不畫成一條穿肉的直線。 */
  via?: [number, number, number][];
  /** 針身半徑（mm）；透針這種要看清的長針可以加粗。 */
  radius?: number;
}

const RADIUS = 1.4;   // mm
const HEAD_LEN = 9;   // mm
const HEAD_R = 3.2;   // mm
const UP = new THREE.Vector3(0, 1, 0);

export class AnnoLinks {
  readonly group = new THREE.Group();
  private material = new THREE.MeshStandardMaterial({ color: '#8a3b2b', roughness: 0.55, metalness: 0 });
  private shown = true;

  constructor() {
    this.group.name = 'anno-links';
  }

  setColor(c: string) { this.material.color.set(c); }
  setVisible(v: boolean) { this.shown = v; this.group.visible = v; }
  get visible() { return this.shown; }

  set(items: LinkItem[]) {
    for (const c of [...this.group.children]) {
      this.group.remove(c);
      const g = (c as THREE.Mesh).geometry;
      if (g) g.dispose();
    }
    const dir = new THREE.Vector3();
    for (const it of items) {
      const pts = [it.a, ...(it.via ?? []), it.b].map((q) => new THREE.Vector3().fromArray(q));
      const r = it.radius ?? RADIUS;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        dir.subVectors(b, a);
        const len = dir.length();
        if (len < 1) continue;
        dir.normalize();
        const last = i === pts.length - 2;
        const bodyLen = Math.max(1, len - (last ? HEAD_LEN : 0));
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, bodyLen, 8, 1, true), this.material);
        shaft.position.copy(a).addScaledVector(dir, bodyLen / 2);
        shaft.quaternion.setFromUnitVectors(UP, dir);
        this.group.add(shaft);
        if (last) {
          const head = new THREE.Mesh(new THREE.ConeGeometry(Math.max(HEAD_R, r * 1.6), HEAD_LEN, 10), this.material);
          head.position.copy(b).addScaledVector(dir, -HEAD_LEN / 2);
          head.quaternion.setFromUnitVectors(UP, dir);
          this.group.add(head);
        }
      }
    }
    this.group.visible = this.shown && items.length > 0;
  }
}
