// ตัวละครหกตัว ปั้นด้วยโค้ด แขนขาเป็นเส้นก๋วยเตี๋ยวที่คำนวณโค้งใหม่ทุกเฟรม
import { THREE, Kit, toonMat, shared, INK } from './toon.js';

const W = 0xfffdf4, K = 0x241a36;
// skin, อุ้งมือ, เสื้อ/ผ้า, ลาย
export const LOOK = {
  cat:      { skin: 0xf58b2b, hand: 0xfff0d6, cloth: 0xe2304a, trim: 0xfff0d6, tag: '#ff9a2e' },
  buffalo:  { skin: 0x5b6684, hand: 0x3b4260, cloth: 0x2f7fd6, trim: 0xffd447, tag: '#5c9bf2' },
  rooster:  { skin: 0xfff4dc, hand: 0xffb01f, cloth: 0x1f9d63, trim: 0xffd447, tag: '#ff4d5e' },
  dog:      { skin: 0xc98d55, hand: 0xfff0d6, cloth: 0xf2b31b, trim: 0x8a3fb0, tag: '#ffd23e' },
  frog:     { skin: 0x5fbf3c, hand: 0xc9ec7a, cloth: 0xf06aa8, trim: 0xffffff, tag: '#7ddc4e' },
  elephant: { skin: 0xb59ad6, hand: 0xe3d2f5, cloth: 0xff7a2f, trim: 0x21485e, tag: '#c9a6ff' },
};

const eyes = (k, y, z, r = 0.155, gap = 0.17) => { for (const s of [-1, 1]) k.ball(r * 1.16, K, [s * gap, y, z - 0.035], [1, 1.16, 0.62], undefined, true); k.ball(r, W, [-gap, y, z], [1, 1.18, 0.7]); k.ball(r, W, [gap, y, z], [1, 1.18, 0.7]); return { y, z: z + r * 0.62, r, gap }; };

