// ตัวเชื่อม: หน้าจอ ปุ่มกด วงรอบเกม และการซิงก์กับเพื่อนในห้อง
import { DT, CAST, TWIST, ARENA, ROUND_WINS, IDLE, newMatch, step, pack, unpack, packInput } from './sim.js';
import { newBot, botInput } from './bot.js';
import { View, LOOK } from './view.js';
import { Room, ERR } from './net.js';
import * as snd from './audio.js';

const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('pp_' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('pp_' + k, JSON.stringify(v)); } catch { /* โหมดส่วนตัว */ } } };
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 12);
const seed = () => (Math.random() * 2 ** 31) | 0;
const BOTN = ['บอทกล้วยทอด', 'บอทโอเลี้ยง', 'บอทขนมครก'];
const LOCAL_FX = new Set(['jump', 'jump2', 'land', 'swing', 'dive', 'grab', 'spray', 'full']);

let view, face, G = null, room = null, ch = Math.min(5, store.get('ch', Math.random() * 6) | 0), myName = clean(store.get('name', '')) || CAST[ch].name, screen = '';

// ---------- หน้าจอ ----------
function show(n) {
  screen = n; for (const s of ['menu', 'solo', 'join', 'lobby', 'how', 'end']) $(s).hidden = s !== n;
  const play = !n && G && G.mode !== 'demo'; $('pad').hidden = !play || G.me < 0; $('hud').hidden = !(play || n === 'end'); $('bQuit').hidden = !play;
  if (n) $('banner').textContent = '';
}
let noteT = 0; function note(t, ms = 3200) { $('note').textContent = t; clearTimeout(noteT); if (ms) noteT = setTimeout(() => ($('note').textContent = ''), ms); }
function banner(big, small) { const b = $('banner'); b.replaceChildren(document.createTextNode(big)); if (small) b.append(el('small', '', small)); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }

