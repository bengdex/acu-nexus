import * as THREE from 'three';

// 特定穴分組標註圈：billboard 正圓（每 frame 對齊鏡頭），雙環設計——外深內淺，
// 確保在膚色與任何經絡色上都有高對比。分組模式下經絡線全部隱藏，改用圓圈標註穴位。
const SEGMENTS = 96;
const DARK = '#1d1b19';
const LIGHT = '#fbf8f2';
const INNER_FACTOR = 0.84; // 內環相對外環的半徑比，形成描邊效果

export interface RingSpec { center: THREE.Vector3; radiusMm: number }

interface Unit { dark: THREE.Line; light: THREE.Line; center: THREE.Vector3; radius: number }

function unitCircle(): THREE.BufferGeometry {
  const v: THREE.Vector3[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const a = (i / SEGMENTS) * Math.PI * 2;
    v.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
  }
  return new THREE.BufferGeometry().setFromPoints(v);
}

export class GroupRings {
  readonly object: THREE.Group;
  private units: Unit[] = [];
  private darkGeo = unitCircle();
  private lightGeo = unitCircle();

  constructor() {
    this.object = new THREE.Group();
    this.object.visible = false;
  }

  /** 以 specs 重建標註圈；空陣列（或長度 0）即隱藏。 */
  set(specs: RingSpec[]) {
    while (this.units.length < specs.length) {
      const dark = new THREE.Line(this.darkGeo, new THREE.LineBasicMaterial({
        color: new THREE.Color(DARK), transparent: true, opacity: 0.95,
      }));
      const light = new THREE.Line(this.lightGeo, new THREE.LineBasicMaterial({
        color: new THREE.Color(LIGHT), transparent: true, opacity: 0.95,
      }));
      dark.frustumCulled = false; light.frustumCulled = false;
      const u: Unit = { dark, light, center: new THREE.Vector3(), radius: 0 };
      this.units.push(u);
      this.object.add(dark, light);
    }
    this.units.forEach((u, i) => {
      const spec = specs[i];
      const on = !!spec;
      u.dark.visible = on; u.light.visible = on;
      if (on) {
        u.center.copy(spec.center);
        u.radius = spec.radiusMm;
      }
    });
    this.object.visible = specs.length > 0;
  }

  /** 每 frame 呼叫：位置、縮放與鏡頭對齊。 */
  update(camera: THREE.Camera) {
    if (!this.object.visible) return;
    for (const u of this.units) {
      if (!u.dark.visible) continue;
      u.dark.position.copy(u.center);
      u.light.position.copy(u.center);
      u.dark.scale.setScalar(u.radius);
      u.light.scale.setScalar(u.radius * INNER_FACTOR);
      u.dark.quaternion.copy(camera.quaternion);
      u.light.quaternion.copy(camera.quaternion);
    }
  }
}
