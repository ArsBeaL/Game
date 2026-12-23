import test from 'node:test';
import assert from 'node:assert/strict';
import { newMatch, step, pack, unpack, packInput, ARENA, CAST, IDLE, ROUND_WINS } from '../js/sim.js';
import { newBot, botInput } from '../js/bot.js';

const play = (n, seed, max = 60 * 600, each) => {
  const S = newMatch(Array.from({ length: n }, (_, i) => (seed + i) % CAST.length), seed), B = S.P.map(() => newBot(0.7));
  for (let t = 0; t < max && S.phase !== 3; t++) { step(S, S.P.map((_, i) => botInput(S, i, B[i]))); each?.(S, t); }
  return S;
};

test('ยืนเฉยๆ บนทุกฉากแล้วไม่ตกน้ำเอง', () => {
  for (let a = 0; a < ARENA.length; a++) for (const n of [2, 4]) {
    const S = newMatch([0, 1, 2, 3].slice(0, n), 7, { arena: a });
    for (let t = 0; t < 170 + 60 * 8; t++) { S.nx = 999; step(S, S.P.map(() => IDLE)); }
    assert.ok(S.P.every(p => p.al && p.lf), 'ฉาก ' + ARENA[a].name);
  }
});

test('ทุกแมตช์จบ และแชมป์ชนะครบรอบ', () => {
  for (let s = 0; s < 24; s++) {
    const S = play(2 + (s % 3), s * 131, undefined, S => { for (const p of S.P) assert.ok(Number.isFinite(p.x + p.y + p.vx + p.vy)); });
    assert.equal(S.phase, 3); assert.equal(Math.max(...S.P.map(p => p.sc)), ROUND_WINS);
  }
});

test('ส่งสถานะข้ามเครื่องแล้วเดินต่อได้ผลแทบเหมือนเดิม', () => {
  let n = 0, far = 0;
  play(4, 99, 60 * 60, (S, t) => {
    if (t % 97) return;
    const a = unpack(JSON.parse(JSON.stringify(pack(S)))), b = structuredClone(S), inp = S.P.map(p => p.pi);
    for (let i = 0; i < 12; i++) { step(a, inp); step(b, inp); }
    if (a.round !== b.round) return;
    a.P.forEach((p, i) => { n++; if (Math.hypot(p.x - b.P[i].x, p.y - b.P[i].y) > 0.15) far++; });
  });
  assert.ok(n > 80); assert.ok(far / n < 0.03, `${far}/${n}`);
});

test('ข้อมูลจากเครือข่ายที่เพี้ยนไม่ทำให้พัง', () => {
  const m = pack(newMatch([0, 1], 1)); m[0][7] = 99; m[0][8] = 'x'; m[1][0][0] = -4; m[3] = Array(500).fill([1, 2, 0, null]);
  const S = unpack(JSON.parse(JSON.stringify(m)));
  for (let i = 0; i < 30; i++) step(S, []);
  assert.ok(S.E.length <= 41);
});

test('ตกน้ำครั้งแรกดีดกลับ ครั้งที่สองออก', () => {
  const S = newMatch([0, 1, 2], 3, { arena: 0 }); while (S.phase === 0) step(S, []);
  const p = S.P[0]; p.x = 3.5; p.g = -1; p.y = -0.3; p.vy = -5; step(S, []);
  assert.ok(p.al && !p.lf && p.vy > 10);
  S.stop = 0; p.y = -0.4; p.vy = -5; p.x = 9; step(S, []); assert.equal(p.al, 0);
});

test('ปุ่มกดอัดและแกะได้ตรง', () => { assert.equal(packInput(0), IDLE); assert.equal(packInput(-1) & 31, 0); assert.equal(packInput(1, 1, 1, 1, 1) & 31, 16); });
