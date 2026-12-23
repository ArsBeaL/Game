// ฉากสามแห่ง: ตลาดน้ำ งานวัด น้ำท่วมซอย สร้างด้วยโค้ดทั้งหมด รวมเป็นก้อนเดียวต่อฉากเพื่อให้มือถือไหว
import { THREE, Kit, shared, haze, hazeAt, INK } from './toon.js';
import { ARENA } from './sim.js';

const W = 0xfffdf4, WOOD = 0xa9693a, WOOD2 = 0x8a4f28, WOODL = 0xc98d55;
const rand = seed => () => ((seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 4294967296;

export const MOOD = [
  { top: 0x3fb4d8, mid: 0xaee8e0, low: 0xfff0c4, haze: 0xc4ece0, w1: 0x1f9c8c, w2: 0x157f7c, w3: 0x5fd0b4, foam: 0xf4fff0, sun: 0xfff0cc, si: 2.5, amb: 0xe6f6ff, gnd: 0x6fa89c, ai: 1.55, dir: [-5, 9, 7] },
  { top: 0x1b1a52, mid: 0x5a3a9a, low: 0xf0709a, haze: 0x5b3f96, w1: 0x2c3a94, w2: 0x212a78, w3: 0x7a5fd0, foam: 0xffc2de, sun: 0xffd9a0, si: 2.4, amb: 0xc4b8ff, gnd: 0x9a5a9a, ai: 1.7, dir: [4, 8, 8] },
  { top: 0x5a7488, mid: 0x9fb4b0, low: 0xd9d6b0, haze: 0xb2c0b4, w1: 0x9a7f52, w2: 0x826a44, w3: 0xbfa678, foam: 0xfff4d8, sun: 0xf4f0e0, si: 2.0, amb: 0xdfe8f0, gnd: 0x8f8f80, ai: 1.75, dir: [-3, 9, 6] },
];

// ---------- ของชิ้นใหญ่ ----------
function hut(k, x, z, w, h, wall, roof, r) {
  for (const dx of [-0.42, 0, 0.42]) k.cyl(0.13, 0.15, 3, WOOD2, [x + dx * w, 0.2, z + 1.1], undefined, 6);
  k.box(w + 0.8, 0.22, 4, WOODL, [x, 1.35, z]);
  k.box(w, h, 2.4, wall, [x, 1.45 + h / 2, z - 0.5]);
  for (let i = 1; i < 5; i++) k.box(w + 0.02, 0.05, 2.42, WOOD2, [x, 1.45 + h * i / 5, z - 0.5], undefined, true);
  k.box(w * 0.3, h * 0.7, 0.1, 0x3a2440, [x - w * 0.22, 1.45 + h * 0.35, z + 0.72]);
  k.box(w * 0.28, h * 0.36, 0.1, 0xffe39a, [x + w * 0.22, 1.45 + h * 0.55, z + 0.72]); k.box(0.06, h * 0.36, 0.14, WOOD2, [x + w * 0.22, 1.45 + h * 0.55, z + 0.74]);
  // หลังคาจั่วสูงแบบบ้านริมคลอง
  const s = new THREE.Shape([[-w * 0.68, 0], [-w * 0.42, 0.45], [0, w * 0.5], [w * 0.42, 0.45], [w * 0.68, 0]].map(v => new THREE.Vector2(...v)));
  k.add(new THREE.ExtrudeGeometry(s, { depth: 3.4, bevelEnabled: false }), roof, [x, 1.4 + h, z - 2.2]);
  // กันสาดผ้าใบลายทาง
  const n = 8, cw = (w + 0.5) / n; for (let i = 0; i < n; i++) k.box(cw, 0.09, 1.3, i % 2 ? W : [0xe2304a, 0x2f7fd6, 0xf2b31b][Math.floor(r() * 3) % 3 || 0], [x - (w + 0.5) / 2 + cw * (i + 0.5), 1.35 + h * 0.86, z + 1.35], [0.42, 0, 0], true);
}
function palm(k, x, z, h, lean = 0.6) {
  k.tube([[0, 0, 0], [lean * 0.2, h * 0.4, 0], [lean, h, 0]], 0.2, 0x9a7048, 0.13, [x, 0, z]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + x; k.tube([[0, 0, 0], [Math.cos(a) * 1.1, 0.55, Math.sin(a) * 1.1], [Math.cos(a) * 2.1, -0.35, Math.sin(a) * 2.1]], 0.2, i % 2 ? 0x2f9c4a : 0x3fb45a, 0.05, [x + lean, h, z], undefined, 6); }
  for (const a of [0, 2, 4]) k.ball(0.22, 0x9a7a2a, [x + lean + Math.cos(a) * 0.3, h - 0.25, z + Math.sin(a) * 0.3]);
}
function sampan(k, col, L, trim = 0xffd447) { // ลำเรือ: ท้องเรือโค้งหัวท้ายงอน
  const n = 14, sh = new THREE.Shape();
  const top = t => 0.0 + Math.pow(Math.abs(t), 6) * 0.62, bot = t => -0.72 + Math.pow(Math.abs(t), 2.8) * 0.9;
  for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1; i ? sh.lineTo(t * L, top(t)) : sh.moveTo(t * L, top(t)); }
  for (let i = n; i >= 0; i--) { const t = i / n * 2 - 1; sh.lineTo(t * L * 0.97, bot(t)); }
  k.add(new THREE.ExtrudeGeometry(sh, { depth: 1.7, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.1, bevelSegments: 1 }), col, [0, 0, -0.85]);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1, t0 = i / n * 2 - 1, t1 = (i + 1) / n * 2 - 1; const a = Math.atan2(top(t1) - top(t0), (t1 - t0) * L); k.box(L * 2 / n * 1.06, 0.1, 0.06, trim, [t * L, top(t) - 0.17, 0.98], [0, 0, a], true); k.box(L * 2 / n * 1.06, 0.13, 1.98, WOODL, [t * L, top(t) + 0.015, 0], [0, 0, a]); }
}
const EYE = (k, x, z = 0.98) => { k.ball(0.19, W, [x, -0.18, z], [1.25, 0.8, 0.25]); k.ball(0.09, INK, [x + Math.sign(x) * -0.05, -0.18, z + 0.05], [1, 1, 0.3], undefined, true); };

