// Loads the texture arrays, the shared noise and the Blender models.
import * as THREE from 'three';
import { U, NOISE_N } from './materials.js';
async function pixels(url) {
  const b = await (await fetch(url)).blob(); try { return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; }
}
function arrayTex(img, size, srgb, aniso) {
  const K = 4, w = img.width / K, n = Math.round(img.height / w) * K, c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }), out = new Uint8Array(size * size * 4 * n);
  for (let i = 0; i < n; i++) {
    x.save(); x.scale(1, -1); x.drawImage(img, i % K * w, (i / K | 0) * w, w, w, 0, -size, size, size); x.restore();
    out.set(x.getImageData(0, 0, size, size).data, i * size * size * 4);
  }
  const t = new THREE.DataArrayTexture(out, size, size, n);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniso; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image = { data: null, width: size, height: size, depth: n }; t.onUpdate = null; }; return t;
}
/** Tileable noise: R soft gusts, G cloud fbm, B fine grain, A ridges. Kept on the CPU too, so physics and picture share the wind. */
export function makeNoise() {
  const N = NOISE_N, d = new Uint8Array(N * N * 4), ch = [];
  let s = 1337; const rnd = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
  const layer = (cells, oct, gain) => {
    const o = new Float32Array(N * N); let amp = 1;
    for (let k = 0; k < oct; k++) {
      const c = cells << k, g = Float32Array.from({ length: c * c }, rnd);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / N * c, fy = y / N * c, x0 = fx | 0, y0 = fy | 0; let u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const x1 = (x0 + 1) % c, y1 = (y0 + 1) % c, a = g[y0 * c + x0], b = g[y0 * c + x1], e = g[y1 * c + x0], f = g[y1 * c + x1];
        o[y * N + x] += amp * (a + (b - a) * u + (e - a + (a - b - e + f) * u) * v);
      }
      amp *= gain;
    }
    let lo = 1e9, hi = -1e9; for (const v of o) { if (v < lo) lo = v; if (v > hi) hi = v; }
    for (let i = 0; i < o.length; i++) o[i] = (o[i] - lo) / (hi - lo); return o;
  };
  ch.push(layer(6, 3, .45), layer(4, 6, .55), layer(32, 3, .6), layer(8, 5, .5));
  for (let i = 0; i < N * N; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = ch[c][i] * 255; d[i * 4 + 3] = 255 * (1 - Math.abs(ch[3][i] * 2 - 1)); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  t.gust = (x, z) => { let u = x / 420 * N - .5, v = z / 420 * N - .5; const x0 = Math.floor(u), y0 = Math.floor(v); u -= x0; v -= y0; const w = (a, b) => d[((b % N + N) % N * N + (a % N + N) % N) * 4] / 255; return (w(x0, y0) * (1 - u) + w(x0 + 1, y0) * u) * (1 - v) + (w(x0, y0 + 1) * (1 - u) + w(x0 + 1, y0 + 1) * u) * v; };
  return t;
}
export async function loadCore(base = 'assets/', { size = 512, aniso = 4, progress = () => { } } = {}) {
  U.uNoise.value ||= makeNoise(); const hd = size > 512; if (loadCore.size === size) return; loadCore.size = size;
  const [a, n, m] = await Promise.all([pixels(base + (hd ? 'hdA.webp' : 'matA.webp')).then(x => (progress(1), x)), pixels(base + (hd ? 'hdN.webp' : 'matN.webp')).then(x => (progress(1), x)), fetch(base + 'mat.json').then(r => r.json())]);
  U.uMatA.value?.dispose(); U.uMatN.value?.dispose(); U.uMatA.value = arrayTex(a, size, true, aniso); U.uMatN.value = arrayTex(n, size, false, aniso); a.close?.(); n.close?.();
  const lin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
  m.mean.forEach((c, i) => U.uMean.value[i].set(lin(c[0]) * 1.06 + .004, lin(c[1]) * 1.06 + .004, lin(c[2]) * 1.06 + .004));
}
async function gunzip(u8) {
  if (window.DecompressionStream) return new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const f = await import('./lib/fflate.js'), o = f.gunzipSync(u8); return o.buffer.slice(o.byteOffset, o.byteOffset + o.byteLength);
}
async function unz(url) { const r = await fetch(url); if (!r.ok) throw new Error('โหลดไฟล์ไม่สำเร็จ ' + url); const s = atob((await r.json()).z), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); return gunzip(u8); }
export const unpackJson = async url => JSON.parse(new TextDecoder().decode(new Uint8Array(await unz(url))));
/** Reads the compact models written by the Blender scripts: gzip, base64, JSON. */
export async function loadBin(url) {
  const buf = await unz(url), jl = new Uint32Array(buf, 0, 1)[0], man = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jl))), o = 4 + jl, mesh = {};
  for (const m of man.meshes) {
    const g = new THREE.BufferGeometry(), n = m.nv, q = new Int16Array(buf, o + m.pos, n * 4), p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = q[i * 4 + k] / 32767 * m.e + m.c[k];
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, o + m.nor, n * 4), 4, true));
    const c = new Uint8Array(buf, o + m.col, n * 4), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c[i * 4] / 255; a[i * 3 + 1] = c[i * 4 + 1] / 32; a[i * 3 + 2] = c[i * 4 + 2] / 255; }
    g.setAttribute('acol', new THREE.BufferAttribute(a, 3));
    if (m.uv != null) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, o + m.uv, n * 2), 2, true));
    if (m.ski != null) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, o + m.ski, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, o + m.skw, n * 4), 4, true)); }
    g.setIndex(new THREE.BufferAttribute(m.i32 ? new Uint32Array(buf, o + m.idx, m.ni) : new Uint16Array(buf, o + m.idx, m.ni), 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.shared = true;
    mesh[m.n] = { geo: g, parent: m.p, at: new THREE.Vector3().fromArray(m.at), name: m.n };
  }
  const anchors = {}; for (const k in man.anchors) anchors[k] = new THREE.Vector3().fromArray(man.anchors[k]);
  return { mesh, anchors, extra: man.extra || {}, children: p => Object.values(mesh).filter(m => m.parent === p) };
}