function buildChars() {
  for (const box of [$('chars'), $('chars2')]) {
    box.replaceChildren(...CAST.map((c, i) => { const b = el('button'); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', c.name); b.style.setProperty('--tag', LOOK[c.id].tag); const m = el('img'); m.src = face[c.id]; m.alt = ''; b.append(m); b.onclick = () => { snd.play('click'); pickChar(i); }; return b; }));
  }
  pickChar(ch);
}
function pickChar(i) {
  if (myName === CAST[ch].name) setName(CAST[i].name);
  ch = i; store.set('ch', i);
  for (const box of [$('chars'), $('chars2')]) [...box.children].forEach((b, j) => b.setAttribute('aria-checked', j === i));
  const t = $('trait'); t.replaceChildren(el('b', '', CAST[i].name), document.createTextNode(' ' + CAST[i].trait)); tellMe();
}
function setName(n) { myName = clean(n) || CAST[ch].name; store.set('name', myName); document.querySelectorAll('.nm').forEach(i => { if (i !== document.activeElement) i.value = myName; }); }
document.querySelectorAll('.nm').forEach(i => { i.onchange = i.onblur = () => { setName(i.value); i.value = myName; tellMe(); }; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); }; });

const seg = (box, key, d) => { const b = [...$(box).children]; let v = Math.min(2, Math.max(0, store.get(key, d) | 0)); const paint = () => b.forEach((x, i) => { x.setAttribute('role', 'radio'); x.setAttribute('aria-checked', i === v); }); b.forEach((x, i) => (x.onclick = () => { v = i; store.set(key, i); snd.play('click'); paint(); })); paint(); return () => v; };
const botN = seg('sN', 'bn', 2), botL = seg('sL', 'bl', 1);

// ---------- ปุ่มกด ----------
const K = {}, T = { ax: 0, down: 0, jump: 0, atk: 0, taunt: 0 };
const typing = () => /INPUT/.test(document.activeElement?.tagName || '');
addEventListener('keydown', e => { if (typing()) return; if (/^(Arrow|Space)/.test(e.code) && !screen) e.preventDefault(); if (!K[e.code] && !screen) document.body.classList.add('keys'); K[e.code] = 1; snd.unlock(); });
addEventListener('keyup', e => (K[e.code] = 0));
addEventListener('blur', () => { for (const k in K) K[k] = 0; });
addEventListener('pointerdown', e => { snd.unlock(); if (e.pointerType === 'touch') document.body.classList.remove('keys'); }, true);
addEventListener('pointerup', () => snd.unlock(), true);
for (const ev of ['gesturestart', 'contextmenu', 'dblclick']) addEventListener(ev, e => { if (!typing()) e.preventDefault(); });
{
  const z = $('stickZone'), s = $('stick'), k = s.firstElementChild; let id = null, ox = 0, oy = 0;
  const move = e => { let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy), R = 44; if (d > R) { // ฐานเลื่อนตามนิ้ว จะได้กลับทิศไว
      if (d > R * 1.5) { ox += dx * (1 - R * 1.5 / d); oy += dy * (1 - R * 1.5 / d); s.style.left = ox - 62 + 'px'; s.style.top = oy - 62 + 'px'; } dx *= R / d; dy *= R / d; }
    k.style.transform = `translate(${dx}px,${dy}px)`; const a = dx / R; T.ax = Math.abs(a) < 0.22 ? 0 : Math.max(-1, Math.min(1, a * 1.25)); T.down = dy > R * 0.62 && Math.abs(dx) < R * 0.75; };
  z.onpointerdown = e => { if (id !== null) return; id = e.pointerId; try { z.setPointerCapture(id); } catch { /* เบราว์เซอร์เก่า */ } ox = Math.max(66, e.clientX); oy = Math.min(innerHeight - 66, e.clientY); s.style.cssText = `left:${ox - 62}px;top:${oy - 62}px;bottom:auto`; move(e); };
  z.onpointermove = e => { if (e.pointerId === id) move(e); };
  z.onpointerup = z.onpointercancel = e => { if (e.pointerId !== id) return; id = null; T.ax = T.down = 0; k.style.transform = ''; s.style.cssText = ''; };
  for (const [n, f] of [['kAtk', 'atk'], ['kJump', 'jump'], ['kTaunt', 'taunt']]) {
    const b = $(n); let p = null; b.onpointerdown = e => { e.preventDefault(); p = e.pointerId; try { b.setPointerCapture(p); } catch { /* */ } T[f] = 1; T[f + 'L'] = 1; b.classList.add('on'); };
    b.onpointerup = b.onpointercancel = e => { if (e.pointerId === p) { T[f] = 0; b.classList.remove('on'); } };
  }
}
function readInput() { // xxxL = แตะเร็วกว่าหนึ่งเฟรมก็ยังนับ
  const ax = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0) || T.ax;
  const v = packInput(ax, K.ArrowDown || K.KeyS || T.down, K.Space || K.KeyK || K.ArrowUp || K.KeyW || T.jump || T.jumpL, K.KeyJ || K.KeyX || T.atk || T.atkL, K.KeyE || T.taunt || T.tauntL);
  T.jumpL = T.atkL = T.tauntL = 0; return v;
}

