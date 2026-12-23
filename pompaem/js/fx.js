// เอฟเฟกต์: ควัน น้ำกระเซ็น ประกายกระแทก เสียงเป็นตัวหนังสือแบบหนังสือการ์ตูน
import { THREE, Kit, shared, toonMat, inkMat, INK } from './toon.js';
import { ripple } from './stage.js';

const R = (a, b) => a + Math.random() * (b - a);
const MAX = 220;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S3 = new THREE.Vector3(), C = new THREE.Color(), E = new THREE.Euler();

function starShape(n, r1, r2) { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.2832, r = i % 2 ? r2 : r1 * (0.8 + 0.3 * ((i * 7) % 5) / 5); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; }

export class FX {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.shake = 0; this.words = []; this.temps = [];
    const g = new Kit().ball(1, 0xffffff, [0, 0, 0]).build();
    this.mat = toonMat({ vertexColors: false }); this.mat.customProgramCacheKey = () => 'toonfx';
    this.im = new THREE.InstancedMesh(g, this.mat, MAX); this.ink = new THREE.InstancedMesh(g, shared.ink, MAX);
    this.ink.instanceMatrix = this.im.instanceMatrix;
    this.im.setColorAt(0, C.set(0xffffff));
    for (const m of [this.im, this.ink]) { m.frustumCulled = false; m.count = 0; scene.add(m); }
    this.p = [];
    this.burstG = [[9, 1, 0.45], [7, 1, 0.38]].map(a => new THREE.ShapeGeometry(starShape(...a)));
    this.crownG = new THREE.LatheGeometry([[0.42, 0], [0.5, 0.5], [0.72, 0.95], [1.05, 1.2], [0.98, 1.22], [0.62, 0.95], [0.38, 0.5], [0.3, 0]].map(v => new THREE.Vector2(...v)), 18);
    const pa = this.crownG.attributes.position; for (let i = 0; i < pa.count; i++) if (pa.getY(i) > 0.9) pa.setY(i, pa.getY(i) + (Math.floor(i / 8) % 2 ? 0.4 : -0.1));
    this.crownG.computeVertexNormals(); this.crownG.setAttribute('on', this.crownG.attributes.normal);
    this.lineG = new THREE.PlaneGeometry(1, 1); this.lineG.translate(0.5, 0, 0);
    this.cache = {};
  }
  add(x, y, z, vx, vy, vz, r, life, col, o = {}) { if (this.p.length >= MAX) this.p.shift(); this.p.push({ x, y, z, vx, vy, vz, r, life, t: 0, col, g: o.g ?? 0, grow: o.grow ?? 0, drag: o.drag ?? 0, st: o.st ?? 0 }); }
  puff(x, y, n = 5, col = 0xfff6e4, s = 1) { for (let i = 0; i < n; i++) { const a = R(0, 6.28); this.add(x + Math.cos(a) * 0.2, y + 0.12, R(-0.3, 0.6), Math.cos(a) * R(1.4, 3.4) * s, R(0.4, 1.8) * s, R(-0.4, 0.8), R(0.1, 0.2) * s, R(0.3, 0.5), col, { drag: 4, grow: 0.25 }); } }
  drops(x, n, v, col = 0xe8fff8, z = 0) { for (let i = 0; i < n; i++) { const a = R(-1, 1); this.add(x + a * 0.4, 0.1, z + R(-0.4, 0.5), a * v * 0.5, R(0.45, 1) * v, R(-1.5, 2.5), R(0.05, 0.16), R(0.6, 1.1), col, { g: 24, st: 1 }); } }
  temp(mesh, life, f) { this.scene.add(mesh); this.temps.push({ mesh, life, t: 0, f }); }
  burst(x, y, s, col = 0xffd447) {
    const g = new THREE.Group(), rot = R(0, 6), geo = this.burstG[Math.random() * 2 | 0];
    [[INK, 1.14, 0], [col, 1, 0.01], [0xffffff, 0.58, 0.02]].forEach(([c, k, z]) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true })); m.scale.setScalar(k); m.position.z = z; m.renderOrder = 20 + z * 100; g.add(m); });
    g.position.set(x, y, 1.2); g.rotation.z = rot;
    this.temp(g, 0.2, (m, u) => { m.scale.setScalar(s * (u < 0.25 ? 0.5 + u * 2.4 : 1.1 - (u - 0.25) * 1.1)); });
    const n = 6 + s * 4 | 0; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rot, m = new THREE.Mesh(this.lineG, new THREE.MeshBasicMaterial({ color: i % 2 ? INK : 0xffffff, depthTest: false, transparent: true })); m.position.set(x, y, 1.15); m.rotation.z = a; m.renderOrder = 19; const L = R(0.7, 1.4) * s; this.temp(m, 0.24, (q, u) => { q.scale.set(L * (1 - u), 0.07 * s * (1 - u), 1); q.position.set(x + Math.cos(a) * (0.5 + u * 1.6) * s, y + Math.sin(a) * (0.5 + u * 1.6) * s, 1.15); }); }
  }
  splash(x, s = 1, z = 0.9) {
    this.drops(x, 22 * s | 0, 11 * Math.sqrt(s), 0xeafff8, z); ripple(x, z, this.t, 1); setTimeout(() => ripple(x, z, this.t, 0.7), 170);
    this.crownMat ||= toonMat({ vertexColors: false, color: 0xeafff8, emissive: 0x7fcfc0, emissiveIntensity: 0.45, side: THREE.DoubleSide });
    const m = new THREE.Mesh(this.crownG, this.crownMat); m.add(new THREE.Mesh(this.crownG, shared.ink)); m.position.set(x, -0.15, z);
    this.temp(m, 0.55, (q, u) => { const h = Math.sin(Math.min(1, u * 1.1) * Math.PI); q.scale.set((0.6 + u * 0.9) * s, Math.max(0.01, h * 1.9 * s), (0.6 + u * 0.9) * s); });
    this.shake = Math.max(this.shake, 0.35 * s);
  }
  word(txt, x, y, o = {}) {
    const key = txt + (o.col || ''); let c = this.cache[key];
    if (!c) {
      const cv = document.createElement('canvas'), g = cv.getContext('2d'); g.font = '110px Pattaya'; const w = Math.ceil(g.measureText(txt).width) + 60; cv.width = w; cv.height = 190;
      g.font = '110px Pattaya'; g.lineJoin = 'round'; g.textBaseline = 'middle';
      g.strokeStyle = '#1d1430'; g.lineWidth = 26; g.strokeText(txt, 30, 104); g.fillStyle = '#1d1430'; g.fillText(txt, 36, 111); g.strokeStyle = '#fffdf4'; g.lineWidth = 9; g.strokeText(txt, 30, 100); g.fillStyle = o.col || '#ffd447'; g.fillText(txt, 30, 100);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; c = this.cache[key] = { t, w: w / 190 };
    }
    const m = new THREE.Mesh(this.quad ||= new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: c.t, transparent: true, depthTest: false })); m.renderOrder = 30;
    const s = o.s || 1, r = R(-0.22, 0.22); m.position.set(x, y, 1.4); m.rotation.z = r;
    this.temp(m, o.life || 0.6, (q, u) => { const k = u < 0.14 ? u / 0.14 * 1.25 : u < 0.24 ? 1.25 - (u - 0.14) * 2.5 : 1; q.scale.set(c.w * s * k, s * k, 1); q.position.y = y + u * 0.5; q.material.opacity = u > 0.8 ? (1 - u) * 5 : 1; });
  }
  update(dt) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt * 2.4);
    let n = 0;
    for (let i = this.p.length - 1; i >= 0; i--) {
      const p = this.p[i]; p.t += dt; const u = p.t / p.life;
      if (u >= 1 || p.y < -0.3) { if (p.y < -0.3 && p.st && Math.random() < 0.12) ripple(p.x, p.z, this.t, 0.25); this.p.splice(i, 1); continue; }
      p.vy -= p.g * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    for (const p of this.p) {
      const u = p.t / p.life, r = (p.r + p.grow * u) * (u > 0.45 ? (1 - u) / 0.55 : Math.min(1, u * 9 + 0.35));
      if (p.st) { const v = Math.hypot(p.vx, p.vy); Q.setFromEuler(E.set(0, 0, Math.atan2(p.vy, p.vx))); S3.set(r * (1 + v * 0.07), r, r); } else { Q.identity(); S3.setScalar(r); }
      M.compose(P.set(p.x, p.y, p.z), Q, S3); this.im.setMatrixAt(n, M); this.im.setColorAt(n, C.set(p.col)); n++;
    }
    this.im.count = this.ink.count = n; this.im.instanceMatrix.needsUpdate = true; if (this.im.instanceColor) this.im.instanceColor.needsUpdate = true;
    for (let i = this.temps.length - 1; i >= 0; i--) { const q = this.temps[i]; q.t += dt; const u = q.t / q.life; if (u >= 1) { this.scene.remove(q.mesh); q.mesh.traverse(o => { if (o.material && !Object.values(shared).includes(o.material) && o.material !== this.crownMat) o.material.dispose(); }); this.temps.splice(i, 1); } else q.f(q.mesh, u); }
  }
}