const HEAD = {
  cat(k, c) {
    k.ball(0.5, c.skin, [0, 0, 0], [1.12, 0.95, 0.98]);
    for (const s of [-1, 1]) {
      k.cone(0.2, 0.36, c.skin, [s * 0.34, 0.45, 0], [0, 0, -s * 0.3], 4);
      k.cone(0.11, 0.22, 0xffb3b0, [s * 0.335, 0.44, 0.09], [0, 0, -s * 0.3], 4);
      k.ball(0.17, W, [s * 0.13, -0.17, 0.41], [1.1, 0.85, 0.8]);
      for (const a of [-0.12, 0.12]) k.cyl(0.011, 0.011, 0.42, K, [s * 0.5, -0.14 + a * 0.5, 0.42], [0, -s * 0.35, Math.PI / 2 + s * a], 5, true);
      k.box(0.2, 0.05, 0.05, 0xb84a12, [s * 0.53, 0.06, 0.1], [0, 0, s * 0.15], true);
      k.box(0.2, 0.05, 0.05, 0xb84a12, [s * 0.52, -0.06, 0.08], [0, 0, -s * 0.05], true);
    }
    for (const x of [-0.12, 0, 0.12]) k.box(0.055, 0.2, 0.07, 0xb84a12, [x, 0.4, 0.27], [-0.75, 0, 0], true);
    k.ball(0.06, 0xf0607a, [0, -0.08, 0.55], [1.3, 0.8, 0.8]);
    return { eye: eyes(k, 0.1, 0.4), mouth: [0, -0.27, 0.5] };
  },
  buffalo(k, c) {
    k.ball(0.47, c.skin, [0, 0.03, 0], [1, 1, 0.95]);
    k.ball(0.36, 0x8f98b3, [0, -0.2, 0.3], [1.15, 0.78, 0.9]);
    for (const s of [-1, 1]) {
      k.tube([[s * 0.32, 0.3, 0], [s * 0.72, 0.38, -0.02], [s * 0.98, 0.62, 0.02], [s * 0.93, 0.92, 0.08]], 0.125, 0xf3e3b8, 0.035);
      k.ball(0.05, K, [s * 0.14, -0.14, 0.62], [1, 1.2, 0.5], undefined, true);
      k.ball(0.17, c.skin, [s * 0.52, 0.1, -0.02], [1.2, 0.55, 0.5], [0, 0, -s * 0.35]);
    }
    k.torus(0.09, 0.025, Math.PI * 2, 0xffc72e, [0, -0.26, 0.64], [0.2, 0, 0]);
    k.ball(0.17, K, [0, 0.45, 0.12], [1.2, 0.75, 1]); k.ball(0.11, K, [0.08, 0.43, 0.27], 1);
    return { eye: eyes(k, 0.16, 0.36, 0.14, 0.17), mouth: [0, -0.38, 0.55] };
  },
  rooster(k, c) {
    k.ball(0.43, c.skin, [0, 0, 0], [1, 1.12, 0.98]);
    [[0, 0.52, 0.2, 0.13], [0, 0.6, 0.02, 0.16], [0, 0.52, -0.18, 0.14]].forEach(([x, y, z, r]) => k.ball(r, 0xe8263c, [x, y, z], [0.55, 1.15, 1]));
    k.cone(0.15, 0.4, 0xffb01f, [0, -0.06, 0.55], [Math.PI / 2, 0, 0], 8);
    for (const s of [-1, 1]) { k.ball(0.09, 0xe8263c, [s * 0.075, -0.32, 0.43], [0.8, 1.5, 0.7]); k.ball(0.09, 0xff8a94, [s * 0.32, -0.08, 0.29], [1, 0.8, 0.5], undefined, true); }
    return { eye: eyes(k, 0.15, 0.32, 0.15, 0.165), mouth: [0, -0.2, 0.46] };
  },
  dog(k, c) {
    k.ball(0.47, c.skin, [0, 0.02, 0], [1.02, 1, 0.98]);
    k.ball(0.2, 0x7a4a2a, [0.2, 0.13, 0.3], [1.1, 1.25, 0.7], undefined, true);
    k.ball(0.25, 0xfff0d6, [0, -0.16, 0.4], [1.05, 0.8, 1.15]);
    k.ball(0.09, K, [0, -0.06, 0.68], [1.3, 0.9, 0.8]);
    for (const s of [-1, 1]) k.ball(0.23, 0x7a4a2a, [s * 0.47, 0.05, -0.02], [0.45, 1.5, 0.85], [0, 0, s * 0.35]);
    k.ball(0.075, 0xff6f86, [0.09, -0.36, 0.56], [1, 1.7, 0.45], [0.2, 0, 0.12]);
    return { eye: eyes(k, 0.16, 0.37, 0.145, 0.17), mouth: [0, -0.3, 0.6] };
  },
  frog(k, c) {
    k.ball(0.52, c.skin, [0, -0.04, 0], [1.2, 0.78, 0.95]);
    k.ball(0.47, 0xe4f4a6, [0, -0.17, 0.06], [1.15, 0.62, 0.95]);
    for (const s of [-1, 1]) {
      k.ball(0.22, c.skin, [s * 0.27, 0.34, 0.12]);
      k.ball(0.1, 0xff9db5, [s * 0.44, -0.1, 0.32], [1, 0.7, 0.5], undefined, true);
      k.ball(0.022, K, [s * 0.05, 0.1, 0.475], 1, undefined, true);
    }
    return { eye: eyes(k, 0.37, 0.235, 0.16, 0.27), mouth: [0, -0.13, 0.5], wide: 1.8 };
  },
  elephant(k, c) {
    k.ball(0.48, c.skin, [0, 0.03, 0], [1, 1.02, 0.96]);
    for (const s of [-1, 1]) {
      k.ball(0.42, c.skin, [s * 0.63, 0.06, -0.1], [0.95, 1.1, 0.22], [0, -s * 0.35, 0]);
      k.ball(0.3, 0xf3b6cf, [s * 0.65, 0.05, -0.02], [0.92, 1.1, 0.2], [0, -s * 0.35, 0], true);
      k.cone(0.06, 0.24, 0xfff8e4, [s * 0.2, -0.3, 0.44], [2.5, 0, s * 0.15], 8);
    }
    k.tube([[0, -0.05, 0.36], [0, -0.16, 0.66], [0.03, -0.42, 0.78], [0.06, -0.55, 0.98], [0.06, -0.42, 1.12]], 0.17, c.skin, 0.085);
    k.ball(0.09, K, [0, 0.5, 0.05], [1.2, 0.8, 1]); k.cone(0.05, 0.25, K, [0.03, 0.62, 0.02], [0, 0, -0.35], 6);
    return { eye: eyes(k, 0.15, 0.38, 0.135, 0.185), mouth: [0, -0.32, 0.42] };
  },
};

