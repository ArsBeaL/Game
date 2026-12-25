// Rifle assembly (shop preview, first person) and the first-person animation.
import * as THREE from 'three';
import { assetMaterial, RIFLE_TABLE, soldierTable } from './materials.js';
import { RIFLES, SCOPES, CAMOS } from './data.js';
import { clamp, lerp, ss } from './rng.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lens = () => {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x140c1c, roughness: .03, metalness: .1, envMapIntensity: 1.6, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 420] }), u = { uC: { value: new THREE.Vector3(0, 0, .02) } }; m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;varying vec3 vLv;').replace('#include <project_vertex>', '#include <project_vertex>\nvLp=position; vLv=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;varying vec3 vLv; uniform vec3 uC;').replace('#include <emissivemap_fragment>', `
{ vec3 e=normalize(vLv); vec2 q=(vLp.xy-uC.xy)/uC.z; float r=length(q); vec2 p=q-e.xy/max(e.z,.2)*1.55; float d=length(p); float pup=smoothstep(.52,.44,d); vec3 f=normalize(vec3(p*vec2(.11,.11),-1.));
#ifdef USE_ENVMAP
vec3 im=textureCubeUV(envMap,envMapRotation*transformNormalByInverseViewMatrix(normalize(vec3(p*.13,-1.)),viewMatrix),.06).rgb*envMapIntensity; totalEmissiveRadiance+=im*pup*(.55+.25*smoothstep(.5,.0,d))*step(.2,e.z); totalEmissiveRadiance+=im*.030*smoothstep(1.,.6,r)*step(.2,e.z);
#endif
float x=abs(p.x),y=abs(p.y); float ln=min(x,y); totalEmissiveRadiance*=1.-pup*(1.-smoothstep(.006,.012,ln))*.9; }
#include <emissivemap_fragment>`); }; return m;
};
export class Gun {
  constructor(models, lo, o = {}) { // lo: {rifle, scope, camo, gear:Set}
    const R = models.rifles, A = n => R.anchors[lo.rifle + '@' + n].clone(); this.lo = lo; this.g = new THREE.Group(); this.mat = assetMaterial(RIFLE_TABLE, { key: 'gun', camo: 1, camoB: 3, env: 1.25 }); this.mat.setCamo(CAMOS.find(c => c.id === lo.camo)); this.parts = {}; const add = (geo, p = this.g) => { const m = new THREE.Mesh(geo, this.mat); p.add(m); return m; };
    for (const q of R.children(lo.rifle)) this.parts[q.name.split('_').pop()] = add(q.geo); this.scope = new THREE.Group(); this.scope.position.copy(A('scope')); for (const q of R.children(lo.scope)) { const m = add(q.geo, this.scope); if (q.name.endsWith('_l')) m.material = this.glass = this.glass || lens(); } this.g.add(this.scope); if (this.glass) { const L = R.children(lo.scope).filter(q => q.name.endsWith('_l')).map(q => q.geo.boundingBox); const b = L.reduce((a, b) => b.max.z > a.max.z ? b : a), c = b.getCenter(V()); this.glass.userData.u.uC.value.set(c.x, c.y, Math.max(.008, (b.max.x - b.min.x) / 2)); }
    this.muz = A('muzzle'); const at = (n, p) => { const m = add(R.mesh[n + '_m'].geo); m.position.copy(p); return m; }; const sup = RIFLES.find(r => r.id === lo.rifle).sup; if (!sup && lo.gear.has('supp')) { at('att_supp', this.muz); this.muz.z -= .17; } else if (!sup && lo.gear.has('brake')) { at('att_brake', this.muz); this.muz.z -= .06; } if (lo.gear.has('bipod')) { const b = at('att_bipod', A('bipod')); if (o.arms) b.rotation.x = -1.35; }
    this.eye = this.scope.position.clone().add(R.anchors[lo.scope + '@eye']); this.eject = A('eject'); this.boreY = .055; this.arms = null; if (o.arms) { const P = models.people, tb = soldierTable({ ...o.arms, glove: 0x6a5f4a }); tb[6] = { c: 0x2b2a29, r: .55, m: 0, t: 19, s: 16, b: .7 }; const am = this.am = assetMaterial(tb, { key: 'arm', camo: 99, region: 'if(vReg==0){ float ca=cN(vOP*3.1); base*=mix(vec3(1.),vec3(.55,.6,.5),smoothstep(.5,.54,ca)*.8); }' }); this.R = new THREE.Mesh(P.mesh.armR_m.geo, am); this.L = new THREE.Mesh(P.mesh.armL_m.geo, am); this.gr = A('gripR').sub(V(0, -.012, .026)); this.fl = A('foreL'); this.R.position.copy(this.gr); this.L.position.copy(this.fl); this.g.add(this.R, this.L); }
    this.g.traverse(m => { m.frustumCulled = false; }); this.pos = V(); this.kick = 0; this.kr = 0;
  }
  dispose() { this.mat.dispose(); this.am?.dispose(); this.glass?.dispose(); this.g.removeFromParent(); }
  /** s: ads 0..1, bob, dx, dy (look lag), cyc 0..1, rel 0..1, run */
  animate(dt, s) {
    this.kick *= Math.exp(-dt * 11); this.kr *= Math.exp(-dt * 8); const a = s.ads * s.ads * (3 - 2 * s.ads), hip = V(.105, -.165, -.30), eye = V(-this.eye.x, -this.eye.y, -this.eye.z - .085), p = hip.lerp(eye, a), b = 1 - a * .9, r = s.run * (1 - a);
    p.x += Math.sin(s.bob) * .010 * s.mv * b - s.dx * .10 * b + r * -.05; p.y += -Math.abs(Math.cos(s.bob)) * .011 * s.mv * b + s.dy * .08 * b + Math.sin(s.t * 1.5) * .0016 * b - r * .05; p.z += this.kick * .055 + r * .06; const rel = s.rel > 0 ? Math.sin(Math.min(1, s.rel * 1.25) * 3.1416) : 0; p.y -= rel * .05 * (1 - a * .4); p.x += rel * .02;
    this.g.position.copy(p); this.g.rotation.set(this.kick * .055 * (1 - a * .6) + s.dy * .5 * b - r * .28 + rel * .16, .035 * (1 - a) - s.dx * .7 * b + r * .62, this.kr * .03 + s.dx * .5 * b + r * .12 - rel * .28);
    const c = s.cyc, B = this.parts.bolt, act = RIFLES.find(q => q.id === this.lo.rifle).action; if (B) { if (act === 'bolt') { const up = ss(0, .14, c) * (1 - ss(.72, .9, c)), bk = ss(.16, .38, c) * (1 - ss(.46, .70, c)); const an = c > 0 ? up * 1.05 : 0; B.position.set(0, 0, 0); B.rotation.z = an; const cs = Math.cos(an), sn = Math.sin(an); B.position.x = this.boreY * sn; B.position.y = this.boreY * (1 - cs); B.position.z = (c > 0 ? bk : 0) * .072; if (this.R) { const m = c > 0 ? ss(0, .10, c) * (1 - ss(.84, 1, c)) : 0; this.R.position.set(this.gr.x + m * .040, this.gr.y + m * (.050 + up * .03), this.gr.z + m * (-.035 + bk * .072)); this.R.rotation.z = m * .35; } } else B.position.z = c > 0 ? Math.sin(Math.min(1, c * 2.2) * 3.1416) * .055 : 0; }
    const M = this.parts.mag; if (M) { const out = s.rel > 0 ? ss(.12, .30, s.rel) * (1 - ss(.55, .74, s.rel)) : 0; M.position.set(0, -out * .20, out * .02); M.visible = !(s.rel > .34 && s.rel < .5); if (this.L) { const h = s.rel > 0 ? ss(.02, .14, s.rel) * (1 - ss(.80, .97, s.rel)) : 0; this.L.position.set(lerp(this.fl.x, 0, h), lerp(this.fl.y, this.fl.y - .075, h) - out * .16, lerp(this.fl.z, -.05, h)); this.L.rotation.x = h * .25; } } if (this.parts.trig) this.parts.trig.rotation.x = 0;
  }
}