// ---------- แผ่นที่ใช้ยืน ----------
function platformMesh(a, i) {
  const k = new Kit(), p = ARENA[a].pl[i], hw = p.hw;
  if (a === 0 && p.k === 'b') {
    const col = [0xe2304a, 0x2f7fd6, 0x1f9d63][i]; sampan(k, col, hw + 0.12, [0xffd447, W, 0xffd447][i]);
    EYE(k, -hw * 0.72); EYE(k, hw * 0.72);
    // สินค้าท้ายลำด้านหลัง ไม่ขวางทาง
    const goods = [0xffb01f, 0xe2304a, 0x7ddc4e, 0xf06aa8];
    for (let b = 0; b < (i ? 2 : 3); b++) { const bx = (b - (i ? 0.5 : 1)) * 1.5; k.cyl(0.42, 0.3, 0.26, WOODL, [bx, 0.18, -0.72], undefined, 12); for (let j = 0; j < 6; j++) k.ball(0.15, goods[(b + i) % 4], [bx + Math.cos(j * 1.05) * 0.22, 0.36 + (j % 2) * 0.09, -0.72 + Math.sin(j * 1.05) * 0.18]); }
  } else if (a === 0) { // หลังคาแพ
    for (let j = 0; j < 7; j++) k.box(hw * 2 / 7 + 0.01, 0.16, 1.7, j % 2 ? W : (i === 3 ? 0xf2b31b : 0xe2304a), [-hw + hw * 2 / 7 * (j + 0.5), -0.09, 0], undefined, true);
    k.box(hw * 2 + 0.1, 0.12, 1.8, WOOD2, [0, -0.2, 0]);
    for (const s of [-1, 1]) k.cyl(0.08, 0.08, 6, WOOD2, [s * (hw - 0.2), -3.15, -1.0], undefined, 6);
    for (let j = 0; j < 4; j++) { const x = -hw + 0.4 + j * (hw * 2 - 0.8) / 3; k.cyl(0.012, 0.012, 0.3, INK, [x, -0.4, 0.6], undefined, 4, true); k.ball(0.15, [0xff7a2f, 0xffd447][j % 2], [x, -0.6, 0.6], [1, 1.2, 1]); }
  } else if (a === 1 && i === 0) { // เวที
    k.box(hw * 2, 0.24, 2, 0xffd447, [0, -0.12, 0]); k.box(hw * 2 - 0.1, 2.2, 1.8, 0xe2304a, [0, -1.3, 0]);
    for (let j = 0; j < 11; j++) k.ball(0.09, j % 2 ? 0xfff4b0 : 0xff9ad0, [-hw + 0.25 + j * (hw * 2 - 0.5) / 10, -0.12, 1.02], 1, undefined, true);
    for (let j = 0; j < 6; j++) k.torus(0.42, 0.06, Math.PI, W, [-hw + 0.45 + j * (hw * 2 - 0.9) / 5, -0.35, 0.92], [0, 0, Math.PI], 1, true);
  } else if (a === 1 && p.k === 'd') { // เก้าอี้สาวน้อยตกน้ำ
    k.box(hw * 2, 0.2, 1.5, 0x28b6d8, [0, -0.1, 0]); for (let j = 0; j < 4; j++) k.box(0.12, 0.215, 1.52, W, [-hw + 0.35 + j * (hw * 2 - 0.7) / 3, -0.1, 0], undefined, true);
    for (const s of [-1, 1]) k.cyl(0.09, 0.09, 5, 0xffd447, [s * (hw - 0.2), -2.6, -0.55], undefined, 8);
  } else if (a === 1) { // กระเช้า
    k.box(hw * 2, 0.2, 1.5, 0xf06aa8, [0, -0.1, 0]); for (const s of [-1, 1]) { k.tube([[s * (hw - 0.15), 0, -0.65], [s * (hw - 0.3), 2.6, -0.75], [0, 4.2, -0.8]], 0.05, 0xffd447, 0.05); }
    for (let j = 0; j < 7; j++) k.cone(0.13, 0.26, j % 2 ? 0xffd447 : 0x28b6d8, [-hw + 0.2 + j * (hw * 2 - 0.4) / 6, -0.32, 0.72], [Math.PI, 0, 0], 4);
  } else if (a === 2 && i === 0) { // หลังคาสองแถว
    k.box(hw * 2, 0.2, 1.9, 0xe2304a, [0, -0.1, 0]); k.box(hw * 2 - 0.1, 0.12, 1.92, 0xffd447, [0, -0.28, 0]);
    k.box(hw * 2 - 0.3, 1.1, 1.7, 0x3a2440, [0, -0.85, 0]); k.box(hw * 2 - 0.2, 0.9, 1.75, 0xe2304a, [0, -1.65, 0]);
    for (let j = 0; j < 4; j++) k.box(0.12, 1.1, 1.76, 0xe2304a, [-hw + 0.25 + j * (hw * 2 - 0.5) / 3, -0.85, 0]);
    k.box(1.4, 0.28, 0.05, W, [0.2, -1.5, 0.9]);
  } else if (a === 2 && i === 1) { // ที่นอนลอยน้ำ
    k.box(hw * 2, 0.5, 1.8, 0xf3a9c4, [0, -0.25, 0]); for (let j = 0; j < 5; j++) k.box(0.14, 0.51, 1.81, W, [-hw + 0.3 + j * (hw * 2 - 0.6) / 4, -0.25, 0], undefined, true);
    k.ball(0.35, W, [-hw + 0.5, 0.05, -0.6], [1.2, 0.5, 0.7]);
  } else if (a === 2 && i === 2) { // หลังคาสังกะสี
    const n = 13; k.box(hw * 2, 0.12, 1.9, 0x7f97a0, [0, -0.13, 0]); for (let j = 0; j < n; j++) k.cyl(0.085, 0.085, 1.95, j % 4 === 1 ? 0xc46a3a : 0xa9c0c4, [-hw + hw * 2 / n * (j + 0.5), -0.08, 0], [Math.PI / 2, 0, 0], 8, true);
    k.box(hw * 2 - 0.4, 3, 1.5, 0x4fa08a, [0, -1.7, -0.1]); k.box(0.9, 0.8, 0.1, 0xffe39a, [-0.7, -1.0, 0.68]); k.box(0.9, 0.8, 0.1, 0xffe39a, [0.7, -1.0, 0.68]);
    k.torus(0.32, 0.12, 6.3, INK, [1.1, 0.08, -0.65], [Math.PI / 2, 0, 0]);
  } else { // ป้ายร้าน
    k.box(hw * 2, 0.16, 1.4, WOOD, [0, -0.08, 0]); k.box(hw * 2, 0.85, 0.14, 0x155e63, [0, -0.62, 0.55]);
    for (const s of [-1, 1]) k.cyl(0.07, 0.07, 6, 0x8f98b3, [s * (hw - 0.25), -3.1, -0.4], undefined, 6);
  }
  const m = k.mesh(shared.toon, shared.ink);
  if (a === 2 && i === 3) m.add(sign('ก๋วยเตี๋ยวเรือ (จมแล้ว)', hw * 1.9, 0.62, '#ffd447', [0, -0.62, 0.63]));
  if (a === 2 && i === 0) m.add(sign('ซอยลึกแค่เข่า(ช้าง)', 1.34, 0.24, '#1d1430', [0.2, -1.5, 0.93]));
  if (a === 1 && i === 0) m.add(sign('ปาเป้า สาวน้อยตกน้ำ', 3.6, 0.55, '#fff4b0', [0, -0.66, 1.03]));
  return m;
}
export function sign(text, w, h, color, pos) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d');
  let fs = c.height * 0.82; g.font = `${fs}px Pattaya`; const mw = g.measureText(text).width; if (mw > 490) fs *= 490 / mw;
  g.font = `${fs}px Pattaya`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, 256, c.height * 0.52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(...pos); return m;
}

