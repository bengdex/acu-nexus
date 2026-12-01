import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import type { Atlas, Ruler, Vec3 } from '../data';
import { PointCloud } from './points';

// The 31 instances of the 27 proportional bone measurements: dashed segments between the two ends, drawn twice
// (crisp where visible, faint where the body hides them), with ring markers at the ends and a cun label each.
// Each ruler owns a sub-group so the UI can show a single body region at a time.
export interface RulerLabel { ruler: Ruler; a: THREE.Vector3; b: THREE.Vector3; mid: THREE.Vector3; out: THREE.Vector3; el?: HTMLElement }
export interface RulerGroup { ruler: Ruler; group: THREE.Group; ends: PointCloud; mats: LineMaterial[]; labels: RulerLabel[] }

export class RulerSet {
  readonly group = new THREE.Group();
  readonly labels: RulerLabel[] = [];
  readonly groups: RulerGroup[] = [];

  constructor(atlas: Atlas, ink: string) {
    const center = new THREE.Vector3(0, 0, 0);
    for (const r of atlas.rulers.rulers) {
      const pos: number[] = [];
      const endPos: number[] = [];
      const labels: RulerLabel[] = [];
      for (const inst of r.instances) {
        pos.push(...inst.a, ...inst.b);
        endPos.push(...inst.a, ...inst.b);
        const a = new THREE.Vector3(...(inst.a as Vec3)), b = new THREE.Vector3(...(inst.b as Vec3));
        const mid = a.clone().add(b).multiplyScalar(0.5);
        center.set(0, mid.y, 0);
        const out = mid.clone().sub(center); out.y = 0;
        if (out.lengthSq() < 1) out.set(0, 0, 1);
        const lab = { ruler: r, a, b, mid, out: out.normalize() };
        labels.push(lab);
        this.labels.push(lab);
      }
      const sub = new THREE.Group();
      const mats: LineMaterial[] = [];
      const mk = (opacity: number, depthTest: boolean) => {
        const geo = new LineSegmentsGeometry(); geo.setPositions(pos);
        const mat = new LineMaterial({ color: new THREE.Color(ink), linewidth: 1.4, worldUnits: false, dashed: true, dashSize: 7, gapSize: 4.5, transparent: opacity < 1, opacity, depthTest, depthWrite: false });
        const l = new LineSegments2(geo, mat); l.computeLineDistances(); l.renderOrder = depthTest ? 4 : 5; l.frustumCulled = false;
        mats.push(mat); sub.add(l);
      };
      mk(1, true);
      mk(0.28, false);
      const col = new THREE.Color(ink);
      const cols = new Float32Array(endPos.length); for (let i = 0; i < cols.length; i += 3) cols.set([col.r, col.g, col.b], i);
      const ends = new PointCloud(new Float32Array(endPos), cols, { worldMm: 4.5, minPx: 7, maxPx: 14, lift: 2, style: 1 });
      ends.mesh.renderOrder = 4;
      sub.add(ends.mesh);
      sub.visible = false;
      this.group.add(sub);
      this.groups.push({ ruler: r, group: sub, ends, mats, labels });
    }
    this.group.visible = false;
  }

  /** 只顯示指定分區；region 為 null 時顯示全部。回傳實際可見的 ruler 數。 */
  setRegion(region: string | null): number {
    let shown = 0;
    for (const g of this.groups) {
      const vis = region === null || g.ruler.region === region;
      g.group.visible = vis;
      if (vis) shown++;
    }
    return shown;
  }

  setInk(c: string) {
    const col = new THREE.Color(c);
    for (const g of this.groups) {
      for (const m of g.mats) m.color.set(col);
      for (let i = 0; i < g.ends.count; i++) g.ends.setColor(i, col);
    }
  }
  setResolution(w: number, h: number, dpr: number) {
    for (const g of this.groups) for (const m of g.mats) { m.resolution.set(w, h); m.linewidth = 1.4 * dpr; }
  }
  setEndsView(camera: THREE.Camera, view: { w: number; h: number }) {
    for (const g of this.groups) g.ends.setView(camera, view);
  }

  /** 某條分寸目前是否可見（供 HTML 標籤跟隨顯示/隱藏）。 */
  isRulerVisible(id: string): boolean {
    const g = this.groups.find((x) => x.ruler.id === id);
    return !!g && g.group.visible;
  }
}
