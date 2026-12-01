import * as THREE from 'three';

// 鄰近穴位範圍圈：單位圓幾何（半徑 1），使用時以 mm 縮放，並在每 frame 對齊鏡頭朝向（永遠正圓）。
// 只畫金色環線，不填充；關閉或無選穴時隱藏。
const SEGMENTS = 120;
const RING_COLOR = '#d99a2b';

export class NearbyRing {
  readonly object: THREE.Line;
  private center = new THREE.Vector3();
  private radiusMm = 0;

  constructor() {
    const v: THREE.Vector3[] = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      const a = (i / SEGMENTS) * Math.PI * 2;
      v.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(v);
    const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(RING_COLOR), transparent: true, opacity: 0.95 });
    this.object = new THREE.Line(geo, mat);
    this.object.frustumCulled = false;
    this.object.visible = false;
  }

  /** center 為選取點的世界位置，radiusMm 為寸半徑換算後的 mm；0 表示關閉。 */
  set(center: THREE.Vector3, radiusMm: number) {
    this.center.copy(center);
    this.radiusMm = radiusMm;
    this.object.visible = radiusMm > 0;
  }

  /** 每 frame 呼叫：位置、縮放與鏡頭對齊。 */
  update(camera: THREE.Camera) {
    if (!this.object.visible) return;
    this.object.position.copy(this.center);
    this.object.scale.setScalar(this.radiusMm);
    this.object.quaternion.copy(camera.quaternion);
  }
}