function bodyKit(id, c) {
  const k = new Kit();
  k.ball(0.36, id === 'rooster' ? 0xc8492e : c.skin, [0, 0.03, 0], [1, 1.12, 0.9]);
  if (id !== 'rooster') k.ball(0.27, c.hand, [0, 0.07, 0.13], [1, 1.1, 0.85], undefined, true);
  // ผ้าขาวม้าคาดเอว
  k.cyl(0.345, 0.375, 0.24, c.cloth, [0, -0.17, 0], undefined, 18);
  for (const y of [-0.11, -0.22]) k.cyl(0.362, 0.367, 0.035, c.trim, [0, y, 0], undefined, 18, true);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; k.box(0.045, 0.235, 0.02, c.trim, [Math.sin(a) * 0.364, -0.17, Math.cos(a) * 0.364], [0, a, 0], true); }
  k.ball(0.1, c.cloth, [0.2, -0.13, 0.32], [1.1, 0.9, 0.8]);
  k.box(0.1, 0.24, 0.04, c.cloth, [0.22, -0.28, 0.36], [-0.2, 0, 0.2]);
  if (id === 'rooster') {
    k.ball(0.28, c.skin, [0, 0.2, 0.05], [1.05, 0.9, 1]);
    [[-0.5, 0x155e63], [-0.15, 0x1f9d63], [0.2, 0x7a2f8f], [0.5, 0x155e63]].forEach(([a, col], i) => k.tube([[0, -0.1, -0.25], [a * 0.35, 0.28 + i % 2 * 0.1, -0.6], [a * 0.8, 0.45 + i % 2 * 0.15, -0.82], [a, 0.15, -1.02]], 0.1, col, 0.04, undefined, undefined, 10));
  } else if (id === 'cat') k.tube([[0, -0.2, -0.28], [0.1, -0.2, -0.6], [0.2, 0.1, -0.78], [0.12, 0.42, -0.72], [0.22, 0.6, -0.85]], 0.085, c.skin, 0.07);
  else if (id === 'dog') k.tube([[0, -0.15, -0.28], [0.05, 0.05, -0.5], [0.08, 0.3, -0.46], [0.1, 0.36, -0.3]], 0.09, c.skin, 0.06);
  else if (id === 'buffalo' || id === 'elephant') { k.tube([[0, -0.15, -0.3], [0.05, -0.2, -0.5], [0.12, -0.4, -0.58]], 0.04, c.skin, 0.03); k.ball(0.075, K, [0.13, -0.45, -0.59], [1, 1.4, 1]); }
  return k;
}