// ---------- แมตช์ ----------
// slots: [{ kind: 'me' | 'bot' | 'peer', id, name, ch, bot }]
function begin(mode, slots, me, S, mid = 0) {
  G = { mode, slots, me, S, mid, acc: 0, seq: 0, hist: [], evq: [], eid: 0, seen: 0, sent: 0, over: false, stat: slots.map(() => ({ hit: 0, bite: 0, fall: 0, big: 0, nut: 0 })), lastSnap: performance.now() };
  view.cast(slots.map(s => s.ch)); if (mode !== 'demo') { buildHud(); show(''); }
  onEvents([{ t: 'round', n: S.round, a: S.arena, w: S.twist }]);
}
function demo() { // ฉากหลังหน้าแรก: บอทซัดกันจริง
  const s = [ch, (ch + 1) % 6, (ch + 3) % 6, (ch + 4) % 6].map(c => ({ kind: 'bot', name: '', ch: c, bot: newBot(0.6) }));
  begin('demo', s, -1, newMatch(s.map(x => x.ch), seed(), { arena: 0 })); G.S.pt = 20;
}
function solo() {
  const others = [0, 1, 2, 3, 4, 5].filter(c => c !== ch).sort(() => Math.random() - 0.5), sk = [0.25, 0.6, 0.95][botL()];
  const s = [{ kind: 'me', name: myName, ch }]; for (let i = 0; i <= botN(); i++) s.push({ kind: 'bot', name: BOTN[i], ch: others[i], bot: newBot(sk) });
  begin('solo', s, 0, newMatch(s.map(x => x.ch), seed())); hint();
}
function hint() { const g = G; if (store.get('seen', 0) < 2) { store.set('seen', store.get('seen', 0) + 1); setTimeout(() => G === g && !screen && note(document.body.classList.contains('keys') ? 'ลูกศรเดิน, เว้นวรรคโดด, J ตี (ค้างไว้ = ตีหนัก)' : innerHeight > innerWidth ? 'กดตีค้างไว้ = ตีหนัก หมุนจอแนวนอนเห็นชัดกว่า' : 'กดตีค้างไว้ = ตีหนัก ลากลง + ตีกลางอากาศ = ทิ้งก้น', 5000), 3600); } }

function tick() {
  const g = G, S = g.S; view.prev = S.P.map(p => [p.x, p.y]);
  if (g.mode === 'guest') {
    const inp = readInput(); g.seq++;
    if (g.me >= 0) { g.hist.push([g.seq, inp]); if (g.hist.length > 90) g.hist.shift(); }
    if (performance.now() - g.lastSnap < 700) { step(S, S.P.map((p, i) => (i === g.me ? inp : p.pi))); onEvents(S.ev.filter(e => LOCAL_FX.has(e.t) && e.q === g.me)); }
    if (g.seq % 2 === 0 && g.me >= 0) room?.send(room.host, { t: 'i', m: g.mid, n: g.seq, l: g.hist.slice(-10).map(h => h[1]) }, true);
    return;
  }
  const now = performance.now();
  const inputs = g.slots.map((s, i) => {
    if (s.kind === 'me') return readInput();
    if (s.kind === 'bot') return botInput(S, i, s.bot);
    if (s.q.length > 9) s.q.splice(0, s.q.length - 5);
    if (s.q.length) { const [n, v] = s.q.shift(); s.ack = n; s.last = v; s.at = now; }
    return now - s.at > 900 ? IDLE : s.last;
  });
  step(S, inputs);
  if (S.ev.length) { onEvents(S.ev); if (g.mode === 'host') for (const e of S.ev) g.evq.push([++g.eid, S.tick, e]); }
  if (g.mode === 'host') {
    while (g.evq.length && (g.evq[0][1] < S.tick - 50 || g.evq.length > 40)) g.evq.shift();
    const ids = [...room.peers.keys()]; if (!ids.length) return;
    let msg = null; for (const id of ids) if (S.tick % (room.direct(id) ? 2 : 4) === 0) {
      msg ||= { t: 's', m: g.mid, s: pack(S), e: g.evq.map(([n, , e]) => [n, e]), a: Object.fromEntries(g.slots.map((s, i) => [i, s.ack || 0])) };
      room.send(id, msg, true);
    }
  }
  if (g.mode === 'demo' && S.phase === 3) demo();
}