// ---------- ฉากหลัง ----------
function backdrop(a) {
  const k = new Kit(), far = new Kit(), r = rand(a * 77 + 5);
  if (a === 0) {
    hut(k, -9.5, -9, 5, 2.7, 0xd98a4a, 0xc23b3b, r); hut(k, -3.2, -10.5, 4.4, 2.3, 0x4fa08a, 0x7a3f2a, r); hut(k, 3, -9.6, 5.2, 2.9, 0xf0b85a, 0xc23b3b, r); hut(k, 9.6, -10, 5, 2.4, 0x5b8fc9, 0x7a3f2a, r); hut(k, 16, -9, 5, 3, 0xd98a4a, 0xc23b3b, r); hut(k, -16, -10, 5, 2.4, 0x5b8fc9, 0x7a3f2a, r);
    palm(k, -6.6, -12, 7.5, 1); palm(k, 6.4, -13, 8.5, -0.9); palm(k, 13, -12, 7, 0.8); palm(k, -13.2, -13, 8.6, -0.7);
    // เรือแม่ค้าลอยอยู่ไกลๆ พร้อมร่ม
    for (const [x, z, c, u] of [[-6.4, -4.8, 0x8a4f28, 0xf06aa8], [6.8, -5.2, 0x8a4f28, 0xffb01f], [0.6, -5.8, 0x6b3a22, 0x7ddc4e]]) {
      const b = new Kit(); sampan(b, c, 1.9); b.cyl(0.05, 0.05, 2, WOOD2, [0.5, 1, 0], undefined, 6); b.cone(1.25, 0.55, u, [0.5, 2.1, 0], undefined, 10);
      b.cone(0.34, 0.75, 0x2f5fa8, [-0.4, 0.45, 0], undefined, 8); b.ball(0.24, 0xe0a878, [-0.4, 0.95, 0]); b.cone(0.45, 0.28, 0xf0d890, [-0.4, 1.17, 0], undefined, 12);
      for (let j = 0; j < 7; j++) b.ball(0.16, [0xffb01f, 0xe2304a, 0x7ddc4e][j % 3], [0.4 + (j % 4) * 0.3, 0.2 + (j > 3) * 0.2, 0.3]);
      b.parts.forEach(p => { p.g.translate(x, 0.42, z); k.parts.push(p); });
    }
    // เจดีย์ไกล
    far.cyl(2.4, 3.2, 1.4, W, [-1, 4, -34], undefined, 16); far.cyl(1.4, 2.3, 1.2, W, [-1, 5.3, -34], undefined, 16); far.ball(1.6, 0xffd447, [-1, 6.6, -34], [1, 1.1, 1]); far.cone(0.7, 5, 0xffd447, [-1, 10, -34], undefined, 12);
    for (let i = 0; i < 16; i++) far.ball(2 + r() * 1.6, i % 2 ? 0x3f9c5a : 0x57b36a, [-38 + i * 5 + r() * 2, 0.8 + r(), -28 - r() * 6], [1.5, 1, 1]);
  } else if (a === 1) {
    // ชิงช้าสวรรค์
    const cx = 7.5, cy = 8, cz = -17; const wheel = new Kit();
    wheel.torus(6, 0.14, 6.3, 0xff5fa8, [0, 0, 0]); wheel.torus(5.1, 0.09, 6.3, 0x4fd8ff, [0, 0, 0]);
    for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283; wheel.box(0.1, 6, 0.1, 0xffd447, [Math.cos(t) * 3, Math.sin(t) * 3, 0], [0, 0, t - Math.PI / 2]); wheel.ball(0.62, [0xe2304a, 0xffd447, 0x28b6d8, 0x7ddc4e][i % 4], [Math.cos(t) * 6, Math.sin(t) * 6, 0.1], [1, 0.85, 1]); wheel.ball(0.17, 0xfff4b0, [Math.cos(t + 0.26) * 6, Math.sin(t + 0.26) * 6, 0.2], 1, undefined, true); }
    far.box(0.35, 10, 0.35, 0x8f98b3, [cx - 2.2, 3.6, cz], [0, 0, -0.26]); far.box(0.35, 10, 0.35, 0x8f98b3, [cx + 2.2, 3.6, cz], [0, 0, 0.26]);
    // โบสถ์ไกล
    for (let i = 0; i < 3; i++) { const s = new THREE.Shape([[-3.4 + i * 0.7, 0], [0, 3.6 - i * 0.2], [3.4 - i * 0.7, 0]].map(v => new THREE.Vector2(...v))); far.add(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }), i % 2 ? 0x2f9c6a : 0xff7a2f, [-10, 4.6 + i * 1.1, -20 + i * 0.6]); }
    far.box(5, 4.6, 3, W, [-10, 2.4, -20]); far.cone(0.16, 1.6, 0xffd447, [-10, 11.2, -18.4]); far.box(1.1, 2.6, 0.1, 0xe2304a, [-10, 1.9, -18.4]);
    // ซุ้มเกม
    [[-9, 0xe2304a], [-4.6, 0x2f7fd6], [4.4, 0xf2b31b], [9.2, 0x1f9d63], [13.8, 0xe2304a], [-13.6, 0xf2b31b]].forEach(([x, c], i) => {
      const z = -8.5; for (const s of [-1.7, 1.7]) k.cyl(0.09, 0.09, 3.6, W, [x + s, 1.8, z + 1], undefined, 6);
      k.box(3.6, 0.9, 1.6, c, [x, 0.7, z + 0.4]); k.box(3.5, 2.6, 0.2, 0x3a2440, [x, 2.2, z - 0.6]);
      for (let j = 0; j < 8; j++) k.box(0.48, 0.1, 2.2, j % 2 ? W : c, [x - 1.68 + j * 0.48, 3.85, z + 0.3], [0.35, 0, 0], true);
      for (let j = 0; j < 8; j++) k.ball(0.27, [0xff5fa8, 0xffd447, 0x4fd8ff, 0x7ddc4e][(i + j) % 4], [x - 1.2 + (j % 4) * 0.8, 1.75 + Math.floor(j / 4) * 0.8, z - 0.35], [1, 1.15, 1]);
    });
    k.box(34, 0.5, 5, 0x5a3a4a, [0, 0.12, -9]);
    // ไฟราว
    for (const [z, y, n] of [[-5.5, 6.6, 26], [-7.4, 7.7, 26]]) for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, sag = Math.abs(Math.sin(t * Math.PI * 2)) * 0.9; k.ball(0.13, [0xfff4b0, 0xff9ad0, 0x9af0ff][i % 3], [t * 16, y - sag, z], 1, undefined, true); }
    backdrop.wheel = wheel; backdrop.wheelPos = [cx, cy, cz];
  } else {
    // ตึกแถวจมน้ำ
    const cs = [0xe8c39a, 0x9ac0b4, 0xf0b0a0, 0xb8b4d8, 0xe8d890, 0xa0c4d8];
    for (let i = 0; i < 8; i++) {
      const x = -17.5 + i * 5, h = 6.5 + r() * 3, z = -9.5;
      k.box(4.9, h, 4, cs[i % 6], [x, h / 2, z]); k.box(5, 0.3, 4.2, W, [x, h, z]); k.box(5, 0.25, 4.3, W, [x, 3.6, z]);
      for (const dx of [-1.4, 0, 1.4]) { k.box(0.9, 1.3, 0.12, r() > 0.5 ? 0xffe39a : 0x4a6478, [x + dx, 4.95, z + 2.03]); k.box(1.0, 0.12, 0.3, W, [x + dx, 4.2, z + 2.1]); }
      if (h > 8) for (const dx of [-1.4, 1.4]) k.box(0.9, 1, 0.12, 0x4a6478, [x + dx, 7, z + 2.03]);
      k.box(4, 2.6, 0.1, [0x5b6684, 0x7f97a0][i % 2], [x, 1.5, z + 2.02]); for (let j = 0; j < 7; j++) k.box(4, 0.04, 0.12, INK, [x, 0.6 + j * 0.36, z + 2.03], undefined, true);
      const n = 6, col = [0xe2304a, 0x2f7fd6, 0x1f9d63, 0xf2b31b][i % 4]; for (let j = 0; j < n; j++) k.box(4.6 / n, 0.1, 1.5, j % 2 ? W : col, [x - 2.3 + 4.6 / n * (j + 0.5), 3.1, z + 2.6], [0.4, 0, 0], true);
      k.box(0.8, 0.55, 0.5, 0xe8e8e8, [x + 1.9, 4.4 + (i % 2) * 1.6, z + 2.25]); k.torus(0.18, 0.03, 6.3, INK, [x + 1.85, 4.4 + (i % 2) * 1.6, z + 2.52], undefined, 1, true);
    }
    // เสาไฟกับสายไฟพันกันยุ่ง
    for (const x of [-10.5, -1.5, 9]) { k.cyl(0.14, 0.18, 9, 0x9a968c, [x, 4.5, -5.6], undefined, 8); k.box(2, 0.14, 0.14, 0x9a968c, [x, 8.1, -5.6]); k.cyl(0.3, 0.3, 0.8, 0x7f97a0, [x + 0.45, 6.9, -5.5]); k.torus(0.4, 0.035, 6.3, INK, [x - 0.3, 7.2, -5.35], undefined, 1, true); k.torus(0.32, 0.03, 6.3, INK, [x - 0.2, 7.1, -5.3], undefined, 1, true); }
    for (let j = 0; j < 6; j++) { const P = [[-22, 8, -5.6]]; for (const [m, e] of [[-16, -10.5], [-6, -1.5], [3.8, 9], [15, 22]]) P.push([m, 7.4 - j * 0.16 - (j % 3) * 0.2, -5.6], [e, 8 - j * 0.12, -5.6]); k.tube(P, 0.028, INK, 0.028, undefined, undefined, 50); }
    // มอเตอร์ไซค์กับถังลอยน้ำ
    for (const [x, z, c] of [[-8, -3.8, 0x2f7fd6], [7.6, -4.4, 0x28b6d8], [2.6, -4.6, 0xe2304a]]) { k.cyl(0.42, 0.36, 0.8, c, [x, 0.12, z], [0, 0, 0.35]); k.cyl(0.43, 0.43, 0.08, W, [x - 0.12, 0.43, z], [0, 0, 0.35], 12, true); }
    for (let i = 0; i < 10; i++) far.box(5 + r() * 3, 10 + r() * 9, 3, i % 2 ? 0x93a8a8 : 0xa4b4ac, [-34 + i * 7.5, 5, -30 - r() * 6]);
  }
  const g = new THREE.Group();
  g.add(k.mesh(shared.toon, shared.inkBg, false), far.mesh(shared.toon, shared.inkBg, false));
  return g;
}

