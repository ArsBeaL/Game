// Bots: they stay out of sight, look out for a few seconds at a time, fire once, drop and turn up somewhere else.
import * as THREE from 'three';
import { RIFLES, AMMO } from './data.js';
import { clamp, lerp } from './rng.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), EYE = [1.60, 1.08, .36], a1 = V(), a2 = V(), a3 = V(), gs = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random()), rr = (a, b) => a + Math.random() * (b - a);
let ID = 1;
export class Bot {
  constructor(g, o) {
    this.g = g; this.id = o.id || 'b' + ID++; this.team = o.team; this.skill = o.skill; this.role = o.role || ''; this.name = o.name || ''; this.post = o.post; this.rifle = RIFLES.find(r => r.id === o.rifle); this.am = AMMO[this.rifle.ammo]; this.hp = 100; this.mode = 'idle'; this.t = rr(0, 3); this.spot = 0; this.tgt = null; this.shots = 0; this.next = rr(0, .3); this.sup = 0; this.kills = 0; this.deaths = 0; this.vx = this.vz = 0; this.glint = 0; this.remote = !!o.remote; const p = this.post;
    if (p) p.busy = this; const q = p.hd || p.cv || p; this.s = g.army.add({ x: q.x, y: p.y, z: q.z, yaw: p.yaw, team: o.team, rifleId: o.rifle, scopeId: o.scope, variant: o.variant, stance: this.hideStance(p), aim: 0, gy: (x, z) => this.onFloor ? this.s.y : g.w.heightAt(x, z) }); this.s.st = this.s.stance; this.s.bot = this; this.onFloor = !p.ground; this.ph = 'down'; this.pt = rr(.5, 13); this.pk = p; this.lk = p.yaw; this.s.pose(.001);
  }
  get dead() { return this.s.dead; } get x() { return this.s.x; } get y() { return this.s.y; } get z() { return this.s.z; }
  /** alert bots plan the next look; the older name is kept for the mission rules */
  get hide() { return this.ph === 'down' ? Math.max(0, this.pt) : 0; } set hide(v) { if (v > 0) this.drop(1, v); }
  idleStance(p) { return p.bs != null ? p.bs : p.stance === 'prone' ? 2 : p.stance === 'crouch' ? 1 : 0; }
  hideStance(p) { return p.hs ?? (p.stance === 'prone' ? 2 : 1.7); }
  headPos(o = V()) { return this.s.dead ? o.copy(this.s.J.hips) : o.copy(this.s.head); }
  chestPos(o = V()) { return o.copy(this.s.J.chest); }
  eyePos(o = V()) { const s = this.s, i = Math.min(1, Math.floor(s.st)), f = s.st - i; return o.set(s.x - Math.sin(s.yaw) * .16, s.y + lerp(EYE[i], EYE[i + 1], f), s.z - Math.cos(s.yaw) * .16); }
  /** how easily another pair of eyes picks this one out */
  visibility() { const s = this.s, p = this.post, k = p?.kind; return [.80, .44, .20][Math.min(2, Math.round(s.stance))] * (k === 'win' || k === 'bunker' ? .60 : k === 'grass' ? .55 : 1) * (1 + Math.min(1.6, s.speed * .55)) * (this.fired > 0 ? 3.2 : 1); }
  alert(from, k = 1) {
    if (this.dead) return; if (this.mode === 'idle') { this.mode = 'fight'; if (this.ph === 'up' && !this.go && Math.random() < .7) this.drop(1, rr(1.2, 5)); else if (this.ph === 'down') this.pt = Math.min(this.pt, rr(1, 6)); } this.g.alerted[this.team] = 1; if (from) this.lastSeen = from.clone(); this.spot = Math.max(this.spot, .22 * k);
  }
  suppress(d) { this.sup = Math.min(1.5, this.sup + clamp(1.3 - d / 4, .1, 1)); this.alert(); if (!this.go && this.ph === 'up' && Math.random() < (d < 2.2 ? .95 : .6)) { this.drop(1.2); this.burnt = 1; } }
  drop(k = 1, t) { if (this.role === 'rush' && !this.cover) return; this.ph = 'down'; this.pt = t ?? (this.mode === 'idle' ? rr(6, 14) : rr(4, 9.5)) * k * (1.2 - this.skill * .45); this.glint = 0; }
  rise() { const p = this.post, F = this.mode !== 'idle'; this.ph = 'up'; this.pt = F ? rr(4.8, 8.6) : rr(5.5, 10); this.up0 = 0; this.settle = 0; this.pk = p.alts?.length && (p.cv || Math.random() < .65) ? p.alts[Math.random() * p.alts.length | 0] : p; this.lk = this.lookOut(); this.lt = rr(.8, 1.8); }
  /** a direction worth watching: the last place something moved, else somewhere across the line */
  lookOut() { const p = this.post, l = this.lastSeen; if (l && Math.random() < .7) return Math.atan2(-(l.x - this.x), -(l.z - this.z)) + rr(-.05, .05); return p.yaw + rr(-.42, .42); }
  // ------------------------------------------------------------------------------------------ changing position
  take(n, l, v) { if (this.post) this.post.busy = null; this.post = n; n.busy = this; this.burnt = 0; this.shots = 0; this.settle = 0; this.go = { x: n.hd?.x ?? n.cv?.x ?? n.x, z: n.hd?.z ?? n.cv?.z ?? n.z, v, path: l?.[2] ? l[2].map(q => ({ ...q })) : null }; this.ph = 'down'; this.pt = rr(1.5, 5); }
  move(v) { const F = this.mode !== 'idle'; let L = (this.post.links || []).filter(l => !l[0].busy); if (F) { const q = L.filter(l => l[0].see > .16); if (q.length) L = q; } if (!L.length) return false; const near = L.filter(l => l[1] < 34); if (near.length && Math.random() < .75) L = near; const l = L[Math.random() * L.length | 0]; this.take(l[0], l, v ?? (F ? (this.sup > .4 ? 4.2 : 2.7) : 1.15)); return true; }
  /** nobody in sight for long: creep to a post that overlooks the other side */
  seek() {
    const W = this.g.w, T = this.g.targetsFor(this.team), t = T.find(e => e.isPlayer && Math.random() < .6) || T[Math.random() * T.length | 0], L0 = (this.post.links || []).filter(l => !l[0].busy); if (!t || !L0.length) return; const h = t.headPos(V()), S = q => W.sight(q.x, q.y + EYE[this.idleStance(q)], q.z, h.x, h.y, h.z);
    let L = L0.filter(l => l[1] < 130 && S(l[0])); if (!L.length) { const N = new Set(); for (const q of W.posts[this.team]) if (!q.busy && N.size < 60 && S(q)) N.add(q); L = L0.filter(l => (l[0].links || []).some(k => N.has(k[0]))); this.blind = 10; } if (!L.length) L = [...L0].sort((p, q) => q[0].see - p[0].see).slice(0, 6);
    L.sort((p, q) => p[1] - q[1]); const l = L[Math.random() * Math.min(3, L.length) | 0]; this.take(l[0], l, this.sup > .4 ? 3.6 : 2.2);
  }
  walk(dt) {
    const s = this.s, g = this.go, W = this.g.w; if (this.inT > 0) { if ((this.inT -= dt) <= 0) { const q = this.inTo; s.x = q.x; s.y = q.y; s.z = q.z; s.visible = true; this.inside = false; s.st = s.stance = this.hideStance(this.post); this.onFloor = true; } return; }
    const n = g.path?.[0], tx = n ? n.x : g.x, tz = n ? n.z : g.z, dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz); g.t = (g.t || 0) + dt;
    if (d < .35 || g.t > (g.path ? 120 : 45)) { if (n && g.t <= 120) { g.path.shift(); if (n.door) { this.inside = true; s.visible = false; this.inT = n.door; this.inTo = n.to; s.speed = 0; } return; } if (g.t > 45 && !this.role) { const p = this.post, q = p.hd || p.cv || p; if (!p.ground) { s.x = q.x; s.z = q.z; s.y = p.y; } } this.go = null; s.speed = 0; this.vx = this.vz = 0; this.onFloor = !this.post.ground; if (g.done) g.done(); return; }
    const yaw = Math.atan2(-dx, -dz), high = s.y > W.heightAt(s.x, s.z) + .4; let best = yaw; if (!n) for (const o of [0, .5, -.5, 1.0, -1.0, 1.6, -1.6]) { const y = yaw + o, qx = s.x - Math.sin(y) * .9, qz = s.z - Math.cos(y) * .9; if (d < 1.4 || !W.blocked(qx, high ? s.y : W.heightAt(qx, qz), qz, .30, 1.6)) { best = y; break; } }
    let e = best - s.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); s.yaw += clamp(e, -dt * 7, dt * 7); const sp = g.v * (n && high ? .8 : 1) * (Math.abs(e) > 1 ? .4 : 1) * (1 - clamp(W.slope(s.x, s.z) * 1.2, 0, .5)); s.speed = sp; this.vx = -Math.sin(s.yaw) * sp; this.vz = -Math.cos(s.yaw) * sp; if (n) { const k = Math.min(1, sp * dt / d); s.x += dx * k; s.z += dz * k; } else { s.x += this.vx * dt; s.z += this.vz * dt; } s.y = W.floor(s.x, s.y + .3, s.z, .6); s.rate = 2.6; s.stance = this.role === 'hvt' && this.mode === 'idle' ? 0 : n && high ? .25 : sp > 3.6 ? .15 : .78; s.aim = 0; s.aimDir.set(-Math.sin(s.yaw), -.02, -Math.cos(s.yaw)); this.onFloor = high || !!n;
  }
  /** shuffle a step or two behind cover, or out to where the rifle can see */
  slide(q, dt, v) { const s = this.s, dx = q.x - s.x, dz = q.z - s.z, l = Math.hypot(dx, dz); if (l < .03) { s.speed = 0; return true; } const k = Math.min(1, dt * v / l); s.x += dx * k; s.z += dz * k; s.speed = l > .2 ? Math.min(1.1, v) : 0; return l < .16; }
  // ------------------------------------------------------------------------------------------ seeing
  think(dt) {
    const g = this.g, al = this.mode !== 'idle', T0 = this.tgt; this.sees = false; if (T0 && (T0.dead || T0.inside)) { this.tgt = null; this.spot = Math.min(this.spot, .2); }
    if (this.inside || (this.ph === 'down' && !this.go && this.hideStance(this.post) < 2) || this.go) { this.spot = Math.max(0, this.spot - dt * (this.go ? .16 : .05)); return; }
    const me = this.eyePos(a1); let best = null, bs = 0; const cand = g.targetsFor(this.team); if (!cand.length) { this.tgt = null; return; }
    let any = 0; const pick = () => cand[Math.random() * cand.length | 0], list = this.tgt ? [this.tgt, pick(), pick()] : [pick(), pick(), pick()];
    for (const e of new Set(list)) {
      if (!e || e.dead) continue; const h = e.headPos(a2), d = me.distanceTo(h); let hx = h.x, hz = h.z; const see = g.w.sight(me.x, me.y, me.z, h.x, h.y, h.z) || (e.chestPos && g.w.sight(me.x, me.y, me.z, ...e.chestPos(a3).toArray())); if (!see) { if (e === this.tgt) this.spot -= dt * .07; continue; } any = 1; if (e === this.tgt) this.sees = true;
      const ang = Math.atan2(-(hx - me.x), -(hz - me.z)) - this.s.yaw, off = Math.abs(Math.atan2(Math.sin(ang), Math.cos(ang))), eye = off < .30 ? 1 : off < .75 ? .55 : .2, vis = e.visibility ? e.visibility() : 1, r = (.16 + this.skill * .75) * clamp(250 / d, .25, 2.2) * vis * eye * (al ? 1 : .5) * g.sightK * (e.isPlayer ? 1.15 : g.eyeK || 2.6);
      if (e === this.tgt) { this.spot = Math.min(1.5, this.spot + r * dt); this.lastSeen = h.clone(); } else { const sc = r * (e.isPlayer ? g.playerBias : 1) * rr(.6, 1.4); if (sc > bs) { bs = sc; best = e; } }
    }
    if ((!this.tgt || this.spot <= 0 || (this.spot < .5 && Math.random() < .3)) && best) { if (best.isPlayer && g.onPlayer >= g.maxOnPlayer && !g.pickPlayer(this)) return; this.tgt = best; this.sees = true; this.spot = clamp(bs * dt * 2 + (al ? .12 : 0), .02, .9); }
    if (this.spot >= 1 && !al) { this.mode = 'fight'; g.alerted[this.team] = 1; } this.blind = any ? 0 : (this.blind || 0) + dt;
  }
  // ------------------------------------------------------------------------------------------ each frame
  update(dt) {
    const s = this.s, g = this.g; this.fired = Math.max(0, (this.fired || 0) - dt); this.glint = 0; if (this.dead || this.remote) { s.pose(dt); return; } this.sup = Math.max(0, this.sup - dt * .3); this.next -= dt; if (this.next < 0) { const st = rr(.26, .38); this.next = st; this.think(st); } this.t -= dt; s.rate = 2.6;
    if (this.go) this.walk(dt); else if (this.role === 'hvt' && this.mode === 'idle') this.stroll(dt); else this.lurk(dt);
    if (s.bolt > 0) s.bolt = Math.max(0, s.bolt - dt / .9); if (!this.inside) s.pose(dt);
  }
  /** the officer has things to do and does not hide until the shooting starts */
  stroll(dt) { const s = this.s, p = this.post; s.stance = 0; s.speed = 0; s.aim = 0; if (this.t < 0) { this.t = rr(3, 8); this.lk = p.yaw + rr(-1.2, 1.2); if (Math.random() < .6) this.move(1.35); } this.turn(this.lk, dt * .9); s.aimDir.set(-Math.sin(s.yaw), -.05, -Math.cos(s.yaw)); }
  lurk(dt) {
    const s = this.s, p = this.post, g = this.g, F = this.mode !== 'idle', stay = this.role === 'hold' || this.role === 'rush'; this.pt -= dt;
    if (this.ph === 'down') {
      const at = this.slide(p.hd || p.cv || p, dt, 1.9); s.rate = 3.4; s.stance = this.role === 'rush' && !this.cover ? 1 : this.hideStance(p); s.aim = s.stance > 1.9 ? .8 : .3; if (at) this.turn(p.yaw, dt * .8); s.aimDir.set(-Math.sin(s.yaw), -.06, -Math.cos(s.yaw)); this.settle = 0;
      if (this.pt < 0 && this.sup < .75) { if (!stay && p.links?.length && Math.random() < (this.burnt ? .8 : this.shots ? .5 : F ? .07 : this.patrol ? .45 : .03) && this.move()) return; if ((this.blind || 0) > 14 && F && !stay) { this.blind = 0; this.seek(); if (this.go) return; } this.shots = 0; this.burnt = 0; this.rise(); } return;
    }
    // up: ease out, glass slowly, fire only at something seen for certain
    const T = this.tgt && !this.tgt.dead ? this.tgt : null, sure = T && this.spot > .45; this.up0 += dt; s.rate = F ? 1.5 : .85; const at = this.slide(this.pk, dt, F ? 1.5 : .8); s.stance = this.role === 'rush' && !this.cover ? 1 : this.idleStance(p); s.aim = 1;
    if (sure) { const look = this.sees ? T.headPos(a2) : this.lastSeen || T.headPos(a2); this.turn(Math.atan2(-(look.x - s.x), -(look.z - s.z)), dt * 2.4); a1.set(s.x, s.y + EYE[Math.round(s.stance)], s.z); a3.subVectors(look, a1).normalize(); s.aimDir.lerp(a3, Math.min(1, dt * 4)).normalize(); }
    else { this.lt -= dt; if (this.lt < 0) { this.lt = rr(.9, 2.2); this.lk = this.lookOut(); } this.turn(this.lk, dt * .42); const b = g.w.bases[1 - this.team], y = Math.atan2(b.y + 1 - s.y - 1, Math.hypot(b.x - s.x, b.z - s.z)); a3.set(-Math.sin(s.yaw) * Math.cos(y), Math.sin(y), -Math.cos(s.yaw) * Math.cos(y)); s.aimDir.lerp(a3, Math.min(1, dt * 3)).normalize(); }
    if (sure && this.spot > .7 && T.isPlayer && this.sees) this.glint = clamp((this.settle || 0) * 1.2); else if (g.mode !== 'real' && this.team !== g.p.team && Math.sin(g.time * 1.3 + this.t0()) > .955) { const q = g.p, y = Math.atan2(-(q.x - s.x), -(q.z - s.z)) - s.yaw; if (Math.abs(Math.atan2(Math.sin(y), Math.cos(y))) < .30) this.glint = .42; }
    if (sure) { this.settle = Math.min(1, (this.settle || 0) + dt / lerp(3.2, 1.3, this.skill)); if (this.pt < 1.2) this.pt = Math.min(1.2, this.pt + dt * .7); if (at && this.sees && this.settle >= 1 && this.t < 0 && this.spot > .8 && Math.abs(s.st - s.stance) < .12) { { const h = T.headPos(a2); this.shoot(T, Math.hypot(h.x - s.x, h.z - s.z)); } this.settle = .3; this.shots++; this.t = this.rifle.cycle + lerp(2.4, .8, this.skill) * rr(.6, 1.5); if (!(this.role === 'rush' && !this.cover)) this.pt = Math.random() < .25 ? this.t + .6 : rr(.35, .9); } }
    if (this.up0 > 15) this.pt = -1; if (this.pt < 0) { if (this.role === 'rush' && !this.cover) { this.pt = 2; return; } this.drop(); }
  }
  t0() { return this._t0 ??= Math.random() * 6.28; }
  turn(y, k) { let e = y - this.s.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); this.s.yaw += clamp(e, -k * 1.6, k * 1.6); }
  shoot(T, d) {
    const g = this.g, m = this.s.muzzle, tb = g.table(this.rifle.ammo), r = tb.at(Math.min(d, tb.max)), cp = T.chestPos(V()), e = this.eyePos(a1), open = g.w.sight(e.x, e.y, e.z, cp.x, cp.y, cp.z), aim = !open || Math.random() < .16 + this.skill * .30 ? T.headPos(V()) : cp; aim.x += (T.vx || 0) * r.t * (.4 + .6 * this.skill); aim.z += (T.vz || 0) * r.t * (.4 + .6 * this.skill); const dir = aim.sub(m), dist = dir.length(); dir.normalize(); const w = g.meanWind(m, T.headPos(a2), a3), rx = -dir.z, rz = dir.x, cw = w.x * rx + w.z * rz, k = lerp(.45, .06, this.skill) * gs() * .6; const el = tb.zeroAngle + r.drop / 1000 - tb.sightH / dist, wy = (cw * r.wind * (1 - k) + r.spin) / 1000;
    let err = (lerp(2.5, .34, this.skill) * Math.max(.55, Math.pow(.88, this.shots)) + .10) * (1 + this.sup * .7) * (1 + Math.hypot(T.vx || 0, T.vz || 0) * .22) * (g.botK?.[this.team] || 1); let ex = gs() * err, ey = gs() * err; if (T.isPlayer && !this.graced && this.skill < .62 && g.kind !== 'team') { this.graced = 1; const q = (1.2 + Math.random() * 1.1) / dist * 1000 * (Math.random() < .5 ? -1 : 1); ex = q; ey = Math.abs(ey) * .5 + .4; }
    const up = Math.tan(Math.asin(dir.y) + el + ey / 1000), h = Math.hypot(dir.x, dir.z), yaw = Math.atan2(dir.x, dir.z) + (wy - ex / 1000), v = V(Math.sin(yaw), up, Math.cos(yaw)).normalize(); g.fire({ p: m.clone(), v: v.multiplyScalar(this.am.mv + gs() * 3), am: this.am, owner: this, team: this.team, noise: this.rifle.noise }); this.s.recoil = 1; this.s.bolt = this.rifle.action === 'bolt' ? 1 : 0; this.fired = 1.6; void h;
  }
  hurt(dmg, zone, dir, by) { if (this.dead) return false; this.hp -= dmg; this.s.flinch = 1; this.alert(by?.headPos?.(V())); if (this.hp > 0) { this.sup = 1; this.burnt = 1; this.drop(1.4); return false; } if (this.post) this.post.busy = null; this.s.die(dir, zone, clamp(dmg / 90, .7, 2.2), this.g.w); this.deaths++; return true; }
}