function applySnap(m) { // เครื่องเพื่อน: รับภาพจริงจากเจ้าของห้อง แล้วเดินซ้ำปุ่มของเราที่ยังไม่ถูกนับ
  const g = G; if (!g || g.mode !== 'guest' || m.m !== g.mid) return;
  let N; try { N = unpack(m.s); } catch { return; }
  if (N.P.length !== g.slots.length || N.tick <= g.sent) return;
  g.sent = N.tick; g.lastSnap = performance.now();
  const O = g.S, same = O.arena === N.arena && O.round === N.round, ack = m.a?.[g.me] || 0;
  g.hist = g.hist.filter(h => h[0] > ack);
  if (g.me >= 0 && same) for (const [, inp] of g.hist.slice(-24)) step(N, N.P.map((p, i) => (i === g.me ? inp : p.pi)));
  if (same) { N.L.forEach((l, i) => (l.vis = O.L[i]?.vis)); N.P.forEach((p, i) => { const o = O.P[i], dx = o.x - p.x, dy = o.y - p.y; if (o.al === p.al) view.absorb(i, dx, dy); if (view.prev[i]) { view.prev[i][0] -= dx; view.prev[i][1] -= dy; } }); }
  N.ev = []; g.S = N;
  const evs = []; for (const [n, e] of Array.isArray(m.e) ? m.e : []) if (n > g.seen && e && typeof e === 'object') { g.seen = n; if (!(LOCAL_FX.has(e.t) && e.q === g.me)) evs.push(e); }
  onEvents(evs);
}

function onEvents(evs) {
  if (!evs.length) return; const g = G, S = g.S;
  const mute = g.mode === 'demo';
  if (!mute) for (const e of evs) {
    const st = g.stat;
    if (e.t === 'hit') { hud(e.q, true); if (st[e.o]) { st[e.o].hit++; if (e.k === 7) st[e.o].nut++; if (e.v > 16) st[e.o].big++; } }
    if (e.t === 'chomp' && st[e.q]) st[e.q].bite++;
    if (e.t === 'splash' && st[e.q]) st[e.q].fall++;
    if (e.t === 'round') { banner(e.n === 1 ? ARENA[e.a].name : TWIST[e.w].n, e.n === 1 ? 'ชนะ ' + ROUND_WINS + ' รอบก่อน เป็นแชมป์คลอง' : 'รอบ ' + e.n + ' ที่' + ARENA[e.a].name + ' ' + TWIST[e.w].s); g.cd = 4; }
    if (e.t === 'go') { banner('ซัด!'); snd.play('go'); setTimeout(() => { if (G === g && !screen) $('banner').textContent = ''; }, 650); }
    if (e.t === 'end') { const s = g.slots[e.q]; if (e.q >= 0 && s) { banner(e.fin ? 'แชมป์คลอง!' : 'รอดคนเดียว!', s.name + (e.fin ? ' ครองตลาดน้ำ' : ' ได้รอบนี้ไป')); snd.play('win'); } else { banner('ตกหมด!', 'รอบนี้ไม่มีใครได้แต้ม'); snd.play('lose'); } }
    if (e.t === 'match') setTimeout(() => { if (G === g) finish(); }, 1300);
  }
  view.events(mute ? evs.map(e => e) : evs, S, g.me);
  // คนแรกที่ปลิวไปกลางจอ = เสียงเชียร์อยู่ใน view แล้ว
}

