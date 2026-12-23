// แกนเกม: ฟิสิกส์และกติกาทั้งหมด ไม่พึ่ง three.js หรือ DOM
// เดินทีละ 1/60 วินาที สถานะทั้งหมดอยู่ใน S (รวมตัวสุ่ม) จึงส่งข้ามเครื่องและเดินซ้ำได้ผลเดิม

export const DT = 1 / 60;
export const HALF = 9.5;            // ขอบซ้ายขวาที่ห่วงยางลอยไปได้
export const ROUND_WINS = 3;
const G = 38;

// w = น้ำหนัก (ปลิวยาก), sp = วิ่งเร็ว, jp = โดดสูง
export const CAST = [
  { id: 'cat',      name: 'ส้มจี๊ด', trait: 'วิ่งไว ปลิวง่าย',      w: 0.93, sp: 1.09, jp: 1.03 },
  { id: 'buffalo',  name: 'ทุยบึ้ก', trait: 'หนักแน่น ออกตัวช้า',   w: 1.14, sp: 0.92, jp: 0.96 },
  { id: 'rooster',  name: 'โต้งเบญจา', trait: 'โดดสูงสุดในคลอง',   w: 0.94, sp: 1.02, jp: 1.09 },
  { id: 'dog',      name: 'ด่างวัด', trait: 'สมดุลทุกด้าน',        w: 1.0,  sp: 1.02, jp: 1.0 },
  { id: 'frog',     name: 'อ๊บอู๊ด', trait: 'โดดไกล ตัวเบา',       w: 0.91, sp: 0.97, jp: 1.1 },
  { id: 'elephant', name: 'พลายจุก', trait: 'หนักสุด กระแทกแรง',   w: 1.18, sp: 0.9,  jp: 0.95 },
];

// ชนิดของ: 0-2 ฟาด, 3-4 ขว้าง, 5 กิน, 6 ฉีด, 7 มะพร้าวจากคนตกน้ำ
export const ITEM = { PAN: 0, FISH: 1, PESTLE: 2, SANDAL: 3, DURIAN: 4, CHILI: 5, GUN: 6, COCO: 7 };
export const ITEM_NAME = ['กระทะ', 'ปลาช่อน', 'สากกะเบือ', 'รองเท้าแตะ', 'ทุเรียน', 'พริก', 'ปืนฉีดน้ำ', 'มะพร้าว'];
const USES = [6, 7, 5, 3, 1, 0, 110, 0];
// ง้าง, โดน, เก็บท่า (หน่วยเป็นเฟรม), ระยะ, แรงช้ำ, แรงปลิว, สัดส่วนยกขึ้น
const SWING = {
  '-1': { a: 3, b: 8,  c: 17, rg: 1.55, d: 7,  kb: 6.6, up: 0.8 },
  0:    { a: 6, b: 11, c: 23, rg: 1.85, d: 13, kb: 8.2, up: 1.05 },
  1:    { a: 5, b: 11, c: 21, rg: 2.3,  d: 9,  kb: 9.6, up: 0.6 },
  2:    { a: 9, b: 14, c: 27, rg: 1.95, d: 18, kb: 9.4, up: 1.1 },
  3:    { a: 4, b: 5,  c: 16 },
  4:    { a: 7, b: 8,  c: 22 },
};
export const swingOf = k => SWING[k] || SWING[-1];

export const TWIST = [
  { n: 'ซัดกันธรรมดา', s: 'ใครตกน้ำก่อน แพ้' },
  { n: 'พื้นทาน้ำมันหมู', s: 'ลื่นทั้งลำ เบรกไม่อยู่' },
  { n: 'ลมว่าว', s: 'ตัวเบา ลอยนาน' },
  { n: 'หัวโต', s: 'หัวใหญ่ โดนแล้วปลิวไกล' },
  { n: 'ฝนทุเรียน', s: 'เงยหน้าไว้' },
  { n: 'ปลาช่อนถ้วนหน้า', s: 'แจกปลาคนละตัว ฟาดกันเลย' },
  { n: 'เรือหางยาวเพิ่งผ่าน', s: 'คลื่นใหญ่ เรือโคลงหนัก' },
  { n: 'กาแฟโบราณ', s: 'ทุกคนไวผิดปกติ' },
  { n: 'พริกสิบเม็ด', s: 'พ่นไฟกันตั้งแต่เริ่ม' },
];