const SEG = 9, RAD = 8;
// เส้นก๋วยเตี๋ยวสี่เส้นในเมชเดียว
class Noodles {
  constructor(color, mat, ink) {
    const n = 4 * (SEG + 1) * RAD, idx = [];
    this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3);
    const col = new Float32Array(n * 3), c = new THREE.Color(color);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    for (let l = 0; l < 4; l++) for (let s = 0; s < SEG; s++) for (let r = 0; r < RAD; r++) {
      const b = l * (SEG + 1) * RAD, a = b + s * RAD + r, d = b + s * RAD + (r + 1) % RAD;
      idx.push(a, d, a + RAD, d, d + RAD, a + RAD);
    }
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    const na = new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('normal', na); g.setAttribute('on', na);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = true; this.mesh.frustumCulled = false;
    const k = new THREE.Mesh(g, ink); k.frustumCulled = false; this.mesh.add(k);
  }
  // เส้นโค้งเบซิเยร์จาก a ผ่านศอก m ไป b
  set(l, a, m, b, r) {
    let o = l * (SEG + 1) * RAD * 3;
    for (let s = 0; s <= SEG; s++) {
      const t = s / SEG, u = 1 - t;
      const x = u * u * a.x + 2 * u * t * m.x + t * t * b.x, y = u * u * a.y + 2 * u * t * m.y + t * t * b.y, z = u * u * a.z + 2 * u * t * m.z + t * t * b.z;
      let dx = u * (m.x - a.x) + t * (b.x - m.x), dy = u * (m.y - a.y) + t * (b.y - m.y), dz = u * (m.z - a.z) + t * (b.z - m.z);
      const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
      // ฐานตั้งฉาก
      const [rx, ry, rz] = Math.abs(dz) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      let ux = dy * rz - dz * ry, uy = dz * rx - dx * rz, uz = dx * ry - dy * rx; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
      for (let k = 0; k < RAD; k++, o += 3) {
        const c = Math.cos(k / RAD * 6.2832), q = Math.sin(k / RAD * 6.2832), nx = ux * c + vx * q, ny = uy * c + vy * q, nz = uz * c + vz * q;
        this.nor[o] = nx; this.nor[o + 1] = ny; this.nor[o + 2] = nz;
        this.pos[o] = x + nx * r; this.pos[o + 1] = y + ny * r; this.pos[o + 2] = z + nz * r;
      }
    }
  }
  done() { this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true; }
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// ---------- อาวุธ (จับที่ 0,0,0 ปลายชี้ +y) ----------
export function itemMesh(kind, mat = shared.toon) {
  const k = new Kit();
  if (kind === 0) { k.cyl(0.05, 0.06, 0.55, 0x6b3a22, [0, 0.2, 0]); k.cyl(0.42, 0.34, 0.13, 0x3e4358, [0, 0.82, 0], [Math.PI / 2, 0, 0], 20); k.cyl(0.35, 0.35, 0.02, 0x6d748f, [0, 0.82, 0.07], [Math.PI / 2, 0, 0], 20, true); }
  if (kind === 1) {
    k.ball(0.27, 0x5d7f86, [0, 0.72, 0], [0.8, 2.2, 0.55]); k.ball(0.23, 0xe6ead0, [0.07, 0.72, 0], [0.7, 2.1, 0.5], undefined, true);
    k.cone(0.24, 0.32, 0x3e5a66, [0, 0.05, 0], [0, 0, 0], 4); k.ball(0.075, W, [-0.06, 1.12, 0.12]); k.ball(0.035, K, [-0.06, 1.13, 0.185], 1, undefined, true);
    k.cone(0.13, 0.4, 0x3e5a66, [-0.23, 0.7, 0], [0, 0, 0.7], 4); k.torus(0.06, 0.02, 3.1, K, [0.03, 1.27, 0.07], [0, 0, 0], 1, true);
  }
  if (kind === 2) { k.cyl(0.13, 0.085, 0.85, 0xa9693a, [0, 0.42, 0]); k.ball(0.21, 0x8a4f28, [0, 0.95, 0], [1, 1.35, 1]); k.torus(0.125, 0.03, 6.3, 0xe2304a, [0, 0.6, 0], [Math.PI / 2, 0, 0]); }
  if (kind === 3) { k.ball(0.2, 0x2f7fd6, [0, 0.33, 0], [0.85, 1.9, 0.3]); k.ball(0.17, W, [0, 0.33, 0.04], [0.85, 1.95, 0.25], undefined, true); for (const s of [-1, 1]) k.tube([[0, 0.55, 0.08], [s * 0.1, 0.42, 0.17], [s * 0.15, 0.22, 0.06]], 0.028, 0xe2304a, 0.028, undefined, undefined, 6); }
  if (kind === 4) {
    k.ball(0.33, 0x9aa52a, [0, 0.42, 0], [0.95, 1.12, 0.95]);
    for (let i = 0; i < 34; i++) { const y = 1 - (i + 0.5) / 17, r = Math.sqrt(1 - y * y), a = i * 2.4, d = V(Math.cos(a) * r, y, Math.sin(a) * r), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); k.cone(0.075, 0.16, 0xc3c94a, [d.x * 0.34, 0.42 + d.y * 0.39, d.z * 0.34], [e.x, e.y, e.z], 4); }
    k.cyl(0.045, 0.06, 0.2, 0x6b4a22, [0, 0.86, 0]);
  }
  if (kind === 5) { k.tube([[0, 0.85, 0], [0.04, 0.6, 0], [0.02, 0.3, 0], [-0.17, 0.05, 0]], 0.13, 0xe8263c, 0.03); k.cone(0.12, 0.12, 0x2f8f3a, [0, 0.9, 0]); k.cyl(0.03, 0.03, 0.2, 0x2f8f3a, [0.02, 1.0, 0], [0, 0, -0.3]); }
  if (kind === 6) { // ปืนฉีดน้ำ ปากกระบอกชี้ +y
    k.box(0.24, 0.66, 0.2, 0x28b6d8, [0, 0.42, 0]); k.ball(0.17, 0xffd447, [0.2, 0.32, 0], [0.9, 1.35, 0.9]); k.cyl(0.05, 0.075, 0.24, 0xff7a2f, [0, 0.85, 0]); k.box(0.3, 0.14, 0.14, 0x1a7fa0, [-0.22, 0.12, 0], [0, 0, 0.25]);
  }
  if (kind === 7) { k.ball(0.27, 0x7a4a2a, [0, 0.3, 0]); for (const a of [0, 2.1, 4.2]) k.ball(0.045, K, [Math.cos(a) * 0.1, 0.33 + Math.sin(a) * 0.09, 0.25], [1, 1, 0.5], undefined, true); }
  return k.mesh(mat, shared.inkThin);
}