// ---------- แถบคะแนน ----------
let H = [];
function buildHud() {
  H = G.slots.map((s, i) => { const d = el('div', 'pl' + (i === G.me ? ' me' : '')), m = el('img'); m.src = face[CAST[s.ch].id]; m.alt = ''; d.style.setProperty('--tag', LOOK[CAST[s.ch].id].tag); const pc = el('em', '', '0%'), pips = el('div', 'pips'); for (let k = 0; k < ROUND_WINS; k++) pips.append(el('i')); d.append(m, el('b', '', s.name), pc, pips, el('span', 'buoy')); return { d, pc, pips, v: '' }; });
  $('hud').replaceChildren(...H.map(h => h.d));
}
function hud(i, bang) { const h = H[i]; if (h && bang) { h.d.classList.remove('hit'); void h.d.offsetWidth; h.d.classList.add('hit'); } }
function paintHud() {
  G.S.P.forEach((p, i) => { const h = H[i]; if (!h) return; const v = `${p.d | 0},${p.sc},${p.al},${p.lf}`; if (v === h.v) return; h.v = v;
    h.pc.textContent = p.al ? (p.d | 0) + '%' : 'ป๋อม'; h.pc.style.color = p.d > 110 ? '#a30d26' : ''; [...h.pips.children].forEach((x, k) => x.classList.toggle('on', k < p.sc)); h.d.classList.toggle('out', !p.al); h.d.classList.toggle('used', !p.lf); });
  const S = G.S; if (S.phase === 0 && S.pt <= 135 && !screen) { const n = Math.ceil(S.pt / 45); if (n !== G.cd && n > 0) { G.cd = n; if (S.pt < 100 || n < 3) { banner(String(n)); } snd.play('tick'); } }
  snd.setHeat(S.phase === 1 ? (S.rt > 38 * 60 ? 2 : 1) : 0);
}

function finish() {
  const S = G.S, order = S.P.map((p, i) => i).sort((a, b) => S.P[b].sc - S.P[a].sc), st = G.stat, used = new Set();
  const award = (k, t) => { const m = Math.max(...st.map(s => s[k])); const i = st.findIndex(s => s[k] === m); if (m > 0 && !used.has(i)) { used.add(i); return [i, t(m)]; } };
  const A = new Map([award('bite', n => `โดนตะกวดงับก้น ${n} หน`), award('nut', n => `มะพร้าวเข้าหัวคนอื่น ${n} ลูก`), award('big', n => `ซัดคนปลิว ${n} ที`), award('hit', n => `ตีโดน ${n} ที`), award('fall', n => `ดำน้ำเก่งสุด ${n} รอบ`)].filter(Boolean));
  $('endT').textContent = order[0] === G.me ? 'แชมป์คลอง!' : G.slots[order[0]].name + ' ครองคลอง';
  $('rank').replaceChildren(...order.map(i => { const s = G.slots[i], li = el('li'), m = el('img'), sp = el('span', '', s.name); m.src = face[CAST[s.ch].id]; m.alt = ''; li.style.setProperty('--tag', LOOK[CAST[s.ch].id].tag); sp.append(el('small', '', A.get(i) || (S.P[i].sc ? 'ฝีมือล้วนๆ' : 'มาว่ายน้ำเฉยๆ'))); li.append(m, sp, el('strong', '', S.P[i].sc)); return li; }));
  const guest = G.mode === 'guest'; $('bAgain').hidden = guest; $('bAgain').textContent = G.mode === 'host' ? 'กลับห้อง ซัดอีกตา' : 'ซัดอีกตา'; $('endMsg').textContent = guest ? 'รอเจ้าของห้องเริ่มตาใหม่' : ''; $('bEndMenu').textContent = room ? 'ออกจากห้อง' : 'กลับหน้าแรก';
  show('end');
}

