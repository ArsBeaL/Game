// External ballistics: point-mass model, G7 drag curve, layered wind,
// air density, spin drift (Litz fit) and Coriolis. SI units, Y is up.
const G7 = [0,.1198,.05,.1197,.1,.1196,.15,.1194,.2,.1193,.3,.1194,.4,.1193,.5,.1194,.6,.1194,.65,.1197,.7,.1202,.725,.1207,
.75,.1215,.775,.1226,.8,.1242,.825,.1266,.85,.1306,.875,.1368,.9,.1464,.925,.166,.95,.2054,.975,.2993,1,.3803,1.025,.4015,
1.05,.4043,1.075,.4034,1.1,.4014,1.125,.3987,1.15,.3955,1.2,.3884,1.25,.381,1.3,.3732,1.35,.3657,1.4,.358,1.5,.344,1.55,.3376,
1.6,.3315,1.65,.326,1.7,.3209,1.75,.316,1.8,.3117,1.85,.3078,1.9,.3042,1.95,.301,2,.298,2.05,.2951,2.1,.2922,2.15,.2892,
2.2,.2864,2.25,.2835,2.3,.2807,2.35,.2779,2.4,.2752,2.45,.2725,2.5,.2697,2.55,.267,2.6,.2643,2.65,.2615,2.7,.2588,2.75,.2561,
2.8,.2533,2.85,.2506,2.9,.2479,2.95,.2451,3,.2424,3.1,.2368,3.2,.2313,3.3,.2258,3.4,.2205,3.5,.2154,4,.1935,5,.1643];
const N = 512, MMAX = 4.5, CD = new Float32Array(N + 1);
for (let i = 0; i <= N; i++) {
  const m = i / N * MMAX; let k = 0;
  while (G7[k + 2] < m) k += 2;
  const t = (m - G7[k]) / (G7[k + 2] - G7[k]);
  CD[i] = G7[k + 1] + (G7[k + 3] - G7[k + 1]) * t;
}
export const G = 9.80665;

/** Air from temperature (°C), altitude (m) and relative humidity (0..1). */
export function makeAir(tempC = 15, altM = 0, rh = .5) {
  const T = tempC + 273.15;
  const p = 101325 * Math.pow(1 - 2.25577e-5 * altM, 5.25588);
  const pv = rh * 610.78 * Math.exp(17.27 * tempC / (tempC + 237.3));
  const rho = (p - pv) / (287.058 * T) + pv / (461.495 * T);
  return { tempC, altM, rho, sound: 331.3 * Math.sqrt(T / 273.15), pressure: p / 100 };
}

/** Drag deceleration per metre/second of airspeed: a = k * v. */
export function dragK(speed, bcG7, air) {
  const x = Math.min(N - .001, speed / air.sound / MMAX * N), i = x | 0;
  const cd = CD[i] + (CD[i + 1] - CD[i]) * (x - i);
  return .5 * air.rho * cd * (Math.PI / 4) / (bcG7 * 703.07) * speed;
}

/** Gyroscopic stability (Miller), corrected for speed and air. */
export function stability(am, air) {
  const d = am.cal, l = am.len / d, t = am.twist / d;
  const s = 30 * am.gr / (t * t * d * d * d * l * (1 + l * l));
  return s * Math.cbrt(am.mv * 3.28084 / 2800) * (1.225 / air.rho);
}
/** Spin drift in metres for time of flight t. */
export const spinDrift = (sg, t) => 1.25 * (sg + 1.2) * Math.pow(Math.max(0, t), 1.83) * .0254;