export class Fighter {
  constructor(id) {
    const c = this.c = LOOK[id]; this.id = id;
    this.mat = toonMat({ rim: 0.35 }); this.flash = this.mat.userData.flash;
    this.root = new THREE.Group();          // ตำแหน่งเท้า
    this.tilt = new THREE.Group();          // ตีลังกา/ยืดหด รอบกลางตัว
    this.turn = new THREE.Group();          // หันซ้ายขวา
    this.root.add(this.tilt); this.tilt.add(this.turn);
    this.body = bodyKit(id, c).mesh(this.mat, shared.ink);
    const hk = new Kit(), info = this.info = HEAD[id](hk, c);
    this.head = hk.mesh(this.mat, shared.ink);
    this.turn.add(this.body, this.head);
    const face = this.face = new THREE.Group(); this.head.add(face);
    const e = info.eye;
    // ลูกตา / เปลือกตา / ตากากบาท / ปาก
    this.pupils = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(e.r * 0.52, 10, 8), shared.basicInk ||= new THREE.MeshBasicMaterial({ color: INK })); m.scale.z = 0.45; m.position.set(s * e.gap, e.y, e.z); const g = new THREE.Mesh(new THREE.SphereGeometry(e.r * 0.17, 6, 5), shared.basicW ||= new THREE.MeshBasicMaterial({ color: 0xffffff })); g.position.set(-e.r * 0.15, e.r * 0.2, e.r * 0.5); m.add(g); face.add(m); return m; });
    const lidG = new THREE.SphereGeometry(e.r * 1.1, 14, 8, 0, 6.2832, 0, Math.PI / 2);
    lidG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(lidG.attributes.position.count * 3).fill(1), 3));
    this.lidMat = toonMat({ color: id === 'dog' ? 0xa9713f : c.skin, side: THREE.FrontSide });
    this.lids = [-1, 1].map(s => { const m = new THREE.Mesh(lidG, this.lidMat); m.scale.set(1.12, 1.3, 0.92); m.position.set(s * e.gap, e.y, e.z - e.r * 0.62); face.add(m); return m; });
    const xk = new Kit(); for (const s of [-1, 1]) for (const a of [-1, 1]) xk.box(e.r * 1.7, e.r * 0.42, 0.04, INK, [s * e.gap, e.y, e.z + 0.03], [0, 0, a * 0.75], true);
    this.xEyes = new THREE.Mesh(xk.build(), shared.basic); face.add(this.xEyes);
    const [mx, my, mz] = info.mouth, mw = info.wide || 1;
    const sk = new Kit(); sk.torus(0.09, 0.02, Math.PI, INK, [0, 0.03, 0], [0, 0, Math.PI], [mw, 0.8, 1], true);
    this.smile = new THREE.Mesh(sk.build(), shared.basic);
    const ok = new Kit(); ok.ball(0.12, 0x5c1030, [0, 0, 0], [mw, 1.1, 0.5], undefined, true); ok.ball(0.08, 0xff6f86, [0, -0.05, 0.035], [mw, 0.7, 0.45], undefined, true);
    this.yell = new THREE.Mesh(ok.build(), shared.basic);
    for (const m of [this.smile, this.yell]) { m.position.set(mx, my, mz); face.add(m); }

    this.limbs = new Noodles(id === 'rooster' ? 0xffb01f : c.skin, this.mat, shared.ink); this.turn.add(this.limbs.mesh);
    const hand = new Kit().ball(0.135, c.hand, [0, 0, 0]).ball(0.055, c.hand, [0.03, 0.09, 0.08]).build();
    const foot = new Kit().ball(0.16, id === 'cat' || id === 'dog' ? c.hand : id === 'rooster' ? 0xffb01f : c.hand, [0, 0.07, 0.07], [0.95, 0.62, 1.45]).build();
    const mk = g => { const m = new THREE.Mesh(g, this.mat); m.castShadow = true; m.add(new THREE.Mesh(g, shared.ink)); this.turn.add(m); return m; };
    this.hands = [mk(hand), mk(hand)]; this.feet = [mk(foot), mk(foot)];
    this.grip = new THREE.Group(); this.hands[1].add(this.grip);
    this.weapon = null; this.wk = -1;
    // ห่วงยางตอนตกน้ำ
    const rk = new Kit(); for (let i = 0; i < 8; i++) rk.add(new THREE.TorusGeometry(0.55, 0.19, 9, 4, Math.PI / 4), i % 2 ? 0xffffff : 0xe8263c, [0, 0, 0], [Math.PI / 2, 0, i * Math.PI / 4]);
    this.ring = rk.mesh(this.mat, null); this.ring.visible = false; this.turn.add(this.ring);
    this.reset();
  }
  reset() { this.t = Math.random() * 9; this.sq = 1; this.sqv = 0; this.rot = 0; this.spin = 0; this.lean = 0; this.yaw = null; this.run = 0; this.h = [V(-0.5, 0.7, 0.2), V(0.5, 0.7, 0.2)]; this.look = V(); this.fl = 0; }
  bump(v) { this.sqv += v; }
  hold(k) {
    if (k === this.wk) return; this.wk = k;
    if (this.weapon) { this.grip.remove(this.weapon); this.weapon.geometry.dispose(); this.weapon = null; }
    if (k >= 0) { this.weapon = itemMesh(k, this.mat); this.grip.add(this.weapon); }
  }
  // p = สถานะจากแกนเกม, x/y = ตำแหน่งที่จะวาด
  pose(p, x, y, dt, o = {}) {
    this.t += dt;
    const T = this.t, out = !p.al, grounded = p.g >= 0, stun = p.st > 0, spd = Math.abs(p.vx), run = grounded && spd > 0.8 && !stun;
    this.root.position.set(x, y, out ? 2.5 : 0);
    // สปริงยืดหด
    const target = out ? 1 : grounded ? 1 : 1 + Math.min(0.16, Math.abs(p.vy) * 0.009);
    this.sqv += (target - this.sq) * 320 * dt; this.sqv *= Math.exp(-13 * dt); this.sq += this.sqv * dt; this.sq = Math.max(0.55, Math.min(1.5, this.sq));
    // หมุนตอนปลิว
    if (p.tm && stun) this.spin = -Math.sign(p.vx || 1) * 15; else this.spin = 0;
    if (this.spin) this.rot += this.spin * dt; else { this.rot = Math.atan2(Math.sin(this.rot), Math.cos(this.rot)); this.rot = damp(this.rot, 0, 14, dt); }
    const leanT = stun && !p.tm ? -p.f * -0.45 * Math.min(1, p.st / 8) : p.pd ? 0 : -p.vx * 0.022 - (o.slope || 0) * -0.6;
    this.lean = damp(this.lean, leanT, 14, dt);
    this.tilt.position.y = 0.85; this.tilt.rotation.z = this.rot + this.lean;
    this.tilt.scale.set(1 / Math.sqrt(this.sq), this.sq, 1 / Math.sqrt(this.sq));
    const yawT = o.front ? (o.yaw || 0) : p.f * (p.s ? 1.25 : 0.95);
    this.yaw = this.yaw === null ? yawT : damp(this.yaw, yawT, 16, dt);
    this.turn.rotation.y = this.yaw; this.turn.position.y = -0.85;

    if (run) this.run += spd * dt * 2.5;
    const R = this.run, bob = run ? Math.abs(Math.sin(R)) * 0.09 : Math.sin(T * 3.2) * 0.018;
    const hip = out ? 0.12 : 0.62 + bob - (p.c > 0 ? 0.07 : 0);
    this.body.position.set(0, hip + 0.06, 0);
    this.body.rotation.set(run ? 0.16 : 0, 0, run ? Math.sin(R) * 0.1 : 0);
    const big = o.big ? 1.42 : 1;
    this.head.scale.setScalar(damp(this.head.scale.x, big, 8, dt));
    this.head.position.set(0, hip + 0.68 + (big - 1) * 0.35 + (run ? Math.sin(R * 2 + 1) * 0.03 : Math.sin(T * 3.2 - 0.6) * 0.02), 0.07);
    this.head.rotation.set(run ? -0.05 : p.pd ? 0.4 : 0, -this.yaw * 0.28, Math.sin(run ? R : T * 1.7) * (run ? 0.07 : 0.03) + (stun ? Math.sin(T * 40) * 0.12 : 0));

    // เท้า
    const F = this.feet; this.ring.visible = out;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, f = F[i]; let fx = s * 0.19, fy = 0, fz = 0, rx = 0;
      if (out) { fx = s * 0.35; fy = -0.35 + Math.sin(T * 5 + i * 3) * 0.1; fz = 0.45; rx = -1; }
      else if (run) { const a = R + i * Math.PI; fz = Math.cos(a) * 0.42; fy = Math.max(0, Math.sin(a)) * 0.3; rx = -Math.cos(a) * 0.5 * (fy > 0.02 ? 1 : 0); }
      else if (p.pd) { fy = 0.42; fz = 0.42; rx = -1.1; }
      else if (stun && !grounded) { fz = Math.sin(T * 26 + i * 2) * 0.4; fy = 0.05 + Math.cos(T * 21 + i) * 0.15; fx = s * 0.32; }
      else if (!grounded) { fz = i ? 0.24 : -0.26; fy = p.vy > 0 ? 0.02 : 0.17 + i * 0.08; rx = 0.5; }
      f.position.set(fx, fy, fz); f.rotation.set(rx, s * 0.12, 0);
      const a = V(s * 0.16, hip - 0.12, 0), m = V((fx + s * 0.2) * 0.9, (hip + fy) / 2, fz / 2 + 0.2);
      this.limbs.set(2 + i, a, m, V(fx, fy + 0.1, fz), 0.068);
    }
    // มือ: ซ้าย=0 ขวา=1 (ข้างถือของ)
    const want = [V(-0.46, hip + 0.02, 0.2), V(0.46, hip + 0.06, 0.24)]; let gr = [0.5, 0, 0], k = 18;
    const w = p.k, sw = o.sw;
    if (out) { want[0].set(-0.62, 0.35 + Math.sin(T * 6) * 0.2, 0.3); want[1].set(0.62, 0.35 + Math.cos(T * 5) * 0.2, 0.3); if (p.c > 0) want[1].set(0.35, 1.5, -0.2); }
    else if (stun) { want[0].set(-0.75, hip + 0.4 + Math.sin(T * 30) * 0.3, 0.1); want[1].set(0.75, hip + 0.4 + Math.cos(T * 27) * 0.3, 0.1); }
    else if (o.cheer) { want[0].set(-0.5, hip + 1.15 + Math.sin(T * 12) * 0.14, 0.15); want[1].set(0.5, hip + 1.15 - Math.sin(T * 12) * 0.14, 0.15); }
    else if (p.pd) { want[0].set(-0.6, hip + 0.9, 0); want[1].set(0.6, hip + 0.9, 0); }
    else if (p.s > 0) {
      const u = Math.min(1, Math.max(0, (p.s - sw.a) / Math.max(1, sw.b - sw.a))), wind = p.s <= sw.a; k = 60;
      if (w === 3 || w === 4 || w === 1) { want[1].set(0.25, hip + (wind ? 0.95 : 0.6 - u * 0.25), wind ? -0.45 : 0.55 + u * 0.35); gr = [wind ? -0.9 : 1.2 + u * 0.9, 0, 0]; if (w === 4) want[0].set(-0.25, want[1].y, want[1].z); }
      else if (w >= 0) { want[1].set(0.22, hip + (wind ? 1.05 : 0.75 - u * 0.6), wind ? -0.35 : 0.45 + u * 0.4); gr = [wind ? -1.1 : 0.7 + u * 1.4, 0, 0]; }
      else { want[1].set(0.1, hip + 0.35, wind ? -0.3 : 1.25); want[0].set(-0.45, hip + 0.2, -0.25); }
    } else if (p.c > 0) { // ง้าง สั่นขึ้นเรื่อยๆ
      const c = Math.min(1, p.c / 40), sh = Math.sin(T * 60) * 0.05 * c; want[1].set(0.35 + sh, hip + 0.55 + (w >= 0 ? 0.45 : 0), -0.4 - c * 0.15); want[0].set(-0.35, hip + 0.35, 0.45); gr = [-0.8 - c * 0.4, 0, 0]; k = 30;
      if (w === 4) { want[0].set(-0.25, hip + 1.1, 0); want[1].set(0.25, hip + 1.1, 0); gr = [0, 0, 0]; }
    } else if (w === 6) { want[1].set(0.2, hip + 0.32, 0.55); want[0].set(-0.1, hip + 0.22, 0.6); gr = [Math.PI / 2, 0, 0]; }
    else if (w === 4) { want[0].set(-0.26, hip + 1.12, 0.1); want[1].set(0.26, hip + 1.12, 0.1); gr = [0, 0, 0]; }
    else if (run) { want[0].z = -Math.cos(R) * -0.45; want[0].y += 0.12; want[1].z = Math.cos(R) * -0.45 + 0.05; want[1].y += 0.12; }
    else if (!grounded) { want[0].set(-0.62, hip + 0.45, 0.05); want[1].set(0.62, hip + 0.45, 0.05); }
    else if (o.fight) { want[0].set(-0.32, hip + 0.3 + Math.sin(T * 6) * 0.03, 0.42); want[1].set(0.34, hip + 0.22 - Math.sin(T * 6) * 0.03, 0.36); }
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, h = this.h[i]; h.lerp(want[i], 1 - Math.exp(-k * dt));
      this.hands[i].position.copy(h);
      const a = V(s * 0.27, hip + 0.24, 0), m = V((a.x + h.x) / 2 + s * 0.2, (a.y + h.y) / 2 - 0.14, (a.z + h.z) / 2 - 0.06);
      this.limbs.set(i, a, m, h, 0.058);
    }
    this.limbs.done();
    this.hold(out ? -1 : p.k);
    const g = this.grip; g.rotation.x = damp(g.rotation.x, gr[0], k, dt); if (w === 4) g.position.set(-0.26, 0.05, 0); else g.position.set(0, 0, 0.04);
    this.grip.scale.setScalar(p.c > 0 ? 1 + 0.12 * Math.min(1, p.c / 40) : 1);

    // สีหน้า
    const e = this.info.eye, hurt = stun && p.st > 4, mad = p.c > 0 || p.s > 0, scared = !grounded && !out && y < 1.4 && p.vy < -5;
    this.xEyes.visible = hurt;
    const blink = !hurt && (T % 3.1) < 0.11;
    this.look.lerp(V(o.lx || 0, o.ly || 0), 0.15);
    this.pupils.forEach((m, i) => { m.visible = !hurt && !blink; m.position.set((i ? 1 : -1) * e.gap + this.look.x * e.r * 0.42 - (i ? 0.02 : -0.02), e.y + this.look.y * e.r * 0.4, e.z); const s = scared ? 0.55 : 1; m.scale.set(s, s, 0.45); });
    this.lids.forEach((m, i) => { const s = i ? 1 : -1; m.visible = !hurt; m.visible &&= !scared; const open = blink ? 1.35 : mad ? 0.05 : out ? 0.4 : -0.75; m.rotation.set(open, 0, mad ? s * 0.5 : out ? -s * 0.3 : 0); });
    this.yell.visible = hurt || mad || scared || !!o.cheer || !!o.talk; this.smile.visible = !this.yell.visible;
    if (this.yell.visible) this.yell.scale.setScalar(o.talk ? 0.7 + Math.abs(Math.sin(T * 14)) * 0.6 : hurt || scared ? 1.25 : 0.9);
    this.fl = Math.max(0, this.fl - dt * 7); this.flash.value = Math.max(this.fl > 0.45 ? 0.85 : 0, p.c >= 40 && Math.sin(T * 34) > 0.3 ? 0.35 : 0, p.iv > 0 && p.al && Math.sin(T * 40) > 0.4 ? 0.4 : 0);
  }
}
