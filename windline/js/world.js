// Terrain, erosion, baked light, prop layout, colliders and firing posts.
import * as THREE from 'three';
import { Rng, hash, simplex, clamp, lerp, ss } from './rng.js';
import { BIOMES, TOD } from './biomes.js';
import { natureAccess } from './access.js';
export const S = 1536, CELL = 4, N = S / CELL + 1, HALF = S / 2;
const PEN = { c: 9e9, r: 9e9, b: 5200, s: 6200, w: 900, m: 700, f: 60, x: 300 };   // joules lost going through

export class World {
  constructor(st, models) { this.st = st; this.B = BIOMES[st.biome]; this.T = TOD[st.tod]; this.models = models; this.rng = new Rng(st.seed + '#w'); this.h = new Float32Array(N * N); this.boxes = []; this.props = []; this.posts = [[], []]; this.trees = []; this.under = []; this.barrels = []; this.poles = []; this.smokes = []; this.lamps = []; }
  *build() {
    const st = this.st, B = this.B, r = this.rng, nz = this.nz = simplex(st.seed + 'a'), n2 = simplex(st.seed + 'b'), D = this.D = st.dist;
    this.bases = [{ x: 0, z: D / 2, y: 0 }, { x: 0, z: -D / 2, y: 0 }];
    const hb = [r.r(...B.base), r.r(...B.base)], bend = r.r(-60, 60), wl = B.water ? 0 : -1e4; this.water = wl;
    const K = []; if (B.karst) for (let i = 0; i < 46; i++) { const a = r.r(0, 6.283), d = 190 + 620 * Math.sqrt(r.f()); const x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d; if (Math.abs(x) < 150 && Math.abs(z) < D / 2 + 110) continue; K.push([x, z, r.r(20, 58), r.r(38, 125), r.r(0, 9)]); }
    if (B.karst) for (let i = 0; i < 60; i++) { const a = r.r(0, 6.283), d = r.r(900, 3600); K.push([Math.cos(a) * d, Math.sin(a) * d, r.r(50, 130), r.r(110, 300), r.r(0, 9)]); }
    this.macro = (x, z) => {
      const az = Math.abs(z), rr = Math.hypot(x, z), far = ss(640, 2600, rr);
      let h = nz.fbm(x / 420, z / 420, 5) * B.amp + (nz.ridge(x / 520 + 9, z / 520, 5) - .35) * B.ridge * 1.3;
      const side = z > 0 ? 0 : 1, t = ss(D * .08, D * .5, az), bz = hb[side] * t * (1 - .35 * ss(D / 2 + 60, D / 2 + 260, az)); h = h * lerp(.55, 1, ss(60, 260, Math.abs(x) + Math.max(0, az - D / 2))) + bz;
      const riv = Math.abs(z - Math.sin(x / 190) * 34 - bend * Math.sin(x / 430)); if (B.water) h = lerp(-9 - 5 * nz(x / 90, z / 90), h + 5, ss(D * .13 + 12, D * .36, riv + nz(x / 70, z / 70) * 9)); else h -= 5 * (1 - ss(6, 42, riv));
      if (B.mesa) { const m = n2.fbm(x / 330, z / 330, 4) + ss(150, 420, Math.abs(x)) * .42 + ss(D / 2 + 70, D / 2 + 240, az) * .4 - .22; for (const [a, hh] of [[.12, 26], [.24, 24], [.36, 30]]) h += hh * ss(a, a + .035, m + nz(x / 38, z / 38) * .02) * ss(90, 190, Math.max(Math.abs(x), az - D / 2 + 40)); }
      for (const k of K) { const d = Math.hypot(x - k[0], z - k[1]); if (d > k[2] * 1.7) continue; const w = d / k[2] + nz(x / 26 + k[4], z / 26) * .16 + nz(x / 9, z / 9) * .04; h += k[3] * (1 - ss(.62, 1.05, w)) * (.82 + .18 * (1 - w)) + 7 * (1 - ss(.9, 1.6, w)); }
      if (far > 0) h += far * ((nz.ridge(x / 2400 + 3, z / 2400, 6, .46) * (.55 + .75 * ss(-.4, .5, nz(x / 3300, z / 3300 + 7))) * (B.karst ? 90 : B.mesa ? 170 : 420) * (B.snow ? 1.5 : 1)) * ss(900, 3400, rr) + 20 * far);
      return h;
    };
    const h = this.h;
    for (let j = 0; j < N; j++) { const z = j * CELL - HALF; for (let i = 0; i < N; i++) h[j * N + i] = this.macro(i * CELL - HALF, z); if (j % 48 === 47) yield 'ก่อรูปภูมิประเทศ'; }
    this.erode(B.karst || B.mesa ? 16000 : 34000, r); yield 'น้ำกัดเซาะภูเขา';
    // keep the line of fire open between the two bases
    const avg = b => { let s = 0, c = 0; for (let x = -70; x <= 70; x += 14) for (let z = -20; z <= 20; z += 10) { s += this.heightAt(b.x + x, b.z + z); c++; } return s / c; };
    this.bases[0].y = avg(this.bases[0]); this.bases[1].y = avg(this.bases[1]);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i * CELL - HALF, z = j * CELL - HALF, u = (D / 2 - z) / D; if (u < -.12 || u > 1.12) continue; const k = j * N + i, w = 1 - ss(150, 290, Math.abs(x)); if (w <= 0) continue;
      const cap = lerp(this.bases[0].y, this.bases[1].y, clamp(u)) + 2.5 - 4 * Math.min(1, D / 400) * (4 * clamp(u) * (1 - clamp(u))) * 2.6; if (h[k] > cap) h[k] = lerp(h[k], cap + (h[k] - cap) * .10, w);
    }
    this.layout(r); yield 'วางฐานและที่กำบัง'; this.computeNormals(); this.plant(); yield 'ปลูกต้นไม้'; this.grid(); this.links(); yield 'สำรวจแนวยิง'; this.exposure(); this.conceal(); natureAccess(this); this.bake(); yield 'อบแสงเงา';
  }
  erode(cnt, r) {
    const h = this.h, d = new Float32Array(N * N), at = (x, y) => { const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * N + i, a = h[k] + d[k], b = h[k + 1] + d[k + 1], c = h[k + N] + d[k + N], e = h[k + N + 1] + d[k + N + 1]; return [(b - a) * (1 - v) + (e - c) * v, (c - a) * (1 - u) + (e - b) * u, (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v]; };
    for (let q = 0; q < cnt; q++) {
      let x = r.r(6, N - 8), y = r.r(6, N - 8), dx = 0, dy = 0, v = 1, w = 1, s = 0;
      for (let k = 0; k < 34; k++) {
        const [gx, gy, H] = at(x, y); dx = dx * .1 - gx * .9; dy = dy * .1 - gy * .9; const l = Math.hypot(dx, dy); if (l < 1e-5) break; dx /= l; dy /= l; const i = x | 0, j = y | 0, u = x - i, t = y - j; x += dx; y += dy; if (x < 5 || y < 5 || x > N - 7 || y > N - 7) break;
        const dh = at(x, y)[2] - H, c = Math.max(-dh, .02) * v * w * 2.6; let a; if (s > c || dh > 0) { a = dh > 0 ? Math.min(dh, s) : (s - c) * .28; s -= a; } else { a = -Math.min((c - s) * .28, -dh); s -= a; }
        a = clamp(a, -.6, .6); const p = j * N + i; d[p] += a * (1 - u) * (1 - t); d[p + 1] += a * u * (1 - t); d[p + N] += a * (1 - u) * t; d[p + N + 1] += a * u * t; v = Math.sqrt(Math.max(0, v * v - dh * .9)) + .01; w *= .985;
      }
    }
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const e = Math.min(i, j, N - 1 - i, N - 1 - j), k = j * N + i; h[k] += (d[k] * .5 + (d[k - 1] + d[k + 1] + d[k - N] + d[k + N]) * .125) * ss(2, 22, e) * 1.25; }
  }
  heightAt(x, z) {
    const fx = clamp((x + HALF) / CELL, 0, N - 1.001), fz = clamp((z + HALF) / CELL, 0, N - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * N + i, h = this.h, b = h[k + 1], c = h[k + N];
    return u + v < 1 ? h[k] + (b - h[k]) * u + (c - h[k]) * v : h[k + N + 1] + (c - h[k + N + 1]) * (1 - u) + (b - h[k + N + 1]) * (1 - v);
  }
  normalAt(x, z, o = new THREE.Vector3()) { const e = 2; return o.set(this.heightAt(x - e, z) - this.heightAt(x + e, z), 2 * e, this.heightAt(x, z - e) - this.heightAt(x, z + e)).normalize(); }
  flatten(x, z, r, y, soft = 9) { const R = r + soft, i0 = Math.max(0, Math.floor((x - R + HALF) / CELL)), i1 = Math.min(N - 1, Math.ceil((x + R + HALF) / CELL)), j0 = Math.max(0, Math.floor((z - R + HALF) / CELL)), j1 = Math.min(N - 1, Math.ceil((z + R + HALF) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i * CELL - HALF - x, j * CELL - HALF - z), k = j * N + i; this.h[k] = lerp(y, this.h[k], ss(r + 2.9, R + 2.9, d)); } }
  place(name, x, z, yaw, team, o = {}) {
    const P = this.models.props.extra[name], c = Math.cos(yaw), s = Math.sin(yaw), y = o.y ?? this.heightAt(x, z), p = { name, x, y, z, yaw, team, r: (P.r || 2) * (o.s || 1), s: o.s || 1, id: this.props.length, tint: o.tint }; this.props.push(p);
    const q = p.s; for (const b of P.col) this.boxes.push({ x: x + (b[0] * c + b[2] * s) * q, y: y + b[1] * q, z: z + (-b[0] * s + b[2] * c) * q, hx: b[3] * q, hy: b[4] * q, hz: b[5] * q, c: Math.cos(yaw + b[6]), s: Math.sin(yaw + b[6]), mat: b[7], p });
    if (team >= 0) for (const b of P.posts) { const e = { x: x + b[0] * c + b[2] * s, z: z - b[0] * s + b[2] * c, y: y + b[1], kind: b[3], stance: b[4], yaw: yaw + b[5], cover: b[6], prop: p, team, i: this.posts[team].length }; if (b[1] < .35 && b[3] !== 'win' && b[3] !== 'bunker') { e.y = this.heightAt(e.x, e.z); e.ground = 1; } this.posts[team].push(e); }
    if (P.smoke && this.rng.chance(.8)) this.smokes.push({ x: x + P.smoke[0] * c + P.smoke[2] * s, y: y + P.smoke[1], z: z - P.smoke[0] * s + P.smoke[2] * c, k: 'chimney' });
    if (P.lamp) this.lamps.push([x + P.lamp[0], y + P.lamp[1], z + P.lamp[2]]);
    return p;
  }
  layout(r) {
    const B = this.B, st = this.st, R = this.models.props.extra; this.pads = [];
    for (let t = 0; t < 2; t++) {
      const b = this.bases[t], face = t ? Math.PI : 0, n = B.dense ? 9 : 7, used = {}, own = []; let anchors = [];
      const ok = (x, z, q, gap = 3.5) => this.pads.every(p => Math.hypot(p.x - x, p.z - z) > p.r + q + gap) && (!B.water || this.heightAt(x, z) > 2.2);
      const put = (name, x, z, yaw, flat = true) => { const q = R[name].r || 2; let y = 0, m = 0; for (let a = 0; a < 8; a++) { y += this.heightAt(x + Math.cos(a * .785) * q * .7, z + Math.sin(a * .785) * q * .7); m++; } y /= m; if (flat) this.flatten(x, z, q, y, name.startsWith('rock') ? 3 : 8); this.pads.push({ x, z, r: q, name }); own.push([name, x, z, yaw]); };
      const need = ['nest', B.kit[0][0], 'tower', 'nest']; if (this.B.kit.some(k => k[0] === 'rock1')) need.push('rock1');
      for (let k = 0; k < n; k++) { let name = need[k] || r.w(B.kit); if ((used[name] || 0) >= (B.dense ? 3 : 2)) name = r.w(B.kit); used[name] = (used[name] || 0) + 1; for (let a = 0; a < 40; a++) { const x = r.r(-88, 88) * (k < 2 ? .5 : 1), z = b.z + (t ? -1 : 1) * r.r(-24, 26), q = R[name].r || 2; if (!ok(x, z, q)) continue; put(name, x, z, face + r.r(-.22, .22)); break; } }
      // forward positions scattered down the slope and flanks
      for (let k = 0; k < 7; k++) { const name = r.w([['rock0', 2], ['rock1', 2], ['log', 1.4], ['crates', .8], ['nest', 1.6], ['barrier', B.dense ? 2 : .3], ['rock3', 1], ['ruin', .7], ['hay', st.biome === 'meadow' ? 1.6 : 0]]); for (let a = 0; a < 30; a++) { const x = r.r(-150, 150), z = b.z + (t ? 1 : -1) * r.r(18, Math.max(40, this.D * .26)), q = R[name].r || 2; if (!ok(x, z, q)) continue; put(name, x, z, face + r.r(-.4, .4)); break; } }
      for (let k = 0; k < 5; k++) { const name = r.pick(B.deco); if (name === 'barrel') continue; for (let a = 0; a < 20; a++) { const x = r.r(-120, 120), z = b.z + (t ? -1 : 1) * r.r(4, 58), q = R[name].r || 2; if (!ok(x, z, q)) continue; put(name, x, z, r.r(0, 6.28)); break; } }
      const nb = t ? st.barrels : 2; for (let k = 0; k < nb; k++) for (let a = 0; a < 40; a++) { const o = own[r.i(0, Math.min(own.length - 1, 7))], an = r.r(0, 6.28), d = (R[o[0]].r || 2) + r.r(1, 2.6), x = o[1] + Math.cos(an) * d, z = o[2] + Math.sin(an) * d; if (!ok(x, z, .4, .5) || (t ? z < o[2] - 1 : z > o[2] + 1)) continue; put('barrel', x, z, 0, false); break; }
      { let px = 0; for (let a = 0; a < 30; a++) { px = r.r(-26, 26); if (ok(px, b.z + (t ? 9 : -9), .6)) break; } put('pole', px, b.z + (t ? 9 : -9), 0, false); }
      for (const [name, x, z, yaw] of own) { const p = this.place(name, x, z, yaw, t); if (name === 'barrel') { p.hp = 1; this.barrels.push(p); } if (name === 'pole') this.poles.push({ x, z, y: p.y + 6.3, team: t, k: 'flag' }); }
      // open prone spots
      for (let k = 0; k < 9; k++) { const x = r.r(-110, 110), z = b.z + (t ? 1 : -1) * r.r(-12, Math.max(24, this.D * .2)); if (ok(x, z, 1, .6)) { this.posts[t].push({ x, z, y: this.heightAt(x, z), kind: 'grass', stance: 'prone', yaw: face, cover: .25, ground: 1, team: t, i: this.posts[t].length }); this.pads.push({ x, z, r: .5, name: 'spot' }); } }
    }
    // wind markers between the lines
    for (let k = 0; k < 3; k++) for (let a = 0; a < 20; a++) { const x = r.r(-50, 50), z = lerp(this.bases[0].z, this.bases[1].z, .25 + k * .25) + r.r(-8, 8), y = this.heightAt(x, z); if (y < this.water + .5) continue; this.place('pole', x, z, 0, -1); this.poles.push({ x, z, y: y + 6.2, k: 'sock' }); break; }
    // paths
    this.paths = []; for (let t = 0; t < 2; t++) { const g = this.pads.filter(p => t ? p.z < 0 : p.z > 0).filter(p => !['spot', 'pole', 'barrel'].includes(p.name)); for (const p of g) { const near = g.filter(q => q !== p).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (near) this.paths.push([p.x, p.z, near.x, near.z]); } this.paths.push([this.bases[t].x + 10, this.bases[t].z, this.bases[t].x + (t ? -30 : 40), this.bases[t].z * 2.4]); }
    if (st.type === 'range') this.range();
  }
  range() { this.targets = []; for (const d of [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]) for (let k = 0; k < 2; k++) { const z = this.bases[0].z - d, x = (k ? 1 : -1) * (4 + d * .022) + (d / 100 % 3 - 1) * 5, y = this.heightAt(x, z); this.targets.push({ x, y: y + 1.35, z, d, k: 1 + d / 1400, r: .225 * (1 + d / 1400), kind: k ? 'ipsc' : 'plate', a: 0, v: 0 }); this.pads.push({ x, z, r: 3.2, name: 'target' }); } }
  computeNormals() { const h = this.h, n = this.nrm = new Int16Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, a = h[j * N + Math.max(0, i - 1)], b = h[j * N + Math.min(N - 1, i + 1)], c = h[Math.max(0, j - 1) * N + i], d = h[Math.min(N - 1, j + 1) * N + i], x = a - b, z = c - d, y = 2 * CELL, l = 32767 / Math.hypot(x, y, z); n[k * 4] = x * l; n[k * 4 + 1] = y * l; n[k * 4 + 2] = z * l; } }
  slope(x, z) { const i = clamp(Math.round((x + HALF) / CELL), 0, N - 1), j = clamp(Math.round((z + HALF) / CELL), 0, N - 1); return 1 - this.nrm[(j * N + i) * 4 + 1] / 32767; }
  plant() { // every cell draws from its own seed, so two devices agree even if their terrain differs in the last decimals
    const B = this.B, D = this.D, nz = this.nz, step = 11.5, far = p => p.name !== 'spot' && p.name !== 'pole', key = hash(this.st.seed + 'plant'), at = i => new Rng((key ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0); let id = 0;
    for (let z = -HALF + 14; z < HALF - 14; z += step) for (let x = -HALF + 14; x < HALF - 14; x += step) {
      const r = at(id++), X = x + r.r(-5, 5), Z = z + r.r(-5, 5), y = this.heightAt(X, Z), sl = this.slope(X, Z); const u = Math.abs(Z) < D / 2 + 14, cor = u ? ss(60, 175, Math.abs(X)) : Math.abs(Z) < D / 2 + 70 ? .35 + .65 * ss(50, 130, Math.abs(X)) : 1; let p = B.dens * (.45 + 1.1 * ss(-.35, .55, nz.fbm(X / 150 + 40, Z / 150, 3))) * lerp(.035, 1, cor); if (r.f() > p || sl > .26 || y < this.water + .9) continue;
      if (this.pads.some(q => far(q) && Math.hypot(q.x - X, q.z - Z) < q.r + 3.4)) continue; if (Math.abs(X) < 95 && Math.abs(Z - Math.sign(Z) * D / 2) < 30 && r.chance(.7)) continue;
      this.trees.push({ t: r.w(B.trees), x: X, y: y - .1, z: Z, s: r.r(.78, 1.28), a: r.r(0, 6.28) });
    }
    for (let k = 0; k < 2600; k++) { const r = at(1e6 + k), X = r.r(-230, 230) * (k & 1 ? 1 : 1.8), Z = r.r(-D / 2 - 120, D / 2 + 120), y = this.heightAt(X, Z); if (y < this.water + .25 || this.slope(X, Z) > .3 || r.f() > .35 + .8 * ss(-.2, .5, nz(X / 40, Z / 40)) || r.f() > (B.dens < .2 ? .45 : .9)) continue; if (this.pads.some(q => far(q) && Math.hypot(q.x - X, q.z - Z) < q.r + .8)) continue; const t = r.w(B.under); if (Math.abs(Z) > D / 2 - 40 && Math.abs(X) < 100 && (t === 'bushb' || t === 'bush') && r.chance(.75)) continue; this.under.push({ t, x: X, y: y - .04, z: Z, s: r.r(.65, 1.3), a: r.r(0, 6.28) }); }
    const rs = B.mesa || B.karst || B.snow ? 520 : 300; for (let k = 0; k < rs; k++) { const r = at(2e6 + k), X = r.r(-420, 420), Z = r.r(-D / 2 - 160, D / 2 + 160), sl = this.slope(X, Z), y = this.heightAt(X, Z); if (r.f() > .10 + sl * 4 || y < this.water - 1 || this.pads.some(q => Math.hypot(q.x - X, q.z - Z) < q.r + 2.5)) continue; const s = r.r(.35, 1.2); this.props.push({ name: r.pick(['rock0', 'rock2', 'rock1']), x: X, y: y - .15 * s, z: Z, yaw: r.r(0, 6.28), s, team: -1, r: 1.4 * s, deco: 1, id: this.props.length }); const q = this.props.at(-1), c = this.models.props.extra[q.name].col[0]; this.boxes.push({ x: X, y: q.y + c[1] * s, z: Z, hx: c[3] * s, hy: c[4] * s, hz: c[5] * s, c: Math.cos(q.yaw), s: Math.sin(q.yaw), mat: 'r', p: q }); }
    for (const t of this.trees) { const T = this.models.trees.extra[t.t]; if (!T.r) continue; const w = T.r * t.s * .85; this.boxes.push({ x: t.x, y: t.y + T.h * t.s * .32, z: t.z, hx: w, hy: T.h * t.s * .34, hz: w, c: 1, s: 0, mat: 'w', tree: t }); }
  }
  grid() { this.G = 16; this.gn = S / this.G; this.cells = Array.from({ length: this.gn * this.gn }, () => []); for (const b of this.boxes) { const R = Math.hypot(b.hx, b.hz); b.R = R; const f = v => clamp(Math.floor((v + HALF) / this.G), 0, this.gn - 1); for (let j = f(b.z - R); j <= f(b.z + R); j++) for (let i = f(b.x - R); i <= f(b.x + R); i++) this.cells[j * this.gn + i].push(b); } }
  /** ground posts joined by straight walks that clear every obstacle */
  links() { for (const L of this.posts) for (const a of L) { a.links = []; if (!a.ground) continue; for (const b of L) { if (b === a || !b.ground) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d > 75 || d < 2) continue; let ok = true; for (let u = 0; u <= 1 && ok; u += .7 / d) { const x = lerp(a.x, b.x, u), z = lerp(a.z, b.z, u); if (this.blocked(x, this.heightAt(x, z), z, .32, 1.5) || this.slope(x, z) > .32) ok = u < .8 / d || u > 1 - .8 / d; } if (ok) a.links.push([b, d]); } } }
  /** how much of the other side each post can see: keeps fights where both can shoot */
  exposure() { const E = { stand: 1.58, crouch: 1.08, prone: .36 }; for (const L of this.posts) for (const p of L) p.see = 0; const [A, B] = this.posts; for (const a of A) for (const b of B) if (this.sight(a.x, a.y + E[a.stance], a.z, b.x, b.y + E[b.stance], b.z)) { a.see += 1 / B.length; b.see += 1 / A.length; } }
  /** for every post: how to see out while showing as little as possible, and where to sit unseen */
  conceal() {
    const E = { stand: 1.58, crouch: 1.08, prone: .36 }; for (let t = 0; t < 2; t++) {
      const F = this.posts[1 - t], eye = q => [q.x, q.y + E[q.stance], q.z]; for (const p of this.posts[t]) {
        const V = []; for (let i = 0, n = Math.max(1, F.length / 16); i < F.length && V.length < 12; i += n) { const q = eye(F[Math.floor(i)]); if (this.sight(p.x, p.y + E[p.stance], p.z, ...q)) V.push(q); } const cnt = (x, y, z) => V.reduce((c, q) => c + (this.sight(x, y, z, ...q) ? 1 : 0), 0), N = V.length, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = p.tx ?? Math.cos(p.yaw), rz = p.tz ?? -Math.sin(p.yaw), k = p.kind, room = k === 'win' || k === 'bunker', free = (x, z) => !this.blocked(x, p.y + .02, z, .27, 1.5) && Math.abs(this.floor(x, p.y + .3, z, .5) - p.y) < .22;
        if (N && !room && k !== 'corner' && p.stance === 'stand' && cnt(p.x, p.y + 1.08, p.z) >= N * .6) p.stance = 'crouch';
        if (room) { p.hs = 1.35; if (N) for (const o of [1.5, 1.15, .8, .45]) { const x = p.x - fx * o, z = p.z - fz * o; if (free(x, z) && cnt(x, p.y + E[p.stance], z) >= N * .6) { p.x = x; p.z = z; break; } } for (const o of [1.35, -1.35, 1.1, -1.1, .85, -.85]) { const x = p.x + rx * o, z = p.z + rz * o; if (free(x, z) && !cnt(x, p.y + .95, z)) { p.hd = { x, z }; break; } } if (!p.hd) p.hs = 1.75; }
        else if (k === 'corner') { p.hs = 1.3; for (const u of [.5, .6, .7, .8, .9]) { const x = lerp(p.cv.x, p.x, u), z = lerp(p.cv.z, p.z, u), c1 = cnt(x, p.y + 1.08, z), c0 = cnt(x, p.y + 1.58, z); p.bs = c1 >= N * .5 ? 1 : 0; if (Math.max(c0, c1) >= Math.max(1, N * .5)) { p.alts = [{ x, z }]; break; } } } else if (k === 'open') p.hs = 1; else p.hs = p.stance === 'prone' ? 2 : N && cnt(p.x, p.y + .62, p.z) > N * .34 ? 2 : 1.7;
        if (N && !room && k !== 'corner' && p.hs === 2 && cnt(p.x, p.y + .36, p.z) > N * .3) { let b = null, bc = N * .3; for (const d of [1.1, 1.9, 2.8, 3.8]) for (const [a, c] of [[-1, 0], [-1, .7], [-1, -.7], [0, 1], [0, -1]]) { const x = p.x + (fx * a + Math.cos(p.yaw) * c) * d, z = p.z + (fz * a - Math.sin(p.yaw) * c) * d; if (!p.ground && !free(x, z)) continue; const y = p.ground ? this.heightAt(x, z) : p.y; if (p.ground && this.blocked(x, y, z, .3, .8)) continue; const q = V.reduce((n, e) => n + (this.sight(x, y + .36, z, ...e) ? 1 : 0), 0); if (q < bc) { bc = q; b = { x, z }; } if (!q) break; } if (b) p.hd = b; }
        { const q = p.hd || p.cv || p, h = p.hs >= 2 ? .36 : p.hs > 1.5 ? .62 : p.hs > 1.2 ? .95 : 1.1; p.hid = N ? cnt(q.x, p.y + h, q.z) / N : 0; }
        if (N && !room && k !== 'corner') { p.alts = []; for (const o of [.55, -.55, 1.1, -1.1, 1.8, -1.8]) { const x = p.x + rx * o, z = p.z + rz * o; if (p.ground && Math.abs(o) > 1.2) continue; if (free(x, z) && cnt(x, p.y + E[p.stance], z) >= Math.max(1, N * .5)) p.alts.push({ x, z }); } }
      }
    }
  }
  blocked(x, y, z, r, h, step = .45) { const c = this.cells[clamp(Math.floor((z + HALF) / 16), 0, this.gn - 1) * this.gn + clamp(Math.floor((x + HALF) / 16), 0, this.gn - 1)]; for (const b of c) { if (b.dead || b.y + b.hy < y + step || b.y - b.hy > y + h) continue; const dx = x - b.x, dz = z - b.z, u = Math.abs(dx * b.c - dz * b.s) - b.hx, v = Math.abs(dx * b.s + dz * b.c) - b.hz; if (u < r && v < r && (u < 0 || v < 0 || u * u + v * v < r * r)) return b; } return null; }
  /** highest floor at or below y+step */
  floor(x, y, z, step = .5) { let f = this.heightAt(x, z); const c = this.cells[clamp(Math.floor((z + HALF) / 16), 0, this.gn - 1) * this.gn + clamp(Math.floor((x + HALF) / 16), 0, this.gn - 1)]; for (const b of c) { const t = b.y + b.hy; if (b.dead || b.tree || t > y + step || t <= f) continue; const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) < b.hx + .12 && Math.abs(dx * b.s + dz * b.c) < b.hz + .12) f = t; } return f; }
  rayBox(b, ox, oy, oz, dx, dy, dz, max, H) {
    const px = ox - b.x, py = oy - b.y, pz = oz - b.z, lx = px * b.c - pz * b.s, lz = px * b.s + pz * b.c, ex = dx * b.c - dz * b.s, ez = dx * b.s + dz * b.c; let t0 = 0, t1 = max, ax = -1, sg = 0;
    for (const [p, d, h, k] of [[lx, ex, b.hx, 0], [py, dy, b.hy, 1], [lz, ez, b.hz, 2]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) return false; continue; } let a = (-h - p) / d, c = (h - p) / d, s = -1; if (a > c) { [a, c] = [c, a]; s = 1; } if (a > t0) { t0 = a; ax = k; sg = s; } if (c < t1) t1 = c; if (t0 > t1) return false; }
    if (H) { H.t = t0; H.out = t1; H.box = b; H.nx = ax === 0 ? sg * b.c : ax === 2 ? sg * b.s : 0; H.nz = ax === 0 ? -sg * b.s : ax === 2 ? sg * b.c : 0; H.ny = ax === 1 ? sg : 0; if (ax < 0) { H.nx = -dx; H.ny = -dy; H.nz = -dz; } } return true;
  }
  /** nearest hit along a ray against ground and boxes */
  ray(ox, oy, oz, dx, dy, dz, max, o = {}) {
    let best = max, hit = null; const H = {}; const g = this.gn, G = 16; let i = Math.floor((ox + HALF) / G), j = Math.floor((oz + HALF) / G); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, tdx = Math.abs(G / (dx || 1e-12)), tdz = Math.abs(G / (dz || 1e-12)); let tx = ((i + (dx > 0 ? 1 : 0)) * G - HALF - ox) / (dx || 1e-12), tz = ((j + (dz > 0 ? 1 : 0)) * G - HALF - oz) / (dz || 1e-12), t = 0;
    if (!o.noBoxes) for (let n = 0; n < 260 && t < best; n++) { if (i >= 0 && j >= 0 && i < g && j < g) for (const b of this.cells[j * g + i]) { if (b.dead || b === o.skip || (o.soft && (b.mat === 'f'))) continue; if (this.rayBox(b, ox, oy, oz, dx, dy, dz, best, H) && H.t < best) { best = H.t; hit = { ...H, type: 'box', mat: b.mat }; } } if (tx < tz) { t = tx; tx += tdx; i += si; } else { t = tz; tz += tdz; j += sj; } }
    let a = 0, st = o.fine ? 1 : 2.5, pd = oy - this.heightAt(ox, oz); if (pd >= -.3) while (a < best) { const b = Math.min(best, a + Math.max(st, (pd - 1) * .55)); const d = oy + dy * b - this.heightAt(ox + dx * b, oz + dz * b); if (d < 0) { let lo = a, hi = b; for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; oy + dy * m - this.heightAt(ox + dx * m, oz + dz * m) < 0 ? hi = m : lo = m; } const n = this.normalAt(ox + dx * hi, oz + dz * hi); return { t: hi, type: oy + dy * hi < this.water + .05 ? 'water' : 'ground', mat: 'g', nx: n.x, ny: n.y, nz: n.z }; } a = b; pd = d; }
    if (this.water > -1e3 && dy < 0) { const w = (this.water - oy) / dy; if (w > 0 && w < best) return { t: w, type: 'water', mat: 'h', nx: 0, ny: 1, nz: 0 }; }
    return hit;
  }
  sight(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz); return !this.ray(ax, ay, az, dx / l, dy / l, dz / l, l - .4); }
  pen(b, L) { return PEN[b.mat] * (b.mat === 'c' || b.mat === 'r' ? 1 : clamp(L / .3, .3, 3)); }
  bake() {
    const M = this.BM = 512, d = this.bakeData = new Uint8Array(M * M * 4), T = this.T, st = this.st, az = this.sunAz = (this.rng.r(20, 75) * (this.rng.chance(.5) ? 1 : -1) + (this.rng.chance(.3) ? 180 : 0)) * Math.PI / 180, el = T.el * Math.PI / 180; this.sun = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    let lo = 1e9, hi = -1e9; for (const v of this.h) { if (v < lo) lo = v; if (v > hi) hi = v; } this.minY = lo - 2; this.rangeY = hi - lo + 60; const q = S / M, sx = Math.sin(az), sz = Math.cos(az), te = Math.tan(el), H = (x, z) => x < -HALF || z < -HALF || x > HALF || z > HALF ? -1e3 : this.heightAt(x, z);
    const dirs = [...Array(8)].map((_, i) => [Math.cos(i * .785), Math.sin(i * .785)]);
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = (i + .5) * q - HALF, z = (j + .5) * q - HALF, h0 = this.heightAt(x, z); let sh = -1e3; for (let t = 5; t < 420; t *= 1.13) { const v = H(x + sx * t, z + sz * t) - t * te; if (v > sh) sh = v; } let ao = 0; for (const [a, b] of dirs) { let m = 0; for (const t of [5, 13, 32]) { const s = (H(x + a * t, z + b * t) - h0) / t; if (s > m) m = s; } ao += m / Math.sqrt(1 + m * m); } const k = (j * M + i) * 4; d[k] = clamp((sh - this.minY) / this.rangeY) * 255; d[k + 1] = 255; d[k + 2] = clamp(1 - ao / 8 * 1.15) * 255; d[k + 3] = 255; }
    // shadows of props and trees plus worn earth, painted once
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = M; return c.getContext('2d', { willReadFrequently: true }); }, a = mk(), g = mk(), W = v => (v + HALF) / q, L = Math.min(9, 1 / te); a.fillStyle = g.fillStyle = '#fff'; a.fillRect(0, 0, M, M); g.fillRect(0, 0, M, M);
    const blob = (x, z, rad, len, al) => { a.save(); a.translate(W(x - sx * len / 2), W(z - sz * len / 2)); a.rotate(Math.atan2(-sz, -sx)); a.globalAlpha = al; a.fillStyle = '#000'; a.filter = 'none'; const R = rad / q, l = R + len / 2 / q; for (let e = 1; e > .3; e -= .23) { a.globalAlpha = al * .38; a.beginPath(); a.ellipse(0, 0, l * e + .3, R * e + .3, 0, 0, 7); a.fill(); } a.restore(); };
    for (const t of this.trees) { const T = this.models.trees.extra[t.t], c = T.crown, y = c[0] * t.s, cx = t.x - sx * y * L, cz = t.z - sz * y * L; blob(cx, cz, c[1] * t.s, c[2] * t.s * Math.min(L, 4), .8); } for (const p of this.props) if (!p.deco && p.name !== 'pole' && p.name !== 'mast') blob(p.x, p.z, p.r * .72, Math.min(16, p.r * .9 * L), .85);
    g.lineCap = 'round'; g.strokeStyle = '#000'; for (const p of this.paths) { g.globalAlpha = .55; g.lineWidth = 3.4 / q; g.beginPath(); g.moveTo(W(p[0]), W(p[1])); g.quadraticCurveTo(W((p[0] + p[2]) / 2 + 6), W((p[1] + p[3]) / 2 - 5), W(p[2]), W(p[3])); g.stroke(); } g.fillStyle = '#000'; for (const p of this.pads) { if (p.name === 'spot' || p.name === 'pole') continue; g.globalAlpha = p.name.startsWith('rock') ? .25 : .72; g.beginPath(); g.arc(W(p.x), W(p.z), (p.r + 1.4) / q, 0, 7); g.fill(); }
    const ia = a.getImageData(0, 0, M, M).data, ig = g.getImageData(0, 0, M, M).data; for (let k = 0; k < d.length; k += 4) { d[k + 1] = ia[k]; d[k + 3] = ig[k]; }
  }
  coverAt(x, z) { const M = this.BM, i = clamp(Math.floor((x + HALF) / S * M), 0, M - 1), j = clamp(Math.floor((z + HALF) / S * M), 0, M - 1); return this.bakeData[(j * M + i) * 4 + 3] / 255 * (1 - ss(.10, .2, this.slope(x, z))); }
}
