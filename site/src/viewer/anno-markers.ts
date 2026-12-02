// 人工標註點的 3D 圖層：與 361 穴點雲分開，畫成空心環＋中心點（帶深色描邊），避免與既有穴位實心圓混淆。
// 每幀僅更新投影換算；標記尺寸以世界 7 mm 為基準並夾在像素範圍內，縮放時保持可讀。

import * as THREE from 'three';

const CAP = 800;

const VERT = /* glsl */ `
attribute vec3 iPos;
attribute vec3 iColor;
attribute float iSize;
uniform float uWorld;
uniform float uMinPx;
uniform float uMaxPx;
uniform float uProjScale;
uniform vec2 uPxToNdc;
uniform float uLift;
varying vec2 vUv;
varying vec3 vColor;
varying float vPx;
void main() {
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
varying float vPx;
void main() {
  float d = length(vUv);
  float aa = 2.0 / max(vPx, 1.0);
  // 三層：外白環（對比用）、深色主環、中心點
  float rim = smoothstep(0.84, 0.84 + aa, d) * (1.0 - smoothstep(1.0 - aa, 1.0, d));
  float ring = smoothstep(0.56, 0.56 + aa, d) * (1.0 - smoothstep(0.86 - aa, 0.86, d));
  float core = 1.0 - smoothstep(0.22 - aa, 0.22 + aa, d);
  vec3 col = mix(vColor, uInk, ring * 0.6 + core * 0.75);
  float alpha = max(rim, max(ring, core));
  if (alpha < 0.02) discard;
  gl_FragColor = vec4(mix(uPaper, col, max(ring, core)), alpha);
  #include <colorspace_fragment>
}`;

export interface MarkerItem { pos: [number, number, number]; color: THREE.Color; size?: number }

export class AnnoMarkers {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;
  private geo: THREE.InstancedBufferGeometry;
  private pos: THREE.InstancedBufferAttribute;
  private col: THREE.InstancedBufferAttribute;
  private size: THREE.InstancedBufferAttribute;
  private shown = true;

  constructor() {
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
    this.size = new THREE.InstancedBufferAttribute(new Float32Array(CAP).fill(1), 1);
    geo.setAttribute('iPos', this.pos);
    geo.setAttribute('iColor', this.col);
    geo.setAttribute('iSize', this.size);
    geo.instanceCount = 0;
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 860, 0), 1400);
    this.geo = geo;
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, alphaToCoverage: true,
      uniforms: {
        uWorld: { value: 8 }, uMinPx: { value: 15 }, uMaxPx: { value: 34 },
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
    }
    this.pos.needsUpdate = true; this.col.needsUpdate = true; this.size.needsUpdate = true;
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
