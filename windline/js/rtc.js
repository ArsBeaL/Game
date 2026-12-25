// Friends' rooms away from Claude: the browsers talk to each other directly (WebRTC).
// One player's browser passes everything on to the rest. If that player leaves, another takes over.
import { Peer } from './lib/peer.js';
const SLOTS = [0, 1, 2], MAX = 8, BEAT = 2000, LOST = 9000, wait = ms => new Promise(r => setTimeout(r, ms)), num = v => Number.isFinite(v) ? v : 0;
const apply = (o, d) => { if (d && typeof d === 'object') for (const k of Object.keys(d)) if (k !== '__proto__') { if (d[k] === null) delete o[k]; else o[k] = d[k]; } return o; };
const err = m => Object.assign(new Error(m), { code: m });
const options = () => ({ debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] }, ...(window.WINDLINE_PEER || {}) });
const peer = id => new Promise((ok, no) => { const p = id ? new Peer(id, options()) : new Peer(options()); let done = false; const t = setTimeout(() => end(err('offline')), 12000), end = e => { if (done) return; done = true; clearTimeout(t); if (e) { p.destroy(); no(e); } else ok(p); }; p.on('open', () => end()); p.on('error', e => end(err(e.type === 'unavailable-id' ? 'taken' : 'offline'))); });
class Room {
  constructor(name) { this.name = name; this.mine = {}; this.P = new Map(); this.L = new Set(); this.E = new Set(); this.U = new Set(); this.C = new Map(); this.grace = new Map(); this.out = {}; this.gone = []; }
  slot(i) { return `windline-room-${this.name}-${i}`; }
  async open(create) {
    this.link = await peer(); this.id = this.link.id; this.bad = new Map(); this.link.on('error', e => { if (e.type === 'peer-unavailable') for (const [k, f] of this.bad) if (String(e.message).endsWith(k)) f(err('none')); }); this.link.on('disconnected', () => this.again(this.link));
    this.P.set(this.id, this.mine); try { for (let i = 0; ; i++) { const r = await this.find(); if (r === 'ok') break; if (r === 'full') throw err('full'); if (r === 'none') { if (!create) throw err('none'); if (await this.claim([0])) break; } if (i > 1) { if (r === 'none' && await this.claim([1, 2])) break; throw err('nat'); } await wait(400 + Math.random() * 500); } } catch (e) { this.shut(); throw e; }
    this.beat = setInterval(() => this.pulse(), BEAT); this.lastBeat = Date.now(); this.hide = () => { const E = [...this.E]; this.leave(); for (const f of E) f(); }; addEventListener('pagehide', this.hide); this.up = true; return this;
  }
  again(p) { setTimeout(() => { if (!this.closed && !p.destroyed && p.disconnected) try { p.reconnect(); } catch { } }, 2500); }
  // ---- joining someone else's browser
  async find() { const R = await Promise.all(SLOTS.map(i => this.knock(i).then(() => 'ok', e => e.code))); return this.con ? 'ok' : R.includes('full') ? 'full' : R.every(r => r === 'none') ? 'none' : 'nat'; }
  knock(i) {
    const k = this.slot(i); return new Promise((ok, no) => {
      let c, done = false; const end = e => { if (done) return; done = true; clearTimeout(t); this.bad.delete(k); if (e) { c?.close(); no(e); } else ok(); }, t = setTimeout(() => end(err('nat')), 13000); this.bad.set(k, end); if (this.link.destroyed) return end(err('nat'));
      try { c = this.link.connect(k, { reliable: true, serialization: 'json' }); } catch { return end(err('nat')); } if (!c) return end(err('nat'));
      c.on('open', () => c.send({ k: 'hi', pr: this.mine })); c.on('error', () => end(err('nat')));
      c.on('data', m => { if (!m || typeof m !== 'object') return; if (!done) { if (m.k === 'full') return end(err('full')); if (m.k !== 'all') return; if (this.con || this.hub) return end(err('dup')); this.con = c; this.hubId = m.hub; end(); } if (this.con === c) this.take(m); });
      c.on('close', () => { if (!done) end(err('nat')); else if (this.con === c) this.lost(); });
    });
  }
  take(m) {
    this.rx = Date.now(); if (m.k === 'i') return; if (m.k === 'bye') return this.lost(); if (m.k === 'all' && Array.isArray(m.L)) { const N = new Map([[this.id, this.mine]]); for (const [id, pr] of m.L) if (id !== this.id) N.set(String(id), apply({}, pr)); this.P = N; }
    if (m.k === 'd') { for (const id of m.G || []) if (id !== this.id) this.P.delete(id); for (const id of Object.keys(m.D || {})) if (id !== this.id) { const o = this.P.get(id) || {}; apply(o, m.D[id]); this.P.set(id, o); } } this.fire();
  }
  // ---- passing on for the others
  async claim(S) {
    for (const i of S) { let h; try { h = await peer(this.slot(i)); } catch (e) { if (e.code === 'taken') continue; throw e; } if (this.closed || this.con) { h.destroy(); return !!this.con; } this.hub = h; this.hubId = this.id; h.on('disconnected', () => this.again(h)); h.on('error', () => { }); h.on('connection', c => this.guest(c)); return true; } return false;
  }
  guest(c) {
    const id = c.peer; c.rx = Date.now(); c.on('data', m => {
      c.rx = Date.now(); if (!m || typeof m !== 'object' || this.closed) return; if (m.k === 'hi') { if (!this.C.has(id) && this.C.size + 1 >= MAX) { c.send({ k: 'full' }); return setTimeout(() => c.close(), 800); } this.C.get(id)?.close(); this.C.set(id, c); this.grace.delete(id); const pr = apply({}, m.pr); this.P.set(id, pr); c.send({ k: 'all', hub: this.id, L: [...this.P] }); this.note(id, pr); this.fire(); }
      if (this.C.get(id) !== c) return; if (m.k === 'p') { apply(this.P.get(id), m.d); this.note(id, m.d); this.fire(); } if (m.k === 'bye') this.drop(id, c);
    }); c.on('close', () => this.drop(id, c)); c.on('error', () => { });
  }
  drop(id, c) { if (this.C.get(id) !== c) return; this.C.delete(id); try { c.close(); } catch { } this.forget(id); }
  forget(id) { this.grace.delete(id); this.P.delete(id); delete this.out[id]; this.gone.push(id); this.flushSoon(); this.fire(); }
  note(id, d) { const o = this.out[id] ||= {}; if (d) for (const k of Object.keys(d)) if (k !== '__proto__') o[k] = d[k]; this.flushSoon(); }
  flushSoon() { if (document.hidden) return this.flush(); this.ft ||= setTimeout(() => this.flush(), 45); }
  flush() { clearTimeout(this.ft); this.ft = 0; const D = this.out, G = this.gone; this.out = {}; this.gone = []; for (const [id, c] of this.C) { const { [id]: own, ...rest } = D; if (Object.keys(rest).length || G.length) this.send(c, { k: 'd', D: rest, G }); } }
  send(c, m) { try { if (c?.open) c.send(m); } catch { } }
  // ---- keeping it alive
  pulse() {
    const n = Date.now(), slept = n - this.lastBeat > 5500; this.lastBeat = n; if (this.hub) { for (const [id, c] of this.C) { if (slept) c.rx = n; if (n - c.rx > LOST + 1500) this.drop(id, c); else this.send(c, { k: 'i' }); } for (const [id, t] of this.grace) if (n > t) this.forget(id); }
    else if (this.con) { if (slept) this.rx = n; if (n - this.rx > LOST) { const c = this.con; this.lost(); c.close(); } else this.send(this.con, { k: 'i' }); }
  }
  async lost() {
    if (this.closed || this.moving || !this.con) return; this.con = null; this.moving = true; this.P.delete(this.hubId); this.say(false); this.fire(); const rank = [...this.P].sort((a, b) => num(a[1].j) - num(b[1].j) || (a[0] < b[0] ? -1 : 1)).findIndex(e => e[0] === this.id), end = Date.now() + 28000; const others = [...this.P.keys()].filter(id => id !== this.id);
    await wait(rank * 1600); while (!this.closed && Date.now() < end) { try { if (rank > 0) { const r = await this.find(); if (r === 'ok') break; } if (rank === 0 || Date.now() > end - 20000 + rank * 2500) { if (await this.claim(SLOTS)) { if (this.hub) for (const id of others) if (!this.C.has(id)) this.grace.set(id, Date.now() + 14000); break; } } } catch { } await wait(900); }
    this.moving = false; if (this.closed) return; if (this.con || this.hub) { this.rx = Date.now(); this.say(true); this.fire(); } else { this.shut(); for (const f of this.E) f(); }
  }
  say(v) { this.up = v; for (const f of this.U) f(v); }
  fire() { if (!this.closed) for (const f of this.L) f(this.peers()); }
  shut() { if (this.closed) return; this.closed = true; clearInterval(this.beat); clearTimeout(this.ft); if (this.hide) removeEventListener('pagehide', this.hide); this.link?.destroy(); this.hub?.destroy(); this.C.clear(); this.con = null; }
  // ---- what the game uses; the same shape as Claude's own rooms
  async presence(d) { d = JSON.parse(JSON.stringify(d)); apply(this.mine, d); this.P.set(this.id, this.mine); if (this.hub) this.note(this.id, d); else if (this.con && !(Array.isArray(d.p) && this.con.dataChannel?.bufferedAmount > 48000)) this.send(this.con, { k: 'p', d }); this.fire(); }
  peers() { return [...this.P].map(([id, presence]) => ({ peer: id, sameTab: id === this.id, isMe: id === this.id, kind: 'viewer', presence })); }
  onPeers(f, end) { this.L.add(f); if (end) this.E.add(end); setTimeout(() => this.fire()); return () => { this.L.delete(f); this.E.delete(end); }; }
  onConnection(f) { this.U.add(f); setTimeout(() => f(this.up)); return () => this.U.delete(f); }
  leave() { if (this.closed) return; const L = this.hub ? [...this.C.values()] : [this.con]; for (const c of L) this.send(c, { k: 'bye' }); const a = this.link, h = this.hub; this.link = this.hub = null; this.shut(); setTimeout(() => { a?.destroy(); h?.destroy(); }, 250); }
}
export const rooms = { direct: true, join: (name, o = {}) => new Room(name.replace(/^wl-/, '')).open(o.create) };
