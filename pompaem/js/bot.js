// บอท: อ่านสถานะแล้วกดปุ่มเหมือนคน (ไม่โกงฟิสิกส์)
import { packInput, surf, swingOf, IDLE } from './sim.js';

export const newBot = (skill = 0.6) => ({ skill, t: 0, ax: 0, jump: 0, atk: 0, down: 0, hold: 0, mood: Math.random(), goal: null });

const over = (S, x) => S.L.some(l => Math.abs(x - l.x) < l.hw + 0.05 && l.y > 0 && !(l.k === 'd' && l.t > 60));

export function botInput(S, me, b) {
  const p = S.P[me];
  if (S.phase !== 1) return IDLE;
  if (b.jump > 0) b.jump--;
  if (b.hold > 0) b.hold--;
  if (!p.al) { // ลอยน้ำ: หาเป้าแล้วขว้าง
    const q = S.P.find(o => o.al && Math.abs(o.x - p.x) > 1.5) || S.P.find(o => o.al);
    if (!q) return IDLE;
    if (p.cd <= 0 && p.c === 0 && Math.random() < 0.02) b.hold = Math.min(38, Math.abs(q.x - p.x) * 5);
    return packInput(Math.sign(q.x - p.x) * 0.5, 0, 0, b.hold > 0);
  }
  if (p.st > 0) return IDLE;
  const on = p.g >= 0 ? S.L[p.g] : null;

  // หลุดออกนอกพื้น: กลับก่อนอย่างอื่น
  if (!on && !over(S, p.x)) {
    const l = S.L.filter(l => l.y > 0 && !(l.k === 'd' && l.t > 60)).sort((a, c) => cost(p, a) - cost(p, c))[0];
    const dx = l.x - p.x;
    if (b.jump <= 0 && p.j > 0 && p.vy < -2 && p.y < surf(l, l.x) + 0.6) b.jump = 14;
    return packInput(Math.sign(dx), 0, b.jump > 3, 0);
  }

  if (--b.t <= 0) { // คิดใหม่เป็นจังหวะ ฝีมือยิ่งสูงยิ่งคิดถี่
    b.t = 5 + Math.floor((1 - b.skill) * 16 * Math.random());
    const foes = S.P.filter((o, i) => i !== me && o.al).sort((a, c) => dist(p, a) - dist(p, c));
    const foe = foes[0];
    const it = p.k < 0 && S.E.filter(e => e.st === 0 && e.y < 6).sort((a, c) => dist(p, a) - dist(p, c))[0];
    b.goal = null; b.foe = foe ? S.P.indexOf(foe) : -1;
    if (it && (!foe || dist(p, it) < dist(p, foe) + 3)) b.goal = it.x;
    else if (foe) { const far = p.k === 6 ? 3 : p.k === 3 || p.k === 4 ? 4 : 1.1; b.goal = foe.x + (p.x < foe.x ? -far : far); }
    b.wob = (Math.random() - 0.5) * (1 - b.skill) * 2;
    const danger = S.E.some(e => e.st === 1 && e.o !== me && Math.hypot(e.x + e.vx * 0.25 - p.x, e.y + e.vy * 0.25 - p.y - 1) < 1.7);
    if (danger && Math.random() < b.skill) b.jump = 14;
  }
  let ax = 0, down = 0;
  const foe = b.foe >= 0 ? S.P[b.foe] : null;
  if (b.goal !== null) { const dx = b.goal + (b.wob || 0) - p.x; ax = Math.abs(dx) > 0.3 ? Math.sign(dx) : 0; }
  if (foe && foe.y > p.y + 1.6 && Math.abs(foe.x - p.x) < 3 && on && b.jump <= 0 && Math.random() < 0.06) b.jump = 16;
  if (foe && on && on.y0 > 2 && foe.y < p.y - 1.5 && Math.random() < 0.08) down = 1;
  if (on && on.k === 'd' && on.t > 45) { ax = -Math.sign(p.x); b.jump = b.jump || 14; }

  // ระวังขอบ: กระโดดข้ามถ้ามีที่ลง ไม่งั้นเบรก
  if (on && ax) {
    const edge = on.hw - (p.x - on.x) * ax;
    if (edge < 0.8 && !over(S, p.x + ax * 0.9)) {
      const go = [2, 3, 4, 5].some(d => over(S, p.x + ax * d)) && b.goal !== null && (b.goal - on.x) * ax > on.hw;
      if (go) { if (b.jump <= 0) b.jump = 16; } else ax = -ax * 0.4;
    }
  }
  if (!on && p.vy < 0 && p.j > 0 && b.jump <= 0 && !over(S, p.x + p.vx * 0.3)) b.jump = 14;

  // ตี
  let atk = b.hold > 0;
  if (foe) {
    const dx = foe.x - p.x, ady = Math.abs(foe.y - p.y), face = Math.sign(dx) === p.f;
    const rg = p.k === 6 ? 4.8 : p.k === 3 ? 6 : p.k === 4 ? 6 : swingOf(p.k).rg;
    if (ady < 1.2 && Math.abs(dx) < rg) {
      if (!face) ax = Math.sign(dx) * 0.4;
      else if (p.k === 6) atk = true;
      else if (b.hold <= 0 && !p.c && !p.s && Math.random() < 0.05 + 0.2 * b.skill) b.hold = 2 + (Math.random() < 0.4 ? Math.random() * 38 : 0), atk = true;
    }
    if (!on && foe.y < p.y - 1.5 && Math.abs(dx) < 1.1 && over(S, p.x) && Math.random() < 0.1 * b.skill) { down = 1; atk = p.pi & 128 ? false : true; b.hold = 0; }
  }
  return packInput(ax, down, b.jump > 3, atk);
}
const dist = (a, c) => Math.abs(a.x - c.x) + Math.abs(a.y - c.y) * 1.3;
const cost = (p, l) => Math.max(0, Math.abs(l.x - p.x) - l.hw) + Math.max(0, l.y - p.y - 2) * 3;
