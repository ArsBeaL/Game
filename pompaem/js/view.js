// ตัวกำกับภาพ: เอาสถานะจากแกนเกมมาวาด คุมกล้อง และแปลงเหตุการณ์เป็นภาพกับเสียง
import { THREE, res, inkScale, hazeAt, Kit, shared } from './toon.js';
import { CAST, ITEM, swingOf, surf, wave, waveAmp } from './sim.js';
import { Fighter, LOOK, itemMesh } from './cast.js';
import { Stage, ripple } from './stage.js';
import { FX } from './fx.js';
import { play } from './audio.js';

export const TAUNT = ['แน่จริงเข้ามา!', 'ตกน้ำไปเลย', 'อ่อนว่ะ', 'หลบได้ก็หลบ', 'เดี๋ยวเจอปลา', 'ว่ายน้ำเป็นปะ', 'ขอโทษละกัน', 'ฮาๆๆๆ'];
const HITW = { '-1': ['เพียะ!', 'ผัวะ!', 'ตุ้บ!'], 0: ['เป๊ง!', 'โป๊ก!'], 1: ['แพละ!', 'เผียะ!'], 2: ['โป๊ก!', 'ตุ้บ!'], 3: ['แปะ!'], 4: ['ตูม!'], 7: ['ป๊อก!'], 8: ['อั้ก!'] };
const HITS = { '-1': 'slap', 0: 'pan', 1: 'fish', 2: 'wood', 3: 'slap', 7: 'wood', 8: 'slap' };
const pick = a => a[Math.random() * a.length | 0];