// ---------- ห้อง ----------
let slots = [], bots = 0, mid = 0, playing = false, lob = null;
const tellMe = () => { if (!room) return; if (room.isHost) { const s = slots[0]; if (s) { s.name = myName; s.ch = ch; pushLobby(); } } else if (room.host) room.send(room.host, { t: 'hi', name: myName, ch }); };
function seats() { const l = slots.slice(0, 4); for (let i = 0; l.length < 4 && i < bots; i++) l.push({ kind: 'bot', name: BOTN[i], ch: [0, 1, 2, 3, 4, 5].filter(c => !l.some(s => s.ch === c))[i % 3] ?? i }); return l; }
function pushLobby() { const l = seats().map(s => ({ id: s.id, name: s.name, ch: s.ch, bot: s.kind === 'bot' ? 1 : 0 })); room.all({ t: 'lob', l, p: playing ? 1 : 0 }); drawLobby(l); }
function drawLobby(l) {
  lob = l; if (!room) return; $('code').textContent = room.code; const H = room.isHost;
  $('slots').replaceChildren(...[0, 1, 2, 3].map(i => { const s = l[i], li = el('li', s ? '' : 'empty'); if (!s) { li.textContent = 'ว่าง รอเพื่อน'; return li; } const c = CAST[s.ch] || CAST[0], m = el('img'); m.src = face[c.id]; m.alt = ''; li.style.setProperty('--tag', LOOK[c.id].tag); const sp = el('span', '', s.name); sp.append(el('small', '', s.bot ? 'บอท' : (i === 0 ? 'เจ้าของห้อง' : 'เพื่อน') + (s.id === room.id ? ' (คุณ)' : ''))); li.append(m, sp); return li; }));
  $('botRow').hidden = $('bStart').hidden = !H; $('bBotM').disabled = !bots; $('bBotP').disabled = l.length >= 4; $('bStart').disabled = l.length < 2;
  $('lobMsg').textContent = H ? (l.length < 2 ? 'ส่งเลขห้องหรือลิงก์ให้เพื่อน หรือเพิ่มบอทไปก่อน' : '') : 'รอเจ้าของห้องกดเริ่ม';
}
function wireRoom() {
  const r = room;
  r.on.peer = id => { if (!r.isHost) { if (id === r.host) tellMe(); } else if (playing) { const s = G?.slots.find(s => s.id === id); if (s && G.go) r.send(id, G.go(id)); } };
  r.on.leave = id => {
    if (!r.isHost) { if (id === r.host) lostRoom('เจ้าของห้องออกไปแล้ว'); return; }
    const s = slots.find(s => s.id === id); if (s) { slots = slots.filter(x => x !== s); note(s.name + ' ออกจากห้อง'); }
    const g = G?.mode === 'host' && G.slots.find(x => x.id === id && x.kind === 'peer'); if (g) { g.kind = 'bot'; g.bot = newBot(0.6); }
    pushLobby();
  };
  r.on.weak = () => note('เน็ตสะดุด กำลังต่อใหม่', 0); r.on.back = () => { note('ต่อกลับมาแล้ว'); tellMe(); };
  r.on.lost = () => lostRoom('หลุดจากห้อง เช็กอินเทอร์เน็ตแล้วเข้าใหม่');
  r.on.msg = (from, d) => {
    if (r.isHost) {
      if (d.t === 'hi') {
        let s = slots.find(s => s.id === from); const name = clean(d.name) || 'เพื่อน'; let c = Math.min(5, Math.max(0, d.ch | 0));
        if (!s) { if (slots.length >= 4) return; s = { kind: 'peer', id: from }; if (slots.some(o => o.ch === c)) { c = [0, 1, 2, 3, 4, 5].find(k => !slots.some(o => o.ch === k)); r.send(from, { t: 'ch', c }); } slots.push(s); bots = Math.min(bots, 4 - slots.length); snd.play('pick'); if (!screen || screen === 'end') note(name + ' เข้าห้องแล้ว' + (playing ? ' รอตาหน้า' : '')); }
        s.name = name; s.ch = c; pushLobby();
      } else if (d.t === 'i' && G?.mode === 'host' && d.m === G.mid && Array.isArray(d.l)) {
        const s = G.slots.find(s => s.id === from && s.kind === 'peer'); if (!s || !Number.isInteger(d.n)) return;
        const l = d.l.slice(-10), top = Math.max(s.ack || 0, s.q.length ? s.q[s.q.length - 1][0] : 0); l.forEach((v, i) => { const n = d.n - l.length + 1 + i; if (n > top && Number.isInteger(v)) s.q.push([n, v & 511]); });
      }
      return;
    }
    if (from !== r.host) return;
    if (d.t === 'lob' && Array.isArray(d.l)) { drawLobby(d.l.slice(0, 4).map(s => ({ id: String(s.id || ''), name: clean(s.name), ch: Math.min(5, Math.max(0, s.ch | 0)), bot: s.bot }))); if (d.p && screen === 'lobby') $('lobMsg').textContent = 'เพื่อนกำลังซัดกันอยู่ รอตาหน้า'; if (!d.p && (screen === 'end' || (G?.mode === 'guest' && !screen))) { demo(); show('lobby'); } }
    else if (d.t === 'go' && Array.isArray(d.l) && !(G?.mode === 'guest' && G.mid === d.m)) {
      try { const l = d.l.slice(0, 4).map(s => ({ kind: 'peer', id: String(s.id || ''), name: clean(s.name), ch: Math.min(5, Math.max(0, s.ch | 0)) })), S = unpack(d.s); if (S.P.length !== l.length) return; document.activeElement?.blur(); begin('guest', l, l.findIndex(s => s.id === r.id), S, d.m); if (G.me < 0) note('รอตาหน้า ดูเพื่อนซัดกันไปก่อน'); else hint(); } catch { /* ข้อความเสีย */ }
    } else if (d.t === 's') applySnap(d);
    else if (d.t === 'ch' && CAST[d.c]) { pickChar(d.c); note('มีคนใช้ตัวนั้นแล้ว เลยให้เป็น' + CAST[d.c].name + ' เปลี่ยนเองได้'); }
  };
}
function startOnline() {
  const l = seats().map(s => ({ ...s, q: [], ack: 0, last: IDLE, at: performance.now(), bot: s.kind === 'bot' ? newBot(0.6) : undefined })); if (l.length < 2) return;
  mid = (mid + 1) | 0; playing = true; const S = newMatch(l.map(s => s.ch), seed());
  begin('host', l, 0, S, mid + (Date.now() % 1e6) * 100); const g = G;
  g.go = () => ({ t: 'go', m: g.mid, s: pack(g.S), l: g.slots.map(s => ({ id: s.id, name: s.name, ch: s.ch })) });
  room.all(g.go()); hint();
}
function lostRoom(msg) { room?.close(); room = null; playing = false; demo(); show('menu'); note(msg, 5000); }
function leaveRoom() { room?.close(); room = null; playing = false; history.replaceState(null, '', location.pathname); demo(); show('menu'); }
async function makeRoom() {
  const b = $('bMake'); b.disabled = true; const t = b.textContent; b.textContent = 'กำลังเปิดห้อง';
  const r = new Room(); room = r;
  try { slots = []; bots = 0; playing = false; wireRoom(); await r.create(); slots = [{ kind: 'me', id: r.id, name: myName, ch }, ...slots]; show('lobby'); pushLobby(); } catch (e) { r.close(); if (room === r) room = null; note(ERR[e.message] || ERR.offline, 5000); }
  b.disabled = false; b.textContent = t;
}
async function joinRoom() {
  const code = $('iCode').value.replace(/[๐-๙]/g, c => '๐๑๒๓๔๕๖๗๘๙'.indexOf(c)).replace(/\D/g, ''); if (code.length !== 5) { $('joinMsg').textContent = 'ใส่เลขห้องให้ครบ 5 ตัว'; return; }
  setName($('iName2').value); $('joinMsg').textContent = ''; $('bJoinGo').disabled = true; const r = new Room(); room = r;
  try { wireRoom(); await r.join(code); drawLobby([]); $('lobMsg').textContent = 'กำลังเข้าห้อง'; show('lobby'); tellMe(); } catch (e) { r.close(); if (room === r) room = null; $('joinMsg').textContent = ERR[e.message] || ERR.offline; }
  $('bJoinGo').disabled = false;
}
async function share() {
  const url = `${location.origin}${location.pathname}?r=${room.code}`, text = `มาซัดกันในป๋อมแป๋ม ห้อง ${room.code}`;
  if (navigator.share) { try { await navigator.share({ title: 'ป๋อมแป๋ม', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); note('คัดลอกลิงก์แล้ว วางส่งให้เพื่อนได้เลย'); } catch { note(url, 9000); }
}

const on = (id, f) => ($(id).onclick = () => { snd.play('click'); f(); });
on('bMake', makeRoom); on('bJoin', () => { $('joinMsg').textContent = ''; show('join'); }); on('bJoinGo', joinRoom); on('bSolo', () => show('solo')); on('bSoloGo', solo); on('bHow', () => show('how')); on('bLeave', leaveRoom); on('bStart', startOnline); on('bShare', share);
on('bBotP', () => { bots = Math.min(4 - slots.length, bots + 1); pushLobby(); }); on('bBotM', () => { bots = Math.max(0, bots - 1); pushLobby(); });
on('bAgain', () => { if (G.mode === 'host') { playing = false; demo(); show('lobby'); pushLobby(); } else solo(); });
on('bEndMenu', () => (room ? leaveRoom() : (demo(), show('menu'))));
let quitT = 0; on('bQuit', () => { if (Date.now() - quitT < 2500) { quitT = 0; $('bQuit').textContent = 'ออก'; if (room) leaveRoom(); else { demo(); show('menu'); } } else { quitT = Date.now(); $('bQuit').textContent = 'แตะอีกครั้งเพื่อออก'; setTimeout(() => ($('bQuit').textContent = 'ออก'), 2500); } });
const sndT = () => ($('bSnd').textContent = 'เสียง: ' + (snd.soundOn() ? 'เปิด' : 'ปิด')); $('bSnd').onclick = () => { snd.toggle(); sndT(); snd.play('click'); };
document.querySelectorAll('.back').forEach(b => (b.onclick = () => { snd.play('click'); show('menu'); }));
$('iCode').onkeydown = e => { if (e.key === 'Enter') joinRoom(); };

// ---------- วงรอบ ----------
let lastT = 0;
function loop(t) {
  requestAnimationFrame(loop); if (window.__hold) return; frame(Math.min(0.25, (t - lastT) / 1000 || 0)); lastT = t;
}
function frame(dt) {
  if (!G) return; G.acc = Math.min(G.acc + dt, 0.2); let n = 0;
  while (G.acc >= DT && n++ < 12) { G.acc -= DT; tick(); }
  view.draw(G.S, dt, G.me, Math.min(1, G.acc / DT), { menu: G.mode === 'demo' });
  if (G.mode !== 'demo') { paintHud(); if (G.mode === 'guest') { const late = performance.now() - G.lastSnap > 2500; if (late !== G.late) { G.late = late; note(late ? 'รอสัญญาณจากเจ้าของห้อง' : '', late ? 0 : 1); } } }
}
addEventListener('resize', () => view?.resize());
document.addEventListener('visibilitychange', () => { if (document.hidden && G?.mode === 'host') note('เจ้าของห้องต้องเปิดหน้านี้ค้างไว้ เกมถึงจะเดิน', 5000); });

(async () => {
  await Promise.all([document.fonts.load('40px Pattaya', 'กขค'), document.fonts.load('40px Pattaya', 'abc')]).catch(() => {});
  try { view = new View($('gl')); } catch { $('load').textContent = 'เครื่องนี้เปิดกราฟิก 3 มิติไม่ได้ ลองเบราว์เซอร์อื่น'; return; }
  face = view.portraits(); buildChars(); setName(myName); sndT(); demo(); show('menu');
  const r = new URLSearchParams(location.search).get('r'); if (r && /^\d{5}$/.test(r)) { $('iCode').value = r; show('join'); }
  requestAnimationFrame(loop); $('load').classList.add('off'); window.__pp = { get G() { return G; }, get room() { return room; }, view, frame }; window.ok = 1;
})();