// b = เรือลอยโคลงได้, s = นิ่ง, d = เก้าอี้ร่วง, m = แผ่นเลื่อน ; hw = ครึ่งความกว้าง
export const ARENA = [
  { name: 'ตลาดน้ำ', pl: [
    { k: 'b', x: 0, y: 0.75, hw: 2.9 }, { k: 'b', x: -5.7, y: 0.65, hw: 1.9 }, { k: 'b', x: 5.7, y: 0.65, hw: 1.9 },
    { k: 's', x: -3.1, y: 3.35, hw: 1.35 }, { k: 's', x: 3.1, y: 3.35, hw: 1.35 } ],
    sp: [[-6, 1], [6, 2], [-1.6, 0], [1.6, 0]] },
  { name: 'งานวัด', pl: [
    { k: 's', x: 0, y: 0.95, hw: 2.7 }, { k: 'd', x: -5.1, y: 1.35, hw: 1.35 }, { k: 'd', x: 5.1, y: 1.35, hw: 1.35 },
    { k: 'm', x: 0, y: 3.75, hw: 1.5 } ],
    sp: [[-2.1, 0], [2.1, 0], [-0.7, 0], [0.7, 0]] },
  { name: 'น้ำท่วมซอย', pl: [
    { k: 'b', x: -4.4, y: 1.25, hw: 2.4 }, { k: 'b', x: 0.75, y: 0.45, hw: 1.6 }, { k: 's', x: 5.2, y: 1.75, hw: 2.0 },
    { k: 's', x: 0.4, y: 3.8, hw: 1.5 } ],
    sp: [[-5.2, 0], [5.6, 2], [-3.6, 0], [4.2, 2]] },
];

// ---------- ปุ่มกด: อัดเป็นเลขตัวเดียว ----------
export const packInput = (ax, down, jump, atk, taunt) =>
  (Math.round(Math.max(-1, Math.min(1, ax)) * 8) + 8) | (down ? 32 : 0) | (jump ? 64 : 0) | (atk ? 128 : 0) | (taunt ? 256 : 0);
export const IDLE = 8;