// ---------- น้ำ ----------
export const ripples = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0));
let ripI = 0;
export const ripple = (x, z, t, s = 1) => { ripples[ripI++ % 8].set(x, z, t, s); };
const waterU = { uT: { value: 0 }, uAmp: { value: 1 }, uTick: { value: 0 }, w1: { value: new THREE.Color() }, w2: { value: new THREE.Color() }, w3: { value: new THREE.Color() }, foam: { value: new THREE.Color() }, uHaze: haze, uHazeAt: hazeAt, rip: { value: ripples }, hull: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, uNight: { value: 0 } };
function waterMesh() {
  const g = new THREE.PlaneGeometry(90, 76, 90, 50); g.rotateX(-Math.PI / 2); g.translate(0, 0, -2);
  const m = new THREE.ShaderMaterial({ uniforms: waterU, vertexShader: `
    uniform float uTick, uAmp; varying vec3 vP; varying float vH, vD;
    float wv(float x, float t) { return uAmp * 0.16 * (sin(x * 0.55 + t * 1.5) + 0.8 * sin(x * 0.27 - t * 0.95)); }
    void main() { vec3 p = position; vH = wv(p.x, uTick) + uAmp * 0.05 * sin(p.z * 1.1 + uTick * 1.7 + p.x * 0.3); p.y += vH; vP = p; vec4 mv = viewMatrix * vec4(p, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `
    uniform float uT, uAmp, uNight, uHazeAt; uniform vec3 w1, w2, w3, foam, uHaze; uniform vec4 rip[8]; uniform vec4 hull[5]; varying vec3 vP; varying float vH, vD;
    vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
    float cell(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = 0.5 + 0.42 * sin(uT * 1.1 + 6.28 * h2(i + g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
    void main() {
      vec2 q = vec2(vP.x * 0.8, vP.z * 1.7); q.x += 0.25 * sin(vP.z * 1.3 + uT);
      float e = cell(q), aa = fwidth(e) + 0.012;
      vec3 c = mix(w2, w1, smoothstep(-0.12, 0.02, vH / uAmp));
      float n = sin(vP.x * 0.9 + uT * 0.7 + sin(vP.z * 2.1)) * sin(vP.z * 2.6 - uT * 0.5);
      c = mix(c, w3, step(0.55, n) * 0.55);
      float ln = 1.0 - smoothstep(0.035, 0.035 + aa, e);
      c = mix(c, foam, ln * 0.45 * smoothstep(uHazeAt + 17.0, uHazeAt - 7.0, vD));
      // วงน้ำ
      for (int i = 0; i < 8; i++) { float age = uT - rip[i].z; if (age < 0.0 || age > 1.6) continue; float d = length((vP.xz - rip[i].xy) * vec2(1.0, 1.7)); float R = age * 4.2 * rip[i].w, th = 0.17 * (1.6 - age); if (abs(d - R) < th || abs(d - R * 0.55) < th * 0.6) c = foam; }
      // ฟองรอบลำเรือ
      for (int i = 0; i < 5; i++) { if (hull[i].z <= 0.0) continue; vec2 d = abs(vP.xz - hull[i].xy) - vec2(hull[i].z, 0.95); float s = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); float w = 0.16 + 0.09 * sin(vP.x * 3.0 + uT * 3.0) + 0.05 * sin(vP.x * 7.0 - uT * 4.0); if (s < w && s > -0.4) c = foam; else if (s < w + 0.14) c = w2 * 0.75; }
      // แสงสะท้อนระยิบ
      float gl = step(0.985, sin(vP.x * 3.1 + uT * 1.9 + n * 2.0) * sin(vP.z * 5.3 + vP.x - uT * 1.3)); c = mix(c, mix(vec3(1.0), vec3(1.0, 0.75, 0.45), uNight), gl * 0.9);
      c = mix(c, uHaze, clamp((vD - uHazeAt) / 38.0, 0.0, 0.85));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }` });
  const w = new THREE.Mesh(g, m); w.frustumCulled = false; return w;
}

const sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, uT: waterU.uT, uN: waterU.uNight },
  vertexShader: 'varying vec3 v; void main() { v = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }',
  fragmentShader: `uniform vec3 a, b, c; uniform float uT, uN; varying vec3 v;
  float h(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
  float puff(vec2 p) { float d = 9.0; for (int i = 0; i < 5; i++) { float f = float(i); d = min(d, length((p - vec2((f - 2.0) * 0.075, 0.03 * sin(f * 2.4) + 0.012 * f * (4.0 - f) )) * vec2(1.0, 1.25)) - 0.055 - 0.022 * sin(f * 1.7 + 1.0)); } return max(d, -(p.y + 0.045)); }
  void main() { vec3 d = normalize(v); float y = d.y; vec3 k = y < 0.1 ? c : mix(b, a, smoothstep(0.1, 0.5, y)); k = mix(c, k, smoothstep(0.0, 0.16, y));
    vec2 s = vec2(atan(d.x, -d.z), y);
    if (uN > 0.5) { vec2 g = floor(s * 46.0); float r = h(g); vec2 f = fract(s * 46.0) - 0.5; if (r > 0.93 && y > 0.16) k = mix(k, vec3(1.0, 0.95, 0.8), step(abs(f.x) * 1.0 + abs(f.y), 0.17 + 0.1 * sin(uT * 3.0 + r * 90.0))); float m = length(s - vec2(-0.28, 0.5)); if (m < 0.075) k = vec3(1.0, 0.95, 0.75); }
    else for (int i = 0; i < 5; i++) { float f = float(i); vec2 p = s - vec2(mod(f * 0.43 + uT * 0.004 * (1.0 + f * 0.3) + 0.9, 2.2) - 1.1, 0.24 + 0.075 * mod(f * 1.7, 3.0)); float e = puff(p); if (e < 0.0) k = mix(vec3(1.0), b, step(p.y + 0.02 * sin(p.x * 30.0), -0.012) * 0.45); else if (e < 0.0045) k = mix(k, vec3(0.11, 0.08, 0.19), 0.55); }
    gl_FragColor = vec4(k, 1.0);
    #include <colorspace_fragment>
  }` });

export class Stage {
  constructor(scene) {
    this.scene = scene; this.cache = []; this.cur = -1; this.pl = [];
    this.water = waterMesh(); scene.add(this.water);
    const s = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), sky); s.frustumCulled = false; s.renderOrder = -1; scene.add(s);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.5); this.sun = new THREE.DirectionalLight(0xffffff, 2.4);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); const c = this.sun.shadow.camera; c.left = -10; c.right = 10; c.top = 9; c.bottom = -6; c.near = 1; c.far = 34; this.sun.shadow.bias = -0.002; this.sun.shadow.normalBias = 0.03;
    scene.add(this.hemi, this.sun, this.sun.target);
    // ตะกวดว่ายวน
    const k = new Kit(); k.ball(0.34, 0x4a6b3a, [0, 0, 0], [2.6, 0.6, 0.85]); k.ball(0.27, 0x5d8046, [1.05, 0.08, 0], [1.5, 0.75, 0.85]);
    for (const s of [-1, 1]) { k.ball(0.1, 0xffd447, [1.08, 0.25, s * 0.13]); k.ball(0.05, INK, [1.13, 0.27, s * 0.17], 1, undefined, true); }
    for (let i = 0; i < 6; i++) k.cone(0.09, 0.2, 0xffd447, [0.5 - i * 0.25, 0.25 - Math.abs(i - 2) * 0.03, 0], undefined, 4);
    k.tube([[-0.7, 0, 0], [-1.4, 0.02, 0.18], [-2.1, 0.02, -0.12], [-2.7, 0, 0.1]], 0.2, 0x4a6b3a, 0.04);
    this.liz = k.mesh(shared.toon, shared.ink, false); scene.add(this.liz); this.lizX = -9; this.lizDir = 1; this.lizGo = null;
    // ฝน
    const n = 260, pos = new Float32Array(n * 6), rr = rand(3); for (let i = 0; i < n; i++) { const x = rr() * 34 - 17, y = rr() * 14, z = rr() * 16 - 9; pos.set([x, y, z, x - 0.09, y + 0.65, z], i * 6); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.55 })); this.rain.frustumCulled = false; scene.add(this.rain);
  }
  set(a) {
    if (a === this.cur) return;
    if (this.cur >= 0) this.cache[this.cur].g.visible = false;
    if (!this.cache[a]) {
      const g = new THREE.Group(); backdrop.wheel = null; g.add(backdrop(a));
      const pl = ARENA[a].pl.map((_, i) => { const m = platformMesh(a, i); g.add(m); return m; });
      let wheel = null; if (backdrop.wheel) { wheel = backdrop.wheel.mesh(shared.toon, shared.inkBg, false); wheel.position.set(...backdrop.wheelPos); g.add(wheel); }
      this.scene.add(g); this.cache[a] = { g, pl, wheel };
    }
    this.cur = a; const c = this.cache[a]; c.g.visible = true; this.pl = c.pl; this.wheel = c.wheel;
    const m = MOOD[a]; haze.value.set(m.haze); sky.uniforms.a.value.set(m.top); sky.uniforms.b.value.set(m.mid); sky.uniforms.c.value.set(m.low);
    for (const n of ['w1', 'w2', 'w3', 'foam']) waterU[n].value.set(m[n]);
    waterU.uNight.value = a === 1 ? 1 : 0; this.rain.visible = a === 2;
    this.hemi.color.set(m.amb); this.hemi.groundColor.set(m.gnd); this.hemi.intensity = m.ai; this.sun.color.set(m.sun); this.sun.intensity = m.si; this.sun.position.set(...m.dir).multiplyScalar(1.4);
  }
  lunge(x) { this.lizGo = { x, t: 0 }; this.lizX = x - 2.4; this.lizDir = 1; }
  update(S, t, dt, amp, cam) {
    this.set(S.arena);
    waterU.uT.value = t; waterU.uTick.value = S.tick / 60; waterU.uAmp.value = amp;
    S.L.forEach((l, i) => {
      const m = this.pl[i], vk = l.vis ||= { x: l.x, y: l.y, a: l.a }, k = 1 - Math.exp(-30 * dt); vk.y += (l.y - vk.y) * k; vk.a += (l.a - vk.a) * k; vk.x = l.x;
      m.position.set(l.x, vk.y, 0); m.rotation.z = vk.a;
      if (l.k === 'd' && l.t > 25 && l.t < 80) m.position.x += Math.sin(t * 55) * 0.05 * (l.t / 80);
      const h = waterU.hull.value[i]; h.set(l.x, 0, (l.k === 'b' || l.y0 < 1) && l.y > -0.5 && l.y0 < 2 && l.k !== 'd' ? l.hw * (this.cur === 0 ? 0.86 : 0.97) : 0, 0);
    });
    for (let i = S.L.length; i < 5; i++) waterU.hull.value[i].z = 0;
    if (this.wheel) this.wheel.rotation.z = t * 0.12;
    if (this.rain.visible) { this.rain.position.y = -((t * 15) % 7) + 2; this.rain.position.x = cam.position.x * 0.5; }
    const z = this.liz;
    if (this.lizGo) { const g = this.lizGo; g.t += dt; const u = g.t / 0.75; z.position.set(g.x - 2 + u * 3.4, -0.3 + Math.sin(Math.min(1, u) * Math.PI) * 1.5, 1.7); z.rotation.set(0, 0, 0.9 - u * 1.9); if (u > 1) { this.lizGo = null; this.lizX = g.x + 1.4; } }
    else { this.lizX += this.lizDir * dt * 1.3; if (Math.abs(this.lizX) > 11) this.lizDir = -Math.sign(this.lizX); z.position.set(this.lizX, -0.02 + Math.sin(t * 2) * 0.05, 3.4); z.rotation.set(0, (this.lizDir > 0 ? 0 : Math.PI) + Math.sin(t * 4) * 0.12, 0); }
  }
}
