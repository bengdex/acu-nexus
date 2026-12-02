// 透針線圖層：以圓柱＋箭頭表示「起點→終點」，兩端沿用既有的座標解析結果，不另建座標。
// 數量少（人工標註），每次整批重建即可。

import * as THREE from 'three';

export interface LinkItem { a: [number, number, number]; b: [number, number, number] }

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
    const a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3();
    for (const it of items) {
      a.fromArray(it.a); b.fromArray(it.b);
      dir.subVectors(b, a);
      const len = dir.length();
      if (len < 1) continue;
      dir.normalize();
      const bodyLen = Math.max(1, len - HEAD_LEN);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(RADIUS, RADIUS, bodyLen, 8, 1, true), this.material);
      shaft.position.copy(a).addScaledVector(dir, bodyLen / 2);
      shaft.quaternion.setFromUnitVectors(UP, dir);
      const head = new THREE.Mesh(new THREE.ConeGeometry(HEAD_R, HEAD_LEN, 10), this.material);
      head.position.copy(b).addScaledVector(dir, -HEAD_LEN / 2);
      head.quaternion.setFromUnitVectors(UP, dir);
      this.group.add(shaft, head);
    }
    this.group.visible = this.shown && items.length > 0;
  }
}
