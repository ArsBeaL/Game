// วัสดุการ์ตูน + เส้นหมึก: แสงแบ่งขั้นคมๆ และเส้นขอบหนาคงที่เป็นพิกเซล ไม่ว่ากล้องใกล้หรือไกล
import * as THREE from '../lib/three.module.min.js';

export const INK = 0x1d1430;
export const res = { value: new THREE.Vector2(800, 600) };
export const haze = { value: new THREE.Color(0xbfe6e2) };
export const hazeAt = { value: 17 }; // ระยะที่หมอกเริ่ม ขยับตามกล้อง
export const inkScale = { value: 1 };

const ramp = new THREE.DataTexture(new Uint8Array([105, 105, 190, 255]), 4, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

// หมอกบางๆ ตามระยะ ใช้กับของฉากหลังทุกชิ้น เพื่อให้ตัวละครเด่นออกมา
const hazeGLSL = 'float hz = clamp((vDepth - uHazeAt) / 42.0, 0.0, 0.8);';

export function toonMat(opt = {}) {
  const { flat = false, rim = 0, ...rest } = opt;
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...rest });
  m.userData.flash = { value: 0 };
  m.onBeforeCompile = s => {
    s.uniforms.uHaze = haze; s.uniforms.uHazeAt = hazeAt; s.uniforms.uFlash = m.userData.flash;
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vDepth;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvDepth = -mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vDepth; uniform vec3 uHaze; uniform float uFlash, uHazeAt;\nvoid main() {')
      .replace('#include <opaque_fragment>', `
        ${rim ? `float rimD = 1.0 - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0);
        outgoingLight += diffuseColor.rgb * step(0.62, rimD) * step(0.0, vNormal.y) * ${rim.toFixed(2)};` : ''}
        ${hazeGLSL}
        outgoingLight = mix(outgoingLight, uHaze, hz);
        outgoingLight = mix(outgoingLight, vec3(1.0), uFlash);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toon' + rim;
  return m;
}

const inkVS = `
attribute vec3 on;
uniform float uW, uHazeAt; uniform vec2 uRes; uniform float uInk; varying float vDepth;
void main() {
  vec3 q = position; vec3 n = on;
  #ifdef USE_INSTANCING
    q = (instanceMatrix * vec4(q, 1.0)).xyz; n = mat3(instanceMatrix) * n;
  #endif
  vec4 mv = modelViewMatrix * vec4(q, 1.0);
  vec4 p = projectionMatrix * mv;
  vDepth = -mv.z;
  vec2 d = (projectionMatrix * vec4(normalize(mat3(modelViewMatrix) * n), 0.0)).xy;
  d *= vec2(uRes.x / uRes.y, 1.0);
  d /= max(length(d), 1e-4);
  float px = uW * uInk * clamp((uHazeAt + 3.0) / vDepth, 0.42, 1.25);
  p.xy += d * px * 2.0 / uRes * p.w;
  p.z += 0.0006 * p.w;
  gl_Position = p;
}`;
const inkFS = `
varying float vDepth; uniform vec3 uHaze; uniform vec3 uC; uniform float uHazeAt;
void main() {
  ${hazeGLSL}
  gl_FragColor = vec4(mix(uC, uHaze, hz * 0.85), 1.0);
  #include <colorspace_fragment>
}`;
export function inkMat(w = 3, color = INK) {
  return new THREE.ShaderMaterial({ vertexShader: inkVS, fragmentShader: inkFS, side: THREE.BackSide,
    uniforms: { uW: { value: w }, uRes: res, uInk: inkScale, uHaze: haze, uHazeAt: hazeAt, uC: { value: new THREE.Color(color) } } });
}

// ---------- ต่อชิ้นส่วนเป็นก้อนเดียว: สีอยู่ที่จุด เส้นขอบใช้นอร์มัลเฉลี่ยเพื่อไม่ให้มุมแตก ----------
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
export class Kit {
  constructor() { this.parts = []; }
  add(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scl = 1, noInk = false) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const s = Array.isArray(scl) ? scl : [scl, scl, scl];
    M.compose(new THREE.Vector3(...pos), Q.setFromEuler(E.set(...rot)), new THREE.Vector3(...s));
    g.applyMatrix4(M);
    if (s[0] * s[1] * s[2] < 0) flip(g);
    this.parts.push({ g, c: new THREE.Color(color), noInk });
    return this;
  }
  box(w, h, d, c, p, r, noInk) { return this.add(new THREE.BoxGeometry(w, h, d), c, p, r, 1, noInk); }
  ball(r, c, p, s = 1, rot, noInk) { return this.add(new THREE.SphereGeometry(r, r > 0.25 ? 20 : 12, r > 0.25 ? 14 : 8), c, p, rot, s, noInk); }
  cyl(a, b, h, c, p, r, seg = 12, noInk) { return this.add(new THREE.CylinderGeometry(a, b, h, seg), c, p, r, 1, noInk); }
  cone(r, h, c, p, rot, seg = 10) { return this.add(new THREE.ConeGeometry(r, h, seg), c, p, rot); }
  torus(R, r, arc, c, p, rot, s = 1, noInk) { return this.add(new THREE.TorusGeometry(R, r, 7, 20, arc), c, p, rot, s, noInk); }
  tube(pts, r, c, r2 = r, p, rot, seg = 14) {
    const curve = new THREE.CatmullRomCurve3(pts.map(v => new THREE.Vector3(...v)));
    const g = new THREE.TubeGeometry(curve, seg, 1, 8), pos = g.attributes.position, nor = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) { // เรียวปลาย
      const t = Math.floor(i / 9) / seg, k = (r + (r2 - r) * t) - 1;
      pos.setXYZ(i, pos.getX(i) + nor.getX(i) * k, pos.getY(i) + nor.getY(i) * k, pos.getZ(i) + nor.getZ(i) * k);
    }
    this.add(g, c, p, rot);
    this.ball(r2 * 0.98, c, rotated(pts[pts.length - 1], p, rot), 1, undefined);
    return this;
  }
  build() {
    let n = 0; for (const p of this.parts) n += p.g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), on = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let o = 0;
    for (const { g, c, noInk } of this.parts) {
      const P = g.attributes.position.array, N = g.attributes.normal.array, k = P.length / 3, acc = new Map();
      const key = i => `${Math.round(P[i * 3] * 500)},${Math.round(P[i * 3 + 1] * 500)},${Math.round(P[i * 3 + 2] * 500)}`;
      const seen = new Set();
      for (let i = 0; i < k; i++) {
        const id = key(i), nk = id + '|' + N[i * 3].toFixed(1) + N[i * 3 + 1].toFixed(1) + N[i * 3 + 2].toFixed(1);
        if (seen.has(nk)) continue; seen.add(nk);
        const a = acc.get(id) || [0, 0, 0]; a[0] += N[i * 3]; a[1] += N[i * 3 + 1]; a[2] += N[i * 3 + 2]; acc.set(id, a);
      }
      pos.set(P, o * 3); nor.set(N, o * 3);
      for (let i = 0; i < k; i++) {
        const a = acc.get(key(i)), l = Math.hypot(...a) || 1;
        on.set(noInk ? [0, 0, 0] : [a[0] / l, a[1] / l, a[2] / l], (o + i) * 3);
        col.set([c.r, c.g, c.b], (o + i) * 3);
      }
      o += k;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('on', new THREE.BufferAttribute(on, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeBoundingSphere();
    return g;
  }
  // คืนกลุ่ม: ตัวเนื้อ + เปลือกหมึก
  mesh(mat, ink, shadow = true) {
    const g = this.build(), m = new THREE.Mesh(g, mat);
    m.castShadow = shadow; m.receiveShadow = true;
    if (ink) { const k = new THREE.Mesh(g, ink); k.name = 'ink'; m.add(k); }
    return m;
  }
}
function rotated(v, p = [0, 0, 0], r = [0, 0, 0]) {
  const a = new THREE.Vector3(...v).applyEuler(new THREE.Euler(...r)); return [a.x + p[0], a.y + p[1], a.z + p[2]];
}
function flip(g) {
  for (const n of ['position', 'normal', 'uv']) {
    const a = g.attributes[n]; if (!a) continue; const s = a.itemSize, r = a.array;
    for (let i = 0; i < a.count; i += 3) for (let k = 0; k < s; k++) { const t = r[(i + 1) * s + k]; r[(i + 1) * s + k] = r[(i + 2) * s + k]; r[(i + 2) * s + k] = t; }
  }
}
export const shared = { toon: toonMat(), ink: inkMat(2.6), inkBg: inkMat(2.0), inkThin: inkMat(1.8), basic: new THREE.MeshBasicMaterial({ vertexColors: true }) };
export { THREE };
