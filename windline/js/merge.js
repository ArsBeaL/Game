// Joins indexed geometries that share the same attributes.
import * as THREE from 'three';
export function mergeGeometries(list) {
  const g = new THREE.BufferGeometry(), names = Object.keys(list[0].attributes); let nv = 0, ni = 0; for (const q of list) { nv += q.attributes.position.count; ni += q.index.count; }
  for (const n of names) { const a = list[0].attributes[n], out = new a.array.constructor(nv * a.itemSize); let o = 0; for (const q of list) { out.set(q.attributes[n].array, o); o += q.attributes[n].array.length; } g.setAttribute(n, new THREE.BufferAttribute(out, a.itemSize, a.normalized)); }
  const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, b = 0; for (const q of list) { const a = q.index.array; for (let i = 0; i < a.length; i++) I[o++] = a[i] + b; b += q.attributes.position.count; }
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.userData.shared = true; return g;
}
