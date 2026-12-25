// Friends' rooms. Everything travels as presence, so anyone who can open the page can play.
// Shooters decide hits on people, targets decide hits from bots, the host runs the bots and the score.
import * as THREE from 'three';
import { AMMO } from './data.js';
import { clamp } from './rng.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, AK = Object.keys(AMMO), num = (v, d = 0) => Number.isFinite(v) ? v : d;
const LOOK = ['body+vest+band+helmet+pack', 'body+vest+band+boonie+ghillie', 'body+vest+band+boonie', 'body+vest+band+helmet'];
class Avatar { // someone else's soldier, smoothed between updates
  constructor(net, key, team, o) { Object.assign(this, { key, team, net: true, remote: true, kills: 0, deaths: 0, name: '', vx: 0, vz: 0, fired: 0 }, o); this.g = net.game; this.make(); }
  make() { const a = this.g.army; this.s = a.add({ team: this.team, rifleId: this.rifle, scopeId: this.scope || 's12', variant: this.variant, aim: 1, x: this.x || 0, y: this.y || 0, z: this.z || 0 }); this.s.bot = this; this.T = null; }
  get dead() { return this.s.dead; } get isPeer() { return true; }
  headPos(o = V()) { return this.s.dead ? o.copy(this.s.J.hips) : o.copy(this.s.head); } chestPos(o = V()) { return o.copy(this.s.J.chest); }
  visibility() { return [1, .68, .36][Math.round(this.s.stance)] * (this.s.speed > .5 ? 1.5 : 1) * (this.fired > 0 ? 2.4 : 1); }
  state(p, dead) { if (!Array.isArray(p) || p.length < 8) return; p = p.map(v => num(v)); if (dead && !this.s.dead) { this.s.die(this.hitDir || V(0, 0, this.team ? -1 : 1), 'chest', 1, this.g.w); return; } if (!dead && this.s.dead) { this.drop(); this.make(); } this.T = p; if (Math.hypot(p[0] - this.s.x, p[2] - this.s.z) > 6) { this.s.x = p[0]; this.s.y = p[1]; this.s.z = p[2]; } }
  drop() { const L = this.g.army.list; this.s.dispose(); L.splice(L.indexOf(this.s), 1); }
  update(dt) { const s = this.s, p = this.T; this.fired = Math.max(0, this.fired - dt); if (p && !s.dead) { const k = Math.min(1, dt * 11); s.x += (p[0] - s.x) * k; s.y += (p[1] - s.y) * k; s.z += (p[2] - s.z) * k; let e = p[3] - s.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); s.yaw += e * k; s.stance = clamp(p[5], 0, 2); s.aim = p[6] ? 1 : .55; s.speed = clamp(p[7], 0, 6); const c = Math.cos(p[4]); s.aimDir.set(-Math.sin(s.yaw) * c, Math.sin(p[4]), -Math.cos(s.yaw) * c); this.vx = -Math.sin(s.yaw) * s.speed; this.vz = -Math.cos(s.yaw) * s.speed; } s.pose(dt); }
}
export class Net {
  constructor(game, save) { this.game = game; this.save = save; this.on = () => { }; this.phase = 'off'; this.seq = 1; this.room = null; }
  async ready() { if (this.api !== undefined) return !!this.api; if (!window.claude?.use) { try { this.api = (await import('./rtc.js')).rooms; } catch { this.api = undefined; return false; } return true; } try { this.api = await Promise.race([window.claude?.use?.('room') ?? null, new Promise(r => setTimeout(() => r(undefined), 9000))]); } catch { this.api = null; } return !!this.api; }
  async join(code, cfg) {
    if (!await this.ready()) throw new Error('offline'); this.code = String(code).replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 12); const R = this.room = await (this.api.direct ? this.api.join('wl-' + this.code, { create: !!cfg }) : this.api.join('wl-' + this.code)); this.joined = Math.max(Date.now(), ...R.peers().map(p => num(p.presence?.j) + 1)); this.cfg = cfg || null; this.phase = 'lobby'; this.shots = []; this.hits = []; this.logs = []; this.seen = new Map(); this.team = 0; this.fin = null; this.me = '';
    this.set({ v: 1, n: this.save.d.name || 'ผู้เล่น', t: this.team, j: this.joined, ph: 'lobby', c: cfg || null }); this.un = [R.onPeers(() => this.peers(), () => this.leave('หลุดจากห้อง')), R.onConnection(c => { this.up = c; this.on(); })]; this.on();
  }
  set(o) { this.room?.presence(o).catch(() => { }); }
  leave(why) { if (!this.room) return; for (const u of this.un || []) u(); this.room.leave?.(); this.room = null; this.phase = 'off'; this.why = why || ''; this.on(); }
  list() { if (!this.room) return []; return this.room.peers().filter(p => p.kind !== 'agent' && p.presence?.v === 1).sort((a, b) => num(a.presence.j) - num(b.presence.j) || (a.peer < b.peer ? -1 : 1)); }
  count() { const c = [0, 0]; for (const p of this.list()) c[p.presence.t ? 1 : 0]++; return c; }
  setTeam(t) { this.team = t; this.set({ t }); }
  setCfg(c) { this.cfg = { ...this.cfg, ...c }; if (this.host) this.set({ c: this.cfg }); }
  begin() { if (!this.host) return; this.cfg = { ...this.cfg, seed: Math.random().toString(36).slice(2, 9), id: Date.now() }; this.set({ c: this.cfg, ph: 'play', fin: null, sc: [0, 0] }); this.phase = 'play'; this.start(); }
  start() { this.shots = []; this.hits = []; this.logs = []; this.fin = null; this.game.remotes.clear(); this.on('play'); }
  peers() {
    const L = this.list(); this.me = L.find(p => p.sameTab)?.peer || this.me; const h = L[0], was = this.host; this.host = !!h?.sameTab; if (!h) return; if (!this.host && h.presence.c) this.cfg = h.presence.c; if (this.host && !was && was !== undefined) { this.set({ c: this.cfg, ph: this.phase === 'play' ? 'play' : 'lobby' }); if (this.phase === 'play' && this.live) this.takeover(); }
    if (!this.host && h.presence.ph === 'play' && this.cfg?.id && this.cfg.id !== this.playing && this.phase !== 'off') { this.playing = this.cfg.id; this.phase = 'play'; this.start(); } if (!this.host && h.presence.ph === 'lobby' && this.phase === 'play' && !this.live) this.phase = 'lobby';
    if (this.live) this.sync(L); else this.on();
  }
  // ---- while a match runs
  attach() { this.live = true; this.playing = this.cfg.id; this.ids = new Set(); for (const p of this.list()) if (!p.sameTab) this.seen.set(p.peer, this.last(p.presence)); this.tick = 0; }
  last(q) { const m = a => Array.isArray(a) && a.length ? num(a.at(-1)?.[0]) : 0; return { s: m(q.s), h: m(q.h), x: m(q.x) }; }
  detach() { this.live = false; if (this.room) { this.phase = 'lobby'; this.set({ ph: this.host ? 'lobby' : 'lobby', p: null, s: null, h: null, x: null, b: null, sc: null, fin: null }); } }
  sync(L) {
    const g = this.game; if (!g.w || !L) return; const alive = new Set(); for (const p of L) {
      if (p.sameTab) continue; const q = p.presence, k = p.peer; if (q.c?.id && q.c.id !== this.cfg.id && q.ph === 'play') continue; if (Array.isArray(q.p)) { alive.add(k); let a = g.remotes.get(k); const team = q.t ? 1 : 0; if (a && a.team !== team) { a.drop(); g.remotes.delete(k); a = null; } if (!a) { a = new Avatar(this, k, team, { rifle: this.game.models.rifles.anchors[q.r + '@muzzle'] ? q.r : 'shrike', variant: LOOK[k.charCodeAt(0) % 4], x: num(q.p[0]), y: num(q.p[1]), z: num(q.p[2]) }); g.remotes.set(k, a); } a.name = String(q.n || 'ผู้เล่น').slice(0, 16); a.state(q.p, !!q.d); a.kills = num(q.k); a.deaths = num(q.de); }
      const S = this.seen.get(k) || { s: 0, h: 0, x: 0 }; this.seen.set(k, S); for (const s of Array.isArray(q.s) ? q.s : []) if (num(s?.[0]) > S.s) { S.s = s[0]; this.shotIn(s, k); } for (const h of Array.isArray(q.h) ? q.h : []) if (num(h?.[0]) > S.h) { S.h = h[0]; this.hitIn(h, k); } for (const x of Array.isArray(q.x) ? q.x : []) if (num(x?.[0]) > S.x) { S.x = x[0]; this.killIn(x); }
      if (p.peer === L[0].peer) { if (Array.isArray(q.sc)) g.score = [num(q.sc[0]), num(q.sc[1])]; if (Array.isArray(q.fin) && g.state === 'play') { g.score = q.fin.map(v => num(v)); g.finish(g.score[g.p.team] > g.score[1 - g.p.team]); } if (Array.isArray(q.b)) for (const b of q.b.slice(0, 12)) { const id = String(b?.[0]), key = 'b' + id; alive.add(key); let a = g.remotes.get(key); if (!a) { a = new Avatar(this, key, b[9] ? 1 : 0, { rifle: g.models.rifles.anchors[b[11] + '@muzzle'] ? b[11] : 'shrike', variant: LOOK[num(b[0]) % 4 | 0], name: String(b[10]).slice(0, 14), x: num(b[1]), y: num(b[2]), z: num(b[3]), isBot: 1 }); g.remotes.set(key, a); } a.state(b.slice(1, 9), !!b[12]); a.kills = num(b[13]); a.deaths = num(b[14]); } }
    } for (const [k, a] of g.remotes) if (!alive.has(k)) { a.drop(); g.remotes.delete(k); }
  }
  shotIn(s, k) { const g = this.game, am = AMMO[AK[s[7]]], bot = s[9]; if (!am || g.state === 'menu') return; const a = s.slice(1, 7).map(v => num(v)), own = g.remotes.get(bot || k); if (Math.hypot(a[3], a[4], a[5]) > 1500) return; if (own) { own.fired = 1.8; own.s.recoil = 1; own.s.bolt = 1; } g.fire({ p: V(a[0], a[1], a[2]), v: V(a[3], a[4], a[5]), am, owner: own || null, key: bot || k, team: s[10] != null ? (s[10] ? 1 : 0) : own ? own.team : 1 - g.p.team, remote: !bot, noise: num(s[8], 1) }); }
  hitIn(h, k) { const g = this.game, d = clamp(num(h[2]), 0, 900), z = String(h[3]), from = g.remotes.get(k), dir = V(num(h[5]), num(h[6]), num(h[7])); if (h[1] === this.me) { if (g.p.dead) return; const o = from ? from.headPos() : null, m = g.lo.gear.has('armor') && z !== 'head' ? .75 : 1; g.damage((z === 'head' ? Math.min(d, 110) : d * .75) * m, o, from?.name || 'ศัตรู', { owner: from, key: k }); } else if (this.host && typeof h[1] === 'string' && h[1][0] === 'b') { const b = g.bots.find(q => q.id === h[1]); if (b && !b.dead && b.hurt(d, z, dir, from)) g.killed(b, { owner: from, start: from?.headPos() }, z, num(h[4])); } }
  killIn(x) { const g = this.game, nm = k => k === this.me ? 'คุณ' : g.remotes.get(k)?.name || g.bots.find(b => b.id === k)?.name || 'ศัตรู', tm = k => k === this.me ? g.p.team : g.remotes.get(k)?.team ?? g.bots.find(b => b.id === k)?.team ?? 0; const own = x[2] === this.me; g.ev.push({ k: 'kill', a: x[2] ? nm(x[2]) : '', at: x[2] ? tm(x[2]) : 0, b: nm(x[1]), bt: tm(x[1]), head: x[3] === 'head', d: num(x[4]), own }); if (own) g.credit({ wall: 0 }, x[3], num(x[4])); if (this.host) { g.score[1 - tm(x[1])]++; const b = g.bots.find(q => q.id === x[2]); if (b) b.kills++; } }
  shot(p, v, ammo, noise, bot, team) { this.push(this.shots, [this.seq++, r2(p.x), r2(p.y), r2(p.z), r2(v.x), r2(v.y), r2(v.z), AK.indexOf(ammo), r2(noise), bot || 0, team ?? null], 5); }
  hit(w, dmg, zone, dist, d) { w.hitDir = d.clone(); this.push(this.hits, [this.seq++, w.key, Math.round(dmg), zone, Math.round(dist), r2(d.x), r2(d.y), r2(d.z)], 5); }
  log(victim, killer, zone, dist) { if (!this.host && victim !== this.me) return; this.push(this.logs, [this.seq++, victim, killer || '', zone, Math.round(dist || 0)], 5); }
  push(a, e, n) { a.push(e); while (a.length > n) a.shift(); this.dirty = 1; }
  update(dt) { if (!this.live || !this.room) return; this.tick -= dt; if (this.tick > 0) return; this.tick = 1 / 13; const g = this.game, P = g.p, o = { p: [r2(P.x), r2(P.y), r2(P.z), r3(P.yaw), r3(P.pitch), r2(P.st), g.ads > .5 ? 1 : 0, r2(P.mv)], t: P.team, r: g.lo.rifle, d: P.dead ? 1 : 0, k: P.kills, de: P.deaths, s: this.shots, h: this.hits, x: this.logs }; if (this.host) { o.sc = g.score; o.b = g.bots.map(b => [b.id.slice(1) | 0, r2(b.x), r2(b.inside ? -60 : b.y), r2(b.z), r2(b.s.yaw), r2(Math.asin(clamp(b.s.aimDir.y, -1, 1))), r2(b.s.stance), b.s.aim > .5 ? 1 : 0, r2(b.s.speed), b.team, b.name, b.rifle.id, b.dead ? 1 : 0, b.kills, b.deaths]); } this.set(o); }
  finish(sc) { if (this.host) { this.set({ fin: sc, sc }); } }
  takeover() { const g = this.game; for (const [k, a] of g.remotes) if (a.isBot) { a.drop(); g.remotes.delete(k); } if (this.cfg.bots) g.fillBots(); }
}