export class View {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(32, 1, 0.5, 140);
    this.stage = new Stage(this.scene); this.fx = new FX(this.scene);
    this.mark = new Kit().cone(0.2, 0.34, 0xe2304a, [0, 0, 0], [Math.PI, 0, 0], 4).mesh(shared.toon, shared.ink, false); this.scene.add(this.mark);
    this.f = []; this.items = new Map(); this.t = 0; this.cx = 0; this.cy = 2.6; this.dist = 20; this.zoom = null; this.menu = 0; this.err = []; this.prev = [];
    this.dprMax = Math.min(2, window.devicePixelRatio || 1); this.dpr = this.dprMax; this.slow = 0; this.ft = 16;
    this.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight; this.w = w; this.h = h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false);
    res.value.set(w, h); inkScale.value = Math.max(0.62, Math.min(1.15, Math.min(w, h * 1.3) / 760)); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  cast(chars) {
    this.f.forEach(f => this.scene.remove(f.root)); this.pool ||= {};
    const used = {}; this.f = chars.map(c => { const id = CAST[c].id, n = used[id] = (used[id] || 0) + 1, key = id + n; const f = this.pool[key] ||= new Fighter(id); f.reset(); this.scene.add(f.root); return f; });
    this.err = chars.map(() => [0, 0]); this.prev = [];
  }
  // แก้ตำแหน่งจากเครือข่ายแบบค่อยๆ กลืน ไม่กระตุก
  absorb(i, dx, dy) { const e = this.err[i]; if (!e) return; if (Math.hypot(dx, dy) > 4) { e[0] = e[1] = 0; return; } e[0] += dx; e[1] += dy; }

  events(evs, S, me) {
    const fx = this.fx;
    for (const e of evs) {
      const f = this.f[e.q], p = S.P[e.q];
      switch (e.t) {
        case 'hit': {
          const s = 0.45 + Math.min(1, e.v / 22) * 0.95; fx.burst(e.x, e.y, s, e.k === 4 ? 0xff7a2f : 0xffd447); fx.word(pick(HITW[e.k] || HITW[-1]), e.x + e.dir * 0.3, e.y + 1.1 + s * 0.4, { s: 0.6 + s * 0.65, col: e.v > 16 ? '#ff5a4a' : '#ffd447' });
          if (f) { f.fl = 1; f.bump(-6); } fx.shake = Math.max(fx.shake, Math.min(0.8, e.v / 26)); if (HITS[e.k]) play(HITS[e.k], 0.6 + s * 0.5);
          if (e.v > 17) { play('whistle'); this.punch = 1; } if (navigator.vibrate && (e.q === me || e.o === me)) navigator.vibrate(e.v > 14 ? 45 : 18);
          if (f) f.trail = e.v > 12 ? 0.5 : 0; break; }
        case 'boom': fx.burst(e.x, e.y, 2.3, 0xff7a2f); fx.word('ตูม!', e.x, e.y + 1.7, { s: 1.6, col: '#ff7a2f', life: 0.8 }); fx.puff(e.x, e.y, 14, 0xd8d060, 2.2); fx.shake = 0.9; play('boom'); break;
        case 'splash': fx.splash(e.x, 1.35); fx.word(pick(['ป๋อม!', 'แป๋ม!', 'ตู้ม!']), e.x, 2.2, { s: 1.5, col: '#7fe6ff', life: 0.95 }); play('splash'); if (f) f.reset(); break;
        case 'chomp': fx.splash(e.x, 0.9); this.stage.lunge(e.x); fx.word('งับ!', e.x, 1.9, { s: 1.35, col: '#7ddc4e', life: 0.8 }); play('chomp'); play('splash', 0.5); break;
        case 'plop': fx.drops(e.x, 6, 5); ripple(e.x, 0.6, fx.t, 0.5); break;
        case 'jump': fx.puff(e.x, e.y, 3, 0xfff6e4, 0.6); f?.bump(5); play('jump'); break;
        case 'jump2': fx.puff(e.x, e.y, 4, 0xffffff, 0.7); f?.bump(5); play('jump2'); break;
        case 'grab': fx.puff(e.x, e.y + 0.6, 3); play('jump2'); break;
        case 'land': f?.bump(-Math.min(7, e.v * 0.42)); fx.puff(e.x, e.y, 3, 0xfff6e4, 0.7); play('land', e.v / 18); if (surfNear(S, e.x, e.y)) ripple(e.x, 0.9, fx.t, 0.45); break;
        case 'bounce': fx.puff(e.x, e.y, 5); fx.word('ปึ้ก!', e.x, e.y + 1, { s: 0.7 }); play('land', 1); break;
        case 'dive': f?.bump(6); play('swing'); break;
        case 'slam': f?.bump(-9); fx.puff(e.x, e.y, 12, 0xfff6e4, 1.5); fx.burst(e.x, e.y + 0.2, 0.7, 0xffffff); fx.word('ตึง!', e.x, e.y + 1.6, { s: 1.1 }); fx.shake = 0.5; play('land', 1.2); if (e.b) { fx.drops(e.x, 14, 8, 0xe8fff8, 1.2); ripple(e.x, 0.9, fx.t, 0.9); play('wood', 0.5); } break;
        case 'fling': fx.word('ดึ๋ง!', e.x, e.y + 1.8, { s: 1.0, col: '#ff9ad0' }); play('boing'); break;
        case 'swing': play('swing'); break;
        case 'throw': play('swing'); break;
        case 'full': if (e.q === me) play('tick'); fx.puff(p.x, p.y + 1.2, 4, 0xffd447, 0.8); break;
        case 'pick': fx.puff(e.x, e.y + 1, 4, 0xffd447, 0.7); play('pick'); break;
        case 'lose': fx.add(e.x, e.y + 1, 0.5, -3, 9, 3, 0.16, 0.8, 0x9aa0b4, { g: 24 }); break;
        case 'chili': fx.word('เผ็ดดด!', e.x, e.y + 2.4, { s: 1.1, col: '#ff5a4a', life: 1 }); play('fire'); break;
        case 'burn': play('fire'); fx.puff(e.x, e.y, 2, 0x4a4058, 0.8); break;
        case 'crack': fx.puff(e.x, e.y, 5, 0xfff0d6, 0.9); play('wood', 0.5); break;
        case 'parry': fx.word('สวน!', e.x, e.y + 0.9, { s: 1.0, col: '#7fe6ff' }); fx.burst(e.x, e.y, 0.7, 0x7fe6ff); play('pan', 0.7); break;
        case 'seat': fx.word('ร่วง!', e.x, e.y + 1, { s: 0.9, col: '#ff9ad0' }); play('boing'); break;
        case 'spray': { play('spray'); for (let i = 0; i < 3; i++) fx.add(e.x + e.f * 0.9, e.y + 0.95, 0.35, e.f * (13 + Math.random() * 4), 0.6 + Math.random(), Math.random() - 0.5, 0.1 + Math.random() * 0.05, Math.max(0.08, e.r / 15), 0xbdf2ff, { g: 5, st: 1 }); break; }
        case 'taunt': if (f) { fx.word(TAUNT[e.n % 8], p.x, (p.al ? p.y : 0.4) + 2.5, { s: 0.72, col: '#fffdf4', life: 1.5 }); f.talk = 1.2; } play('taunt'); break;
        case 'round': this.items.forEach(m => this.scene.remove(m)); this.items.clear(); this.f.forEach(f => f.reset()); this.err.forEach(e => (e[0] = e[1] = 0)); this.prev = []; break;
      }
    }
  }

  draw(S, dt, me, alpha = 1, opt = {}) {
    dt = Math.min(dt, 0.05); this.t += dt;
    this.adapt(dt);
    const amp = waveAmp(S); this.amp = (this.amp ?? amp) + (amp - (this.amp ?? amp)) * Math.min(1, dt * 2);
    this.stage.update(S, this.fx.t, dt, this.amp, this.cam);
    // ตัวละคร
    let x0 = 99, x1 = -99, y1 = 0, y0 = 99, n = 0;
    S.P.forEach((p, i) => {
      const f = this.f[i]; if (!f) return; const e = this.err[i], k = Math.exp(-12 * dt); e[0] *= k; e[1] *= k;
      const q = this.prev[i], jumpy = !q || Math.hypot(q[0] - p.x, q[1] - p.y) > 2.5;
      let x = jumpy ? p.x : q[0] + (p.x - q[0]) * alpha, y = jumpy ? p.y : q[1] + (p.y - q[1]) * alpha; x += e[0]; y += e[1];
      let slope = 0; if (p.g >= 0 && S.L[p.g]) { const v = S.L[p.g].vis; slope = v ? v.a : 0; if (v) y = v.y + (x - v.x) * Math.tan(v.a) + (y - surf(S.L[p.g], x)) * 0; }
      if (!p.al) y = 0.2 + wave(x, S.tick / 60, this.amp) + Math.sin(this.t * 2.2 + i * 2) * 0.05; // ลอยตามผิวคลื่น
      if (f.talk > 0) f.talk -= dt;
      const foe = S.P.find((o, j) => j !== i && o.al), win = S.phase >= 2 && S.win === i;
      const frozen = S.stop > 0 && (p.st > 0 || p.s > 0);
      f.pose(p, x + (frozen && p.st > 0 ? Math.sin(this.t * 90) * 0.07 : 0), y, frozen ? 0.0001 : dt, { sw: swingOf(p.k), slope, big: S.twist === 3, cheer: win, talk: f.talk > 0, fight: S.phase === 1 && foe && Math.abs(foe.x - p.x) < 3.4, lx: foe ? 0.5 : 0, ly: foe ? Math.max(-1, Math.min(1, (foe.y - p.y) * 0.5)) : 0 });
      if (f.trail > 0 && !frozen) { f.trail -= dt; if (Math.random() < dt * 55) this.fx.add(x, y + 0.8, -0.2, 0, 0.4, 0, 0.24, 0.42, 0xfffdf4, { grow: 0.1 }); }
      if (p.al && p.fr > 0 && !frozen && Math.random() < dt * 46) this.fx.add(x + p.f * 0.6, y + 1.2, 0.35, p.f * (6.5 + Math.random() * 3), (Math.random() - 0.4) * 1.6, 0, 0.14, 0.34, pick([0xff5a2a, 0xffb01f, 0xffe06a]), { grow: 0.32 });
      if (p.al && S.twist === 1 && p.g >= 0 && Math.abs(p.vx) > 5 && Math.random() < dt * 14) this.fx.add(x, y + 0.1, 0.4, -p.vx * 0.2, 1.5, 0.5, 0.08, 0.4, 0xffe39a, { g: 10 });
      if (p.al) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); n++; }
    });
    const mine = this.f[me]; this.mark.visible = !!mine; // ลูกศรชี้ตัวเรา
    if (mine) { const o = mine.root.position; this.mark.position.set(o.x, o.y + (S.P[me].al ? 2.75 : 2.1) + Math.sin(this.t * 5) * 0.08, o.z + 0.3); this.mark.rotation.y = this.t * 2; }
    this.drawItems(S, dt);
    this.fx.update(S.stop > 0 ? dt * 0.35 : dt);
    this.camera(S, dt, me, x0, x1, y0, y1, n, opt);
    this.r.render(this.scene, this.cam);
  }
  drawItems(S, dt) {
    const seen = new Set();
    for (const e of S.E) {
      const key = e.id + ':' + e.k; seen.add(key); let m = this.items.get(key);
      if (!m) { m = new THREE.Group(); const w = itemMesh(e.k); w.position.y = e.st ? -0.42 : 0; m.add(w); m.w = w; this.scene.add(m); this.items.set(key, m); m.position.set(e.x, e.y, 0); m.a = 0; }
      const k = 1 - Math.exp(-28 * dt); m.position.x += (e.x - m.position.x) * k; m.position.y += (e.y - m.position.y) * k; m.position.z = e.k === 7 ? Math.max(0, 2.4 - e.t * 0.05) : 0.25;
      if (e.st) { m.a += dt * (e.k === 3 ? 26 : 9) * -Math.sign(e.vx || 1); m.rotation.z = m.a; } else { m.rotation.y = this.t * 1.8; m.position.y = e.y + 0.14 + Math.sin(this.t * 4) * 0.07; const u = 780 - e.t; m.visible = u > 0 || Math.sin(this.t * 24) > 0; m.scale.setScalar(1.12); }
    }
    this.items.forEach((m, k) => { if (!seen.has(k)) { this.scene.remove(m); m.w.geometry.dispose(); this.items.delete(k); } });
  }
  camera(S, dt, me, x0, x1, y0, y1, n, opt) {
    const c = this.cam, asp = this.w / this.h, port = asp < 1, tan = Math.tan(c.fov * Math.PI / 360);
    if (!n) { x0 = -3; x1 = 3; y0 = 0; y1 = 1; }
    let cx = (x0 + x1) / 2, span = Math.max(port ? 7.5 : 12.5, x1 - x0 + (port ? 4.2 : 9)), cy = Math.max(2.5, (Math.min(y0, 1.5) + y1) / 2 + 1.15);
    const low = me >= 0 && !S.P[me]?.al ? 1.9 : 0.8, vs = Math.max(6.4, y1 + 3.6 + low); // จากใต้ผิวน้ำถึงเหนือหัวคนที่อยู่สูงสุด (เผื่อแถบคะแนน)
    if (S.phase === 2 && S.win >= 0 && S.pt < 150) { const p = S.P[S.win]; cx = p.x; cy = p.y + 1.35; span = port ? 5 : 8; }
    if (S.phase === 3 && S.win >= 0) { const p = S.P[S.win]; cx = p.x; cy = Math.max(1.6, p.y + 1.1); span = port ? 5.5 : 9; }
    let d = Math.max(span / 2 / (tan * asp), (S.phase >= 2 && S.pt < 150 ? 0 : vs) / 2 / tan); d = Math.min(d, port ? 35 : 26);
    if (me >= 0 && S.P[me]?.al && S.phase < 2) { const r = Math.max(0.5, d * tan * asp - 2); cx = Math.max(S.P[me].x - r, Math.min(S.P[me].x + r, cx)); } // ตัวเราต้องไม่หลุดจอ
    if (opt.menu) { cx = Math.sin(this.t * 0.16) * 1.4 + (port ? 0 : -3.2); cy = port ? 0.9 : 3.0; d = port ? 27 : 17; }
    else if (!port && S.phase < 2) cy = Math.min(cy, d * tan - low); // เห็นผิวน้ำเสมอ โดยเฉพาะตอนเราลอยห่วงยาง
    else if (port) cy -= d * tan * 0.2;             // เว้นล่างจอไว้ให้ปุ่ม
    cx = Math.max(-6, Math.min(6, cx));
    const k = 1 - Math.exp(-(S.phase >= 2 ? 5 : 3.6) * dt); this.cx += (cx - this.cx) * k; this.cy += (cy - this.cy) * k; this.dist += (d - this.dist) * k;
    this.punch = Math.max(0, (this.punch || 0) - dt * 4);
    const s = this.reduce ? 0 : this.fx.shake * this.fx.shake * 0.55, t = this.t * 46, dd = this.dist * (1 - this.punch * (this.reduce ? 0 : 0.05));
    hazeAt.value = dd - 1.5;
    c.position.set(this.cx * 0.86 + Math.sin(t) * s, this.cy + 1.3 + dd * 0.045 + Math.cos(t * 1.3) * s, dd); c.lookAt(this.cx, this.cy - 0.1, 0); c.rotation.z += Math.sin(t * 0.7) * s * 0.05; c.updateMatrixWorld();
  }
  // เครื่องไม่ไหวก็ลดความละเอียดเอง ก่อนที่จะกระตุก
  adapt(dt) {
    this.ft += (dt * 1000 - this.ft) * 0.03; if (this.t < 3) return;
    if (this.ft > 23 && ++this.slow > 90) { this.slow = -120; if (this.dpr > 1.05) { this.dpr = Math.max(1, this.dpr - 0.35); this.resize(); } else if (this.stage.sun.castShadow) this.stage.sun.castShadow = false; } else if (this.ft < 20 && this.slow > 0) this.slow = 0;
  }
  project(x, y, z = 0) { const v = new THREE.Vector3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
  // รูปหัวสำหรับปุ่มเลือกตัวกับแถบคะแนน
  portraits() {
    const S = 168, r = this.r, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50), out = {};
    sc.add(new THREE.HemisphereLight(0xffffff, 0xb0a0d0, 1.5)); const d = new THREE.DirectionalLight(0xfff2d8, 2.4); d.position.set(-3, 5, 6); sc.add(d);
    const pr = r.getPixelRatio(), keep = res.value.clone(), ks = inkScale.value; r.setPixelRatio(1); r.setSize(S, S, false); res.value.set(S, S); inkScale.value = 1.1;
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
    for (const C of CAST) {
      const f = new Fighter(C.id); sc.add(f.root); const big = C.id === 'buffalo' || C.id === 'elephant';
      const p = { al: 1, g: 0, st: 0, vx: 0, vy: 0, f: 1, s: 0, c: 0, k: -1, tm: 0, pd: 0, iv: 0 }; f.t = 0.5; for (let i = 0; i < 20; i++) f.pose(p, 0, 0, 1 / 60, { front: 1, yaw: 0.32 });
      cam.position.set(0, 1.5, big ? 5.6 : 4.6); cam.lookAt(0, big ? 1.52 : 1.42, 0); r.setClearColor(0, 0); r.clear(); const bg = sc.background; r.render(sc, cam); sc.background = bg;
      g.clearRect(0, 0, S, S); g.drawImage(r.domElement, 0, 0); out[C.id] = cv.toDataURL('image/png'); sc.remove(f.root);
    }
    r.setPixelRatio(pr); res.value.copy(keep); inkScale.value = ks; this.resize(); return out;
  }
}
const surfNear = (S, x, y) => S.L.some(l => l.k === 'b' && Math.abs(x - l.x) < l.hw && Math.abs(y - l.y) < 1);
export { LOOK };
