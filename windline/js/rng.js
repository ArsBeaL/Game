// Seeded randomness and value/simplex noise.
export function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; }
export class Rng {
  constructor(seed) { this.s = typeof seed === 'number' ? seed >>> 0 : hash(seed); for (let i = 0; i < 4; i++) this.f(); }
  f() { let t = this.s += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  r(a, b) { return a + (b - a) * this.f(); }
  i(a, b) { return Math.floor(this.r(a, b + 1)); }
  pick(a) { return a[Math.floor(this.f() * a.length)]; }
  w(list) { let t = 0; for (const x of list) t += x[1]; let q = this.f() * t; for (const x of list) if ((q -= x[1]) <= 0) return x[0]; return list[0][0]; }
  n() { return Math.sqrt(-2 * Math.log(1 - this.f())) * Math.cos(6.283185 * this.f()); }
  chance(p) { return this.f() < p; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}
export function simplex(seed) {
  const r = new Rng(seed), p = new Uint8Array(512), a = [...Array(256).keys()]; r.shuffle(a); for (let i = 0; i < 512; i++) p[i] = a[i & 255];
  const gx = [1, -1, 1, -1, 1.4142, -1.4142, 0, 0], gy = [1, 1, -1, -1, 0, 0, 1.4142, -1.4142], F = .3660254, G = .2113249;
  const f = (x, y) => {
    const s = (x + y) * F, i = Math.floor(x + s), j = Math.floor(y + s), t = (i + j) * G, x0 = x - i + t, y0 = y - j + t, o = x0 > y0 ? 1 : 0, x1 = x0 - o + G, y1 = y0 - 1 + o + G, x2 = x0 - 1 + 2 * G, y2 = y0 - 1 + 2 * G, a = i & 255, b = j & 255;
    const c = (h, x, y) => { let t = .5 - x * x - y * y; if (t < 0) return 0; t *= t; return t * t * (gx[h & 7] * x + gy[h & 7] * y); };
    return 49 * (c(p[a + p[b]], x0, y0) + c(p[a + o + p[b + 1 - o]], x1, y1) + c(p[a + 1 + p[b + 1]], x2, y2));
  };
  f.fbm = (x, y, o = 5, g = .5, l = 2.03) => { let s = 0, m = 1, n = 0; for (let k = 0; k < o; k++) { s += f(x, y) * m; n += m; m *= g; const q = x; x = x * l + 17.3; y = y * l - q * .0001 - 9.1; } return s / n; };
  f.ridge = (x, y, o = 5, g = .5) => { let s = 0, m = 1, n = 0, w = 1; for (let k = 0; k < o; k++) { let v = 1 - Math.abs(f(x, y)); v *= v * w; w = Math.min(1, Math.max(0, v * 1.8)); s += v * m; n += m; m *= g; x = x * 2.07 + 31; y = y * 2.07 - 11; } return s / n; };
  return f;
}
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
