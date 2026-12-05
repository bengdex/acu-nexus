// 人工標註點的 3D 圖層：與 361 穴點雲分開，實心彩色圓盤＋細深色描邊。
// 已歸門派的穴改畫成環形（中心留空），形制上與未歸派的實心圓盤區分，不必靠記顏色。
// 每幀僅更新投影換算；標記尺寸以世界 10 mm 為基準並夾在像素範圍內，縮放時保持可讀。

import * as THREE from 'three';

const CAP = 800;

const VERT = /* glsl */ `
attribute vec3 iPos;
attribute vec3 iColor;
attribute vec3 iColor2;
attribute vec3 iColor3;
attribute float iSeg;
attribute float iSize;
attribute float iRing;
uniform float uWorld;
uniform float uMinPx;
uniform float uMaxPx;
uniform float uProjScale;
uniform vec2 uPxToNdc;
uniform float uLift;
varying vec2 vUv;
varying vec3 vColor;
varying vec3 vColor2;
varying vec3 vColor3;
varying float vSeg;
varying float vPx;
varying float vRing;
void main() {
  vRing = iRing;
  vSeg = iSeg;
  vColor2 = iColor2;
  vColor3 = iColor3;
  vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
  bool ortho = projectionMatrix[2][3] == 0.0;
  vec3 toCam = ortho ? vec3(0.0, 0.0, 1.0) : normalize(-mv.xyz);
  mv.xyz += toCam * uLift;
  vec4 clip = projectionMatrix * mv;
  float w = ortho ? 1.0 : -mv.z;
  float px = clamp(uWorld * uProjScale / w, uMinPx, uMaxPx) * iSize;
  vPx = px;
  vUv = position.xy * 2.0;
  vColor = iColor;
  clip.xy += position.xy * px * uPxToNdc * clip.w;
  gl_Position = clip;
}`;

const FRAG = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uPaper;
varying vec2 vUv;
varying vec3 vColor;
varying vec3 vColor2;
varying vec3 vColor3;
varying float vSeg;
varying float vPx;
varying float vRing;
void main() {
  float d = length(vUv);
  float aa = 2.0 / max(vPx, 1.0);
  // 實心圓盤；iRing=1 時挖掉中心，成為等寬圓環
  float disc = 1.0 - smoothstep(0.80 - aa, 0.80 + aa, d);
  float hole = 1.0 - smoothstep(0.42 - aa, 0.42 + aa, d);
  float body = mix(disc, max(disc - hole, 0.0), vRing);
  float outline = smoothstep(0.80 - aa, 0.80, d) * (1.0 - smoothstep(0.95 - aa, 0.95, d));
  // 一穴多派時把圓盤／圓環按角度切成等份，各段用該門派色（上緣起順時針）
  vec3 pick = vColor;
  if (vSeg > 1.5) {
    float a = atan(vUv.x, -vUv.y);            // 0 = 上緣，順時針為正
    float t = fract((a / 6.2831853) + 1.0);   // 0..1
    float k = floor(t * vSeg);
    pick = k < 0.5 ? vColor : (k < 1.5 ? vColor2 : vColor3);
  }
  vec3 col = mix(pick, uInk, outline);
  float alpha = max(body, outline);
  if (alpha < 0.02) discard;
  gl_FragColor = vec4(mix(uPaper, col, alpha), alpha);
  #include <colorspace_fragment>
}`;

export interface MarkerItem {
  pos: [number, number, number];
  color: THREE.Color;
  /** 多門派時的第 2／3 段顏色（順時針接續），最多三段。 */
  more?: THREE.Color[];
  size?: number;
  ring?: boolean;
}

export class AnnoMarkers {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;
  private geo: THREE.InstancedBufferGeometry;
  private pos: THREE.InstancedBufferAttribute;
  private col: THREE.InstancedBufferAttribute;
  private col2: THREE.InstancedBufferAttribute;
  private col3: THREE.InstancedBufferAttribute;
  private seg: THREE.InstancedBufferAttribute;
  private size: THREE.InstancedBufferAttribute;
  private ring: THREE.InstancedBufferAttribute;
  private shown = true;

  constructor() {
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
    this.col2 = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
    this.col3 = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
    this.seg = new THREE.InstancedBufferAttribute(new Float32Array(CAP).fill(1), 1);
    this.size = new THREE.InstancedBufferAttribute(new Float32Array(CAP).fill(1), 1);
    this.ring = new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1);
    geo.setAttribute('iPos', this.pos);
    geo.setAttribute('iColor', this.col);
    geo.setAttribute('iColor2', this.col2);
    geo.setAttribute('iColor3', this.col3);
    geo.setAttribute('iSeg', this.seg);
    geo.setAttribute('iSize', this.size);
    geo.setAttribute('iRing', this.ring);
    geo.instanceCount = 0;
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 860, 0), 1400);
    this.geo = geo;
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, alphaToCoverage: true,
      uniforms: {
        uWorld: { value: 10 }, uMinPx: { value: 17 }, uMaxPx: { value: 40 },
        uProjScale: { value: 1 }, uPxToNdc: { value: new THREE.Vector2(0.001, 0.001) }, uLift: { value: 2.5 },
        uInk: { value: new THREE.Color('#241f1b') },
        uPaper: { value: new THREE.Color('#fbf8f2') },
      },
    });
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }

  /** 整批替換標記；超過容量者截斷。 */
  set(items: MarkerItem[]) {
    const n = Math.min(items.length, CAP);
    for (let i = 0; i < n; i++) {
      const it = items[i];
      this.pos.setXYZ(i, it.pos[0], it.pos[1], it.pos[2]);
      this.col.setXYZ(i, it.color.r, it.color.g, it.color.b);
      this.size.setX(i, it.size ?? 1);
      this.ring.setX(i, it.ring ? 1 : 0);
      const more = it.more ?? [];
      this.seg.setX(i, Math.min(3, 1 + more.length));
      this.col2.setXYZ(i, ...(more[0] ? [more[0].r, more[0].g, more[0].b] as [number, number, number] : [it.color.r, it.color.g, it.color.b] as [number, number, number]));
      this.col3.setXYZ(i, ...(more[1] ? [more[1].r, more[1].g, more[1].b] as [number, number, number] : [it.color.r, it.color.g, it.color.b] as [number, number, number]));
    }
    this.pos.needsUpdate = true; this.col.needsUpdate = true; this.col2.needsUpdate = true; this.col3.needsUpdate = true;
    this.seg.needsUpdate = true; this.size.needsUpdate = true; this.ring.needsUpdate = true;
    this.geo.instanceCount = n;
  }

  get count() { return this.geo.instanceCount; }

  setVisible(v: boolean) { this.shown = v; this.mesh.visible = v; }
  get visible() { return this.shown; }

  update(camera: THREE.Camera, viewportPx: { w: number; h: number }) {
    const P = (camera as THREE.PerspectiveCamera).projectionMatrix.elements;
    let p11 = P[5];
    const cam = camera as THREE.PerspectiveCamera | THREE.OrthographicCamera;
    if (cam.view?.enabled) p11 = p11 * cam.view.height / cam.view.fullHeight;
    const u = this.material.uniforms;
    u.uProjScale.value = p11 * viewportPx.h * 0.5;
    u.uPxToNdc.value.set(2 / viewportPx.w, 2 / viewportPx.h);
  }
}