const w = { x: 0, y: 0, z: 0 };
export class Bullet {
  constructor(p, v, am, env) {
    this.x = p.x; this.y = p.y; this.z = p.z;
    this.vx = v.x; this.vy = v.y; this.vz = v.z;
    this.am = am; this.env = env; this.t = 0; this.dist = 0; this.spin = 0;
    const h = Math.hypot(v.x, v.z) || 1;
    this.rx = -v.z / h; this.rz = v.x / h;           // horizontal right of the line of fire
    this.sg = stability(am, env.air); this.alive = true;
  }
  get speed() { return Math.hypot(this.vx, this.vy, this.vz); }
  energy() { const s = this.speed; return .5 * this.am.gr * 6.479891e-5 * s * s; }
  step(dt) {
    const e = this.env, bc = this.am.bc;
    e.wind(this.x, this.y, this.z, e.time || 0, w);
    const o = e.omega;
    const acc = (vx, vy, vz) => {
      const ax = vx - w.x, ay = vy - w.y, az = vz - w.z, s = Math.hypot(ax, ay, az), k = dragK(s, bc, e.air);
      let X = -k * ax, Y = -k * ay - G, Z = -k * az;
      if (o) { X -= 2 * (o.y * vz - o.z * vy); Y -= 2 * (o.z * vx - o.x * vz); Z -= 2 * (o.x * vy - o.y * vx); }
      return [X, Y, Z];
    };
    const a = acc(this.vx, this.vy, this.vz);
    const mx = this.vx + a[0] * dt / 2, my = this.vy + a[1] * dt / 2, mz = this.vz + a[2] * dt / 2;
    const b = acc(mx, my, mz);
    this.x += mx * dt; this.y += my * dt; this.z += mz * dt;
    this.vx += b[0] * dt; this.vy += b[1] * dt; this.vz += b[2] * dt;
    this.t += dt;
    const sd = spinDrift(this.sg, this.t), ds = sd - this.spin; this.spin = sd;
    this.x += this.rx * ds; this.z += this.rz * ds;
    this.dist += Math.hypot(mx, my, mz) * dt;
  }
}

/**
 * Firing table for one load in one atmosphere, flat ground, no wind and one
 * m/s of full-value wind. Angles in mils, for a zero at `zero` metres.
 */
export function makeTable(am, air, zero = 100, sightH = .055, max = 1600, stepM = 25) {
  const run = (wx, elev) => {
    const env = { air, wind: (x, y, z, t, o) => { o.x = wx; o.y = 0; o.z = 0; }, omega: null };
    const b = new Bullet({ x: 0, y: -sightH, z: 0 }, { x: 0, y: am.mv * Math.sin(elev), z: -am.mv * Math.cos(elev) }, am, env);
    b.sg = -1.2;                                        // spin handled separately
    const out = []; let px = b.x, py = b.y, pz = 0, pt = 0, next = stepM;
    while (next <= max && b.t < 9) {
      px = b.x; py = b.y; pz = -b.z; pt = b.t; b.step(.002);
      while (-b.z >= next && next <= max) {
        const f = (next - pz) / (-b.z - pz);
        out.push({ d: next, x: px + (b.x - px) * f, y: py + (b.y - py) * f, t: pt + (b.t - pt) * f, v: b.speed }); next += stepM;
      }
      if (b.y < -400) break;
    }
    return out;
  };
  let e = .001;
  for (let i = 0; i < 6; i++) { const r = run(0, e).find(q => q.d >= zero); e -= Math.atan2(r.y, r.d); }
  const still = run(0, e), windy = run(1, e), sg = stability(am, air);
  const rows = still.map((r, i) => ({
    d: r.d, drop: -r.y / r.d * 1000, wind: (windy[i] ? windy[i].x : 0) / r.d * 1000,
    spin: spinDrift(sg, r.t) / r.d * 1000, t: r.t, v: r.v
  }));
  const at = d => {
    const f = Math.max(0, Math.min(rows.length - 1.001, d / stepM - 1)), i = Math.floor(f), k = f - i, A = rows[i], B = rows[i + 1] || A, m = {};
    for (const q in A) m[q] = A[q] + (B[q] - A[q]) * k;
    return m;
  };
  return { rows, at, zeroAngle: e, zero, sightH, max: rows.length ? rows[rows.length - 1].d : 0 };
}