// ---------- ตัวช่วย ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const toward = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
function rnd(S) {
  S.r = (S.r + 0x6d2b79f5) | 0;
  let t = Math.imul(S.r ^ (S.r >>> 15), 1 | S.r);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const escalation = S => clamp((S.rt - 38 * 60) / (30 * 60), 0, 1);
export const waveAmp = S => (S.twist === 6 ? 2.5 : 1) * (1 + 1.3 * escalation(S));
export const wave = (x, t, amp) => amp * 0.16 * (Math.sin(x * 0.55 + t * 1.5) + 0.8 * Math.sin(x * 0.27 - t * 0.95));
export const surf = (p, x) => p.y + (x - p.x) * Math.tan(p.a);

function newPlayer(ch) {
  return { ch, x: 0, y: 0, vx: 0, vy: 0, f: 1, g: -1, j: 2, d: 0, st: 0, tm: 0, c: 0, s: 0, sp: 1, hm: 0, k: -1, u: 0, iv: 0,
    al: 1, fr: 0, pd: 0, ld: 0, cd: 0, jb: 0, ab: 0, pi: IDLE, tt: 0, cy: 0, dr: 0, sc: 0, by: -1, lf: 1 };
}
const PF = Object.keys(newPlayer(0));
const PLF = ['x', 'y', 'a', 'vy', 'av', 't'];
const EF = ['id', 'k', 'st', 'x', 'y', 'vx', 'vy', 'o', 't', 'g'];
const SF = ['tick', 'r', 'stop', 'phase', 'pt', 'rt', 'round', 'arena', 'twist', 'win', 'nid', 'nx'];

export function newMatch(chars, seed, opt = {}) {
  const S = { tick: 0, r: seed | 0, stop: 0, phase: 0, pt: 0, rt: 0, round: 0, arena: -1, twist: 0, win: -1, nid: 1, nx: 0,
    P: chars.map(newPlayer), L: [], E: [], ev: [] };
  startRound(S, opt.arena);
  return S;
}

function makePlatforms(S) {
  S.L = ARENA[S.arena].pl.map(p => ({ k: p.k, x0: p.x, y0: p.y, hw: p.hw, x: p.x, y: p.y, a: 0, vy: 0, av: 0, t: 0, ox: p.x, oy: p.y, oa: 0 }));
}

function startRound(S, arena) {
  S.round++;
  let a = arena ?? Math.floor(rnd(S) * ARENA.length);
  if (a === S.arena) a = (a + 1 + Math.floor(rnd(S) * (ARENA.length - 1))) % ARENA.length;
  S.arena = a;
  if (S.round === 1) S.twist = 0;
  else { const o = S.twist; S.twist = 1 + Math.floor(rnd(S) * (TWIST.length - 1)); if (S.twist === o) S.twist = 1 + (S.twist % (TWIST.length - 1)); }
  makePlatforms(S);
  S.E = []; S.phase = 0; S.pt = 170; S.rt = 0; S.stop = 0; S.win = -1; S.nx = 100;
  const sp = ARENA[a].sp;
  S.P.forEach((p, i) => {
    const keep = { ch: p.ch, sc: p.sc, pi: p.pi };
    const [x, l] = sp[(i + S.round - 1) % sp.length];
    Object.assign(p, newPlayer(0), keep, { x, y: S.L[l].y, g: l, f: x > 0 ? -1 : 1 });
    if (S.twist === 5) { p.k = 1; p.u = 99; }
    if (S.twist === 8) p.fr = 420;
  });
  S.ev.push({ t: 'round', n: S.round, a, w: S.twist });
}

function hit(S, q, qi, dmg, kb, dir, up, from, pow, kind) {
  if (!q.al || q.iv > 0) return false;
  q.d = Math.min(999, q.d + dmg * pow);
  let v = (kb * 0.6 + q.d * 0.07) * Math.pow(pow, 0.55) / CAST[q.ch].w;
  v *= 1 + 0.9 * escalation(S);
  if (S.twist === 3) v *= 1.25;
  v = Math.min(v, 34);
  const n = Math.hypot(1, up);
  q.vx = dir * v / n; q.vy = Math.max(v * up / n, 3.5);
  q.g = -1; q.st = Math.min(70, 8 + v * 1.35) | 0; q.tm = v > 12.5 ? 1 : 0;
  q.c = 0; q.s = 0; q.pd = 0; q.by = from; q.ld = 0; q.f = dir > 0 ? -1 : 1;
  if (q.j < 1) q.j = 1;
  if (v > 16 && q.k >= 0 && S.twist !== 5) { S.ev.push({ t: 'lose', q: qi, k: q.k, x: q.x, y: q.y }); q.k = -1; q.u = 0; }
  S.stop = Math.max(S.stop, Math.min(11, 1 + v * 0.36) | 0);
  S.ev.push({ t: 'hit', x: q.x - dir * 0.35, y: q.y + 1, v, k: kind, q: qi, o: from, dir });
  return true;
}

function boom(S, x, y, from) {
  S.ev.push({ t: 'boom', x, y });
  S.stop = Math.max(S.stop, 6);
  S.P.forEach((q, i) => {
    const dx = q.x - x, dy = q.y + 0.8 - y;
    if (q.al && Math.hypot(dx, dy) < 2.1) hit(S, q, i, 20, 11, dx < 0 ? -1 : 1, 1.05, from, 1, 4);
  });
  for (const l of S.L) if (l.k === 'b' && Math.abs(x - l.x) < l.hw + 0.5) { l.vy -= 2.4; l.av -= clamp((x - l.x) / l.hw, -1, 1) * 2; }
}

function spawn(S, k, st, x, y, vx, vy, o) {
  S.E.push({ id: S.nid++, k, st, x, y, vx, vy, o, t: 0, g: -1 });
}

// ---------- หนึ่งเฟรม ----------
export function step(S, inputs) {
  S.ev = [];
  S.tick++;
  // จำการกดไว้แม้อยู่ในช่วงหยุดภาพ จะได้ไม่รู้สึกว่าปุ่มไม่ติด
  S.P.forEach((p, i) => {
    const n = inputs[i] ?? IDLE, e = n & ~p.pi;
    if (e & 64) p.jb = 8;
    if (e & 128) p.ab = 8;
    if ((e & 256) && p.tt <= 0) { p.tt = 90; S.ev.push({ t: 'taunt', q: i, n: Math.floor(S.tick / 7) % 8 }); }
    p.pi = n;
  });
  if (S.stop > 0) { S.stop--; return S; }
  if (S.phase === 0) { if (--S.pt <= 0) { S.phase = 1; S.ev.push({ t: 'go' }); } }
  else if (S.phase === 1) S.rt++;
  else if (S.phase === 2) {
    S.pt--;
    if (S.pt === 163) {
      const a = S.P.findIndex(p => p.al);
      S.win = a;
      if (a >= 0) S.P[a].sc++;
      S.ev.push({ t: 'end', q: a, fin: a >= 0 && S.P[a].sc >= ROUND_WINS ? 1 : 0 });
    }
    if (S.pt <= 0) {
      if (S.P.some(p => p.sc >= ROUND_WINS)) { S.phase = 3; S.ev.push({ t: 'match', q: S.win }); }
      else { startRound(S); return S; }
    }
  }
  movePlatforms(S);
  for (let i = 0; i < S.P.length; i++) stepPlayer(S, S.P[i], i, S.phase === 0 ? IDLE : S.P[i].pi);
  pushApart(S);
  stepEntities(S);
  if (S.phase === 1) {
    spawnItems(S);
    if (S.P.filter(p => p.al).length <= 1) { S.phase = 2; S.pt = 175; }
  }
  return S;
}

function movePlatforms(S) {
  const t = S.tick * DT, amp = waveAmp(S);
  S.L.forEach((l, li) => {
    l.ox = l.x; l.oy = l.y; l.oa = l.a;
    let load = 0, tq = 0, any = false;
    for (const p of S.P) if (p.al && p.g === li) { const w = CAST[p.ch].w; load += w; tq += w * clamp((p.x - l.x) / l.hw, -1, 1); any = true; }
    if (l.k === 'b') {
      const slope = (wave(l.x + 1, t, amp) - wave(l.x - 1, t, amp)) / 2;
      l.av += (-(l.a - slope) * 26 - l.av * 3 - tq * 6.6 * (2.9 / (l.hw + 1))) * DT;
      l.a = clamp(l.a + l.av * DT, -0.36, 0.36);
      l.vy += ((l.y0 + wave(l.x, t, amp) - 0.13 * load - l.y) * 42 - l.vy * 5) * DT;
      l.y += l.vy * DT;
    } else if (l.k === 'm') {
      l.x = l.x0 + Math.sin(S.tick * 0.0125) * 3.7;
    } else if (l.k === 'd') {
      if (l.t < 80) l.t = any ? l.t + 1 : Math.max(0, l.t - 1);
      else if (++l.t > 230) l.t = 0;
      if (l.t === 80) S.ev.push({ t: 'seat', x: l.x, y: l.y });
      const down = l.t >= 80 && l.t < 200;
      l.y = toward(l.y, down ? -3 : l.y0, (down ? 13 : 5) * DT);
    }
  });
}

function stepPlayer(S, p, i, inp) {
  const C = CAST[p.ch], ax = ((inp & 31) - 8) / 8, dn = inp & 32, ah = inp & 128;
  for (const k of ['jb', 'ab', 'tt', 'iv', 'cd', 'dr', 'fr', 'cy']) if (p[k] > 0) p[k]--;
  if (!p.al) return ringOut(S, p, i, ax, ah);
  const turbo = S.twist === 7 ? 1.35 : 1, g = G * (S.twist === 2 ? 0.5 : 1);
  const free = p.st <= 0;
  if (p.st > 0) p.st--;
  if (free && p.g >= 0) p.tm = 0;

  // เดิน
  const busy = p.c > 0 || p.s > 0;
  let spd = 7.4 * C.sp * turbo * (p.fr > 0 ? 1.2 : 1) * (p.c > 6 ? 0.45 : 1);
  if (free && !p.pd) {
    let tx = ax * spd;
    if (p.g >= 0 && S.phase) { // เอียงมากพอถึงจะไหล (พื้นลื่นไหลเสมอ)
      const a = S.L[p.g].a, over = S.twist === 1 ? a : Math.sign(a) * Math.max(0, Math.abs(a) - 0.2);
      tx -= over * (S.twist === 1 ? 13 : 9);
    }
    p.vx = toward(p.vx, tx, (p.g >= 0 ? (S.twist === 1 ? 13 : 75) : 40) * DT);
    if (Math.abs(ax) > 0.2 && !p.s) p.f = ax > 0 ? 1 : -1;
  } else if (p.g >= 0) p.vx = toward(p.vx, 0, 26 * DT);

  // โดด
  if (p.jb > 0 && free && !p.pd && (p.g >= 0 || p.cy > 0 || p.j > 0)) {
    const ground = p.g >= 0 || p.cy > 0;
    p.vy = (ground ? 13.9 : 13) * C.jp * (S.twist === 2 ? 0.86 : 1);
    p.j = ground ? 1 : 0; p.g = -1; p.cy = 0; p.jb = 0;
    S.ev.push({ t: ground ? 'jump' : 'jump2', q: i, x: p.x, y: p.y });
  }
  if (!(inp & 64) && p.vy > 6 && free) p.vy -= 42 * DT; // ปล่อยเร็ว = โดดเตี้ย

  // กดลง: อยู่บนชั้นสูง = หล่นทะลุ, กลางอากาศ + ตี = ทิ้งก้น
  if (dn && free && p.g >= 0 && S.L[p.g].y0 > 2) { p.g = -1; p.dr = 12; p.y -= 0.12; p.vy = -2; }
  if (dn && free && p.g < 0 && p.ab > 0 && !p.pd) { p.pd = 1; p.vy = -4; p.vx *= 0.2; p.ab = 0; p.c = 0; p.s = 0; S.ev.push({ t: 'dive', q: i, x: p.x, y: p.y }); }
  if (p.pd) { p.vy -= 95 * DT; p.vx = toward(p.vx, 0, 30 * DT); }

  // โจมตี
  if (free && !p.pd) attack(S, p, i, ah);

  // ไฟจากพริก
  if (p.fr > 0 && S.tick % 5 === 0) S.P.forEach((q, qi) => {
    const dx = (q.x - p.x) * p.f;
    if (qi !== i && q.al && q.iv <= 0 && dx > 0 && dx < 2.7 && Math.abs(q.y - p.y) < 1.1) {
      q.d = Math.min(999, q.d + 1.3); q.vx += p.f * 2.3; q.by = i;
      if (S.tick % 15 === 0) S.ev.push({ t: 'burn', q: qi, x: q.x, y: q.y + 1 });
    }
  });

  // เคลื่อนที่และเหยียบพื้น
  const px = p.x, py = p.y;
  if (p.g >= 0) {
    const l = S.L[p.g];
    p.x += p.vx * DT + (l.x - l.ox);
    if (Math.abs(p.x - l.x) > l.hw + 0.12 || (l.k === 'd' && l.t >= 80 && l.t < 200)) { p.g = -1; p.cy = 6; p.vy = 0; if (p.j > 1) p.j = 1; }
    else { p.y = surf(l, p.x); p.vy = 0; p.j = 2; p.ld = 0; }
  }
  if (p.g < 0) {
    p.vy = Math.max(p.vy - g * DT, p.pd ? -27 : -21);
    if (!free) p.vx *= 0.994;
    if (px === p.x) p.x += p.vx * DT;
    p.y += p.vy * DT;
    if (!p.dr) for (let li = 0; li < S.L.length; li++) {
      const l = S.L[li];
      if (Math.abs(p.x - l.x) > l.hw + 0.12) continue;
      const was = l.oy + (px - l.ox) * Math.tan(l.oa), now = surf(l, p.x);
      if (py >= was - 0.1 && p.y <= now && p.vy <= 0.5) { land(S, p, i, l, li, now); break; }
    }
    // เกาะขอบ: เฉียดขอบเรือแล้วดันเข้าหา จะปีนขึ้นได้หนึ่งครั้ง
    if (p.g < 0 && !p.ld && free && !p.pd && p.vy < 0) for (const l of S.L) {
      const side = Math.sign(p.x - l.x), e = Math.abs(p.x - l.x) - l.hw, h = surf(l, l.x + side * l.hw) - p.y;
      if (e > -0.1 && e < 0.65 && h > 0 && h < 1.35 && ax * side < -0.3 && !(l.k === 'd' && l.t >= 80)) {
        p.ld = 1; p.vy = 10.5 * (S.twist === 2 ? 0.8 : 1); p.vx = -side * 3.5; S.ev.push({ t: 'grab', q: i, x: p.x, y: p.y }); break;
      }
    }
  }
  // ตกครั้งแรกของรอบ: โดนตะกวดงับก้น ดีดกลับขึ้นมาได้หนึ่งหน
  if (p.y < -0.35 && p.lf > 0 && Math.abs(p.x) <= 17) {
    p.lf = 0; p.d = Math.min(999, p.d + 12);
    const home = S.L.filter(l => l.y > 0 && l.k !== 'm').sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    S.ev.push({ t: 'chomp', q: i, x: clamp(p.x, -12, 12) });
    p.x = clamp(p.x, -12, 12); p.y = 0; p.vy = 18 * (S.twist === 2 ? 0.75 : 1); p.vx = clamp((home.x - p.x) * 1.5, -9, 9);
    p.st = 10; p.tm = 0; p.pd = 0; p.iv = 55; p.j = 2; p.ld = 0; p.s = 0; p.c = 0; p.g = -1; S.stop = 5;
    return;
  }
  if (p.y < -0.45 || Math.abs(p.x) > 17) {
    p.al = 0; S.ev.push({ t: 'splash', q: i, x: clamp(p.x, -12, 12), v: Math.abs(p.vy), o: p.by });
    p.x = clamp(p.x, -HALF, HALF); p.y = 0; p.vx *= 0.2; p.vy = 0; p.cd = 100; p.k = -1; p.c = 0; p.s = 0; p.fr = 0; p.g = -1; p.pd = 0; p.st = 0; p.tm = 0;
  }
}

function land(S, p, i, l, li, now) {
  const imp = -p.vy, off = clamp((p.x - l.x) / l.hw, -1, 1), w = CAST[p.ch].w;
  p.y = now;
  if (p.pd) {
    S.ev.push({ t: 'slam', q: i, x: p.x, y: p.y, b: l.k === 'b' ? 1 : 0 });
    S.stop = Math.max(S.stop, 4);
    if (l.k === 'b') { l.vy -= 3.4 * w; l.av -= off * 4.4 * w; }
    S.P.forEach((q, qi) => {
      if (qi === i || !q.al) return;
      const dx = q.x - p.x;
      if (Math.abs(dx) < 1.9 && Math.abs(q.y - p.y) < 1.1) hit(S, q, qi, 9, 7.5, dx < 0 ? -1 : 1, 1.4, i, w, 8);
      else if (l.k === 'b' && q.g === li && dx * off < 0) { q.vy = 13 * w; q.g = -1; q.j = 1; S.ev.push({ t: 'fling', q: qi, x: q.x, y: q.y }); } // ไม้กระดก
    });
    p.pd = 0; p.st = 11; p.vy = 0; p.vx = 0; p.g = li; return;
  }
  if (l.k === 'b') { l.vy -= imp * 0.055 * w; l.av -= off * imp * 0.075 * w; }
  if (p.tm && imp > 9 && p.st > 4) { p.vy = imp * 0.4; p.vx *= 0.75; S.ev.push({ t: 'bounce', q: i, x: p.x, y: p.y }); return; }
  p.g = li; p.vy = 0; p.j = 2;
  if (imp > 5) S.ev.push({ t: 'land', q: i, x: p.x, y: p.y, v: imp });
}

function attack(S, p, i, held) {
  if (p.k === ITEM.GUN) {
    if (held && p.u > 0) {
      p.u--; p.ab = 0;
      p.vx -= p.f * 0.13;
      let reach = 5.2, tgt = null;
      S.P.forEach((q, qi) => { const dx = (q.x - p.x) * p.f; if (qi !== i && q.al && q.iv <= 0 && dx > 0.2 && dx < reach && Math.abs(q.y - p.y) < 0.95) { reach = dx; tgt = q; } });
      if (tgt) { tgt.vx += p.f * (tgt.g >= 0 ? 1.75 : 0.85); tgt.by = i; tgt.d = Math.min(999, tgt.d + 0.12); }
      if (S.tick % 3 === 0) S.ev.push({ t: 'spray', q: i, x: p.x, y: p.y, f: p.f, r: reach });
    }
    if (p.u <= 0) { p.k = -1; S.ev.push({ t: 'lose', q: i, k: 6, x: p.x, y: p.y }); }
    return;
  }
  if (p.s > 0) {
    const w = SWING[p.k] || SWING[-1];
    p.s++;
    if (p.k === 3 || p.k === 4) {
      if (p.s === w.a + 1) {
        const c = p.sp - 1;
        if (p.k === 3) spawn(S, 3, 1, p.x + p.f * 0.7, p.y + 1.1, p.f * (15 + 5 * c), 0.6, i);
        else spawn(S, 4, 1, p.x + p.f * 0.7, p.y + 1.5, p.f * (8 + 7 * c) + p.vx * 0.3, 7 + 3 * c, i);
        S.ev.push({ t: 'throw', q: i, k: p.k, x: p.x, y: p.y });
        if (--p.u <= 0) { p.k = -1; p.s = 0; p.cd = 12; }
      }
    } else if (p.s > w.a && p.s <= w.b) {
      S.P.forEach((q, qi) => {
        const dx = (q.x - p.x) * p.f;
        if (qi === i || (p.hm >> qi) & 1 || dx < -0.45 || dx > w.rg || Math.abs(q.y - p.y) > 1.35) return;
        if (hit(S, q, qi, w.d, w.kb, p.f, w.up, i, p.sp, p.k)) { p.hm |= 1 << qi; if (p.k >= 0 && p.u < 90) p.u--; }
      });
      // ตีลูกที่ลอยมาให้สวนกลับได้
      for (const e of S.E) if (e.st === 1 && e.o !== i && Math.abs(e.y - p.y - 0.9) < 1.2 && (e.x - p.x) * p.f > -0.3 && (e.x - p.x) * p.f < w.rg) {
        e.o = i; e.vx = p.f * Math.max(13, Math.abs(e.vx)); e.vy = 5; e.t = 0; S.ev.push({ t: 'parry', x: e.x, y: e.y }); S.stop = 4;
      }
    }
    if (p.s > w.c) { p.s = 0; if (p.k >= 0 && p.k < 3 && p.u <= 0) { S.ev.push({ t: 'lose', q: i, k: p.k, x: p.x, y: p.y }); p.k = -1; } }
    return;
  }
  if (p.c === 0) { if (p.ab > 0 && !p.cd) { p.c = 1; p.ab = 0; } else return; }
  if (held && p.c < 80) { p.c++; if (p.c === 40) S.ev.push({ t: 'full', q: i }); return; }
  p.sp = 1 + 1.15 * clamp((p.c - 8) / 32, 0, 1);
  p.c = 0; p.s = 1; p.hm = 0;
  if (p.g < 0 && p.k < 3) p.vy = Math.max(p.vy, 1.5);
  else if (p.k < 3) p.vx += p.f * 3.2 * p.sp;
  S.ev.push({ t: 'swing', q: i, k: p.k, x: p.x, y: p.y, w: p.sp });
}

// ตกน้ำแล้วไม่ต้องนั่งดูเฉย: ลอยห่วงยางขว้างมะพร้าวป่วนคนที่เหลือ
function ringOut(S, p, i, ax, held) {
  p.vx = toward(p.vx, ax * 4.2, 9 * DT);
  p.x = clamp(p.x + p.vx * DT, -HALF, HALF); p.y = 0;
  if (Math.abs(ax) > 0.2) p.f = ax > 0 ? 1 : -1;
  if (S.phase !== 1 || p.cd > 0) { p.c = 0; return; }
  if (p.c === 0) { if (p.ab > 0) { p.c = 1; p.ab = 0; } return; }
  if (held && p.c < 40) { p.c++; return; }
  const pw = p.c / 40; p.c = 0; p.cd = 105;
  const dir = Math.abs(ax) > 0.2 ? Math.sign(ax) : (p.x > 0 ? -1 : 1);
  spawn(S, ITEM.COCO, 1, p.x, 0.8, dir * (3 + 6 * pw), 15.5 + 3 * pw, i);
  S.ev.push({ t: 'throw', q: i, k: 7, x: p.x, y: 0 });
}

function pushApart(S) {
  for (let i = 0; i < S.P.length; i++) for (let j = i + 1; j < S.P.length; j++) {
    const a = S.P[i], b = S.P[j];
    if (!a.al || !b.al || Math.abs(a.y - b.y) > 1.2) continue;
    const dx = b.x - a.x, o = 0.8 - Math.abs(dx);
    if (o > 0) { const s = (dx < 0 ? -1 : 1) * o * 0.14; a.x -= s; b.x += s; }
  }
}

function spawnItems(S) {
  const esc = escalation(S);
  if ((S.twist === 4 && S.rt % 85 === 40) || (esc > 0 && S.rt % Math.round(110 - 50 * esc) === 0))
    spawn(S, 4, 1, (rnd(S) * 2 - 1) * 7, 13, 0, -3, -1);
  if (--S.nx > 0 || S.E.filter(e => e.st === 0).length >= 3) return;
  S.nx = 190 + Math.floor(rnd(S) * 150);
  const up = S.L.filter(l => l.k !== 'm'), l = up[Math.floor(rnd(S) * up.length)];
  spawn(S, Math.floor(rnd(S) * 7), 0, l.x + (rnd(S) * 1.5 - 0.75) * l.hw, 11, 0, -3, -1);
}

function stepEntities(S) {
  for (const e of S.E) {
    e.t++;
    const ox = e.x, oy = e.y;
    if (e.st === 0) {
      if (e.g >= 0) {
        const l = S.L[e.g];
        e.vx = toward(e.vx - Math.sin(l.a) * 5 * DT, 0, 0.9 * DT);
        e.x += e.vx * DT + l.x - l.ox; e.y = surf(l, e.x);
        if (Math.abs(e.x - l.x) > l.hw || (l.k === 'd' && l.t >= 80)) e.g = -1, e.vy = 0;
      } else {
        e.vy = Math.max(e.vy - 9 * DT, -4.6); e.x += e.vx * DT; e.y += e.vy * DT;
        S.L.forEach((l, li) => { if (e.g < 0 && Math.abs(e.x - l.x) < l.hw && oy >= surf(l, ox) - 0.12 && e.y <= surf(l, e.x)) { e.g = li; e.y = surf(l, e.x); } });
      }
      if (S.phase === 1) for (let i = 0; i < S.P.length; i++) {
        const p = S.P[i];
        if (!p.al || p.st > 0 || p.s || p.c || Math.abs(p.x - e.x) > 0.85 || Math.abs(p.y + 0.6 - e.y) > 1.2) continue;
        if (e.k === ITEM.CHILI) { p.fr = 330; e.t = 1e6; S.ev.push({ t: 'chili', q: i, x: p.x, y: p.y }); break; }
        if (p.k < 0) { p.k = e.k; p.u = USES[e.k]; p.cd = 5; e.t = 1e6; S.ev.push({ t: 'pick', q: i, k: e.k, x: p.x, y: p.y }); break; }
      }
      if (e.t > 900 && e.t < 1e6) e.t = 1e6;
    } else {
      if (e.k === ITEM.SANDAL) {
        const o = S.P[e.o];
        e.vx -= Math.sign(e.vx || 1) * (e.t < 34 ? 27 : -27) * DT;
        if (e.t === 34) e.vx = -(e.vx > 0 ? 1 : -1) * 3;
        e.vy *= 0.96;
        if (e.t > 100) e.t = 1e6;
        if (e.t > 36 && o && o.al && Math.hypot(o.x - e.x, o.y + 1 - e.y) < 1) e.t = 1e6;
      } else e.vy -= (e.k === 4 && e.o < 0 ? 13 : 27) * DT;
      e.x += e.vx * DT; e.y += e.vy * DT;
      let dead = false;
      for (let i = 0; i < S.P.length && !dead && e.t < 1e6; i++) {
        const q = S.P[i];
        if (!q.al || i === e.o || Math.abs(q.x - e.x) > 0.75 || Math.abs(q.y + 0.9 - e.y) > 1.15) continue;
        if (e.k === 4) { boom(S, e.x, e.y, e.o); dead = true; }
        else if (e.k === 7) { if (e.vy < 6) { hit(S, q, i, 6, 6.5, Math.sign(e.vx) || 1, 0.9, e.o, 1, 7); dead = true; } }
        else if (hit(S, q, i, 8, 7, Math.sign(e.vx) || 1, 0.7, e.o, 1, 3)) { if (e.t < 34) { e.t = 33; } else dead = true; }
      }
      if (!dead && e.k !== 3 && e.vy < 0) for (const l of S.L)
        if (Math.abs(e.x - l.x) < l.hw && oy >= surf(l, ox) - 0.15 && e.y <= surf(l, e.x)) {
          if (e.k === 4) boom(S, e.x, e.y, e.o); else S.ev.push({ t: 'crack', x: e.x, y: e.y });
          dead = true; break;
        }
      if (dead) e.t = 1e6;
    }
    if (e.y < -0.3 && e.t < 1e6) { e.t = 1e6; S.ev.push({ t: 'plop', x: e.x }); }
  }
  S.E = S.E.filter(e => e.t < 1e6);
}

// ---------- ส่งข้ามเครื่อง ----------
const q3 = v => Math.round(v * 1000) / 1000;
export function pack(S) {
  return [SF.map(k => S[k]), S.P.map(p => PF.map(k => q3(p[k]))), S.L.map(l => PLF.map(k => q3(l[k]))), S.E.map(e => EF.map(k => q3(e[k])))];
}
export function unpack(a) {
  const S = { ev: [] };
  const num = v => (Number.isFinite(v) ? v : 0);
  SF.forEach((k, i) => (S[k] = num(a[0][i])));
  S.arena = clamp(S.arena | 0, 0, ARENA.length - 1); S.twist = clamp(S.twist | 0, 0, TWIST.length - 1);
  S.P = a[1].slice(0, 4).map(r => { const p = {}; PF.forEach((k, i) => (p[k] = num(r[i]))); p.ch = clamp(p.ch | 0, 0, CAST.length - 1); return p; });
  makePlatforms(S);
  S.L.forEach((l, li) => { PLF.forEach((k, i) => (l[k] = num(a[2][li]?.[i]))); l.ox = l.x; l.oy = l.y; l.oa = l.a; });
  S.E = a[3].slice(0, 40).map(r => { const e = {}; EF.forEach((k, i) => (e[k] = num(r[i]))); return e; });
  return S;
}
