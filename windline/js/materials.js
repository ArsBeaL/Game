// Shared uniforms, GLSL helpers and the "one material for every Blender asset" shader.
import * as THREE from 'three';
export const NOISE_N = 256;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const U = {
  uTime: { value: 0 }, uWind: { value: new THREE.Vector4(1, 0, 3, 0) },     // dir.xz, speed, advected distance
  uNoise: { value: null }, uBake: { value: null }, uWorld: { value: new THREE.Vector4(1536, 0, 100, 1) }, // size, minY, rangeY, objShadow
  uSunDir: { value: V(.4, .5, .3) }, uHaze: { value: V(.6, .7, .8) }, uHazeSun: { value: V(1, .8, .6) },
  uFog: { value: new THREE.Vector4(.0008, .01, 0, 1) }, uFocus: { value: new THREE.Vector4(0, 0, 0, 40) },
  uCloud: { value: new THREE.Vector4(1 / 900, .5, .5, 0) }, uCity: { value: 0 }, uLamp: { value: V(0, 0, 0) }, uThermal: { value: 0 }, uSnow: { value: 0 }, uWet: { value: 0 },
  uSM0: { value: new THREE.Matrix4() }, uSM1: { value: new THREE.Matrix4() }, uST: { value: new THREE.Vector4(.04, .2, 0, 1) }, uSB: { value: new THREE.Vector2(.0004, .0006) }, uProbe: { value: 0 },
  uMatA: { value: null }, uMatN: { value: null }, uMean: { value: Array.from({ length: 20 }, () => V(.5, .5, .5)) }
};
export const COMMON = /* glsl */`
uniform float uTime,uThermal,uSnow,uWet,uCity; uniform vec3 uLamp; uniform vec4 uWind,uWorld,uFog,uFocus,uCloud; uniform vec3 uSunDir,uHaze,uHazeSun;
uniform sampler2D uNoise,uBake; uniform mat4 uSM0,uSM1; uniform vec4 uST; uniform vec2 uSB; uniform float uProbe;
float wlGust(vec2 p){ return texture2D(uNoise,(p-uWind.xy*uWind.w)/420.).r; }
vec4 wlBake(vec2 p){ vec2 q=p/uWorld.x; vec4 b=texture2D(uBake,q+.5); q=abs(q); return mix(b,vec4(0.,1.-uCity,1.,b.a),smoothstep(.485,.498,max(q.x,q.y))); }
`;
export const FRAG = COMMON + /* glsl */`
varying vec3 vW;
float wlCloud(vec2 p){ float c=texture2D(uNoise,(p-uWind.xy*uWind.w*1.6)*uCloud.x).g; return mix(1.,smoothstep(uCloud.y-.12,uCloud.y+.16,c),uCloud.z); }
float wlS=1.,wlRefl=0.,wlSh=1.;
float wlEdge(vec3 c){ vec2 a=abs(c.xy-.5)*2.; return (1.-smoothstep(.88,.99,max(a.x,a.y)))*step(c.z,1.); }
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
float wlPcf(highp sampler2DShadow m,vec3 c,float r){
  float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,s=0.;
  for(int i=0;i<WL_TAPS;i++){ float t=float(i)*2.39996+ph; s+=texture(m,vec3(c.xy+vec2(cos(t),sin(t))*sqrt((float(i)+.5)/float(WL_TAPS))*r,c.z)); } return s/float(WL_TAPS); }
#endif
/** sunlight at a point: baked far field, one static map of the whole battlefield, one sharp moving map around the focus, clouds */
float wlSun(vec3 p,vec3 n,float obj){
  vec4 b=wlBake(p.xz); float sh=uWorld.y+b.r*uWorld.z,bs=smoothstep(-.6,2.6,p.y-sh),s=bs*(obj>0.?b.g:1.); bs=mix(bs,1.,uCity);
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
  vec3 c0=(uSM0*vec4(p+n*uST.x*1.7,1.)).xyz; float k0=wlEdge(c0);
#if NUM_DIR_LIGHT_SHADOWS>1
  if(k0<.999){ vec3 c1=(uSM1*vec4(p+n*uST.y*1.6,1.)).xyz; float k1=wlEdge(c1)*uST.z; if(k1>0.){ c1.z-=uSB.y; s=mix(s,bs*wlPcf(directionalShadowMap[1],c1,uST.w*1.3/float(textureSize(directionalShadowMap[1],0).x)),k1); } }
#endif
  if(k0>0.){ c0.z-=uSB.x; s=mix(s,bs*wlPcf(directionalShadowMap[0],c0,uST.w*1.9/float(textureSize(directionalShadowMap[0],0).x)),k0); }
#endif
  return s*wlCloud(p.xz);
}
vec3 wlFog(vec3 col,vec3 wp){
  vec3 d=wp-cameraPosition; float L=length(d); vec3 rd=d/max(L,.001); float k=rd.y*uFog.y*L;
  float f=abs(k)>1e-3?(1.-exp(-k))/k:1.; float od=min(uFog.x*exp(-max(cameraPosition.y-uFog.z,-40.)*uFog.y)*L*f,30.);
  vec3 e=exp(-od*vec3(.86,1.,1.2)); float mu=max(dot(rd,uSunDir),0.);
  return col*e+mix(uHaze,uHazeSun,pow(mu,5.)*.75)*(1.-e);
}
vec3 wlHeat(float h,vec3 wp){ float L=length(wp-cameraPosition); return vec3(mix(h,.16,1.-exp(-L*.0004))); }
`;
/** material layers with a second, finer layer that appears only when a surface fills the view */
export const MATLIB = /* glsl */`
uniform mediump sampler2DArray uMatA,uMatN; uniform vec3 uMean[20];
void wlMat(vec2 uv,float L,vec2 dx,vec2 dy,out vec3 a,out vec3 n){
  a=textureGrad(uMatA,vec3(uv,L),dx,dy).rgb/uMean[int(L+.5)]; n=textureGrad(uMatN,vec3(uv,L),dx,dy).rgb;
  float ts=float(textureSize(uMatA,0).x),k=clamp(.15-.35*log2(max(dot(dx,dx),dot(dy,dy))*ts*ts+1e-9),0.,1.);
  if(k>.02&&L!=15.&&L!=18.&&L!=12.&&L<18.5){ bool wd=L==9.||L==17.; float D=wd?17.:L<5.5&&L>.5?L:6.; float s=wd?3.7:6.7; vec2 u2=L==9.?uv.yx:uv; mat2 M=wd?mat2(1.):mat2(.8,.6,-.6,.8); u2=M*u2*s; vec2 ex=M*(L==9.?dx.yx:dx)*s,ey=M*(L==9.?dy.yx:dy)*s; vec3 b=textureGrad(uMatA,vec3(u2,D),ex,ey).rgb/uMean[int(D)],m=textureGrad(uMatN,vec3(u2,D),ex,ey).rgb; a*=mix(vec3(1.),b,k*.75); vec2 q=(m.xy-.5); if(L==9.) q=q.yx; n.xy+=q*k*.9; }
}
`;
/** Adds world lighting, fog and thermal view to a built-in material. */
export function patch(mat, o = {}) {
  mat.fog = false;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${COMMON}varying vec3 vW;\n${o.vpars || ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.vnormal || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vbegin || ''}`)
      .replace('#include <project_vertex>', `vec4 wlP=vec4(transformed,1.);
#ifdef USE_INSTANCING
wlP=instanceMatrix*wlP;
#endif
wlP=modelMatrix*wlP; ${o.vworld || ''} vW=wlP.xyz; vec4 mvPosition=viewMatrix*wlP; gl_Position=projectionMatrix*mvPosition;`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition=wlP;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n${o.vmain || ''}`);
    const LB = THREE.ShaderChunk.lights_fragment_begin, i0 = LB.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), i1 = LB.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); let f = s.fragmentShader.replace('#include <lights_fragment_begin>', LB.slice(0, i0) + `
#if NUM_DIR_LIGHTS>0 && defined(RE_Direct)
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
{ wlS=wlSun(${o.sunPos || 'vW'},normalize((vec4(${o.ground === 2 ? 'vNormal' : 'nonPerturbedNormal'},0.)*viewMatrix).xyz),${o.ground ? '1.' : '0.'})${o.sunMul || ''}; directLight.direction=directionalLights[0].direction; directLight.visible=true; wlS*=wlSh; directLight.color=directionalLights[0].color*wlS; if(wlS>.002) RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); }
#else
${LB.slice(i0, i1).split('\n').slice(1).join('\n').replace(/#endif\s*$/, '')}
#endif
#endif
` + LB.slice(i1))
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n#define WL_TAPS ${patch.taps}\n${FRAG}\n${o.fpars || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat wlRough=roughness,wlMetal=metalness,wlAO=1.,wlSp=1.,wlH=${o.heat || '.22'}; vec3 wlN=vec3(0.); ${o.fcolor || ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=wlRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=wlMetal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.fnormal || ''}`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=wlAO; reflectedLight.indirectSpecular*=wlAO*wlAO*wlSp;\n${o.flight || ''}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n if(uLamp.x>0.) gl_FragColor.rgb+=diffuseColor.rgb*uLamp*wlBake(vW.xz${o.sunPos ? '+(' + o.sunPos + '-vW).xz' : ''}).g*(1.-smoothstep(2.5,9.,vW.y)); gl_FragColor.rgb=uThermal>.5?wlHeat(wlH,vW):wlFog(gl_FragColor.rgb,vW); ${mat.transparent ? '' : o.leaf ? 'gl_FragColor.a=2.;' : 'gl_FragColor.a=1.-wlRefl;'}`);
    s.fragmentShader = f; o.after && o.after(s);
  };
  mat.customProgramCacheKey = () => (o.key || 'wl') + patch.taps;
  return mat;
}
patch.taps = 6;
// ---- region driven asset material --------------------------------------------------------------------------------------
const CAMO = /* glsl */`
uniform vec3 uC0,uC1,uC2; uniform vec4 uCam; // type, scale, metal, on
float cN(vec3 p){ return texture2D(uNoise,p.zy*.9+p.x*.63).g; }
vec3 camo(vec3 p,vec3 base,inout float me,inout float ro){
  if(uCam.w<.5) return base; float t=uCam.x; vec3 q=p*uCam.y; vec3 c=uC0; me=mix(me,uCam.z,step(.01,uCam.z)); 
  if(t<.5) return uC0;
  if(t<1.5){ float a=cN(q*3.1),b=cN(q*4.7+3.7); c=mix(uC0,uC1,smoothstep(.52,.54,a)); return mix(c,uC2,smoothstep(.60,.62,b)); }
  if(t<2.5){ vec3 g=floor(q*130.)/130.; float a=cN(g*3.6),b=cN(g*5.2+1.7); c=mix(uC0,uC1,step(.53,a)); return mix(c,uC2,step(.60,b)); }
  if(t<3.5){ float a=sin(q.z*68.+(cN(q*2.4)-.5)*15.+q.y*14.); float w=smoothstep(.35,.45,a+(cN(q*7.)-.5)*1.4); c=mix(uC0,uC2,smoothstep(.0,.12,-q.y+.02)*.7); return mix(c,uC1,w); }
  if(t<4.5){ vec2 g=vec2(q.z*70.,q.y*52.); float r=floor(g.y); vec2 f=vec2(fract(g.x+mod(r,2.)*.5)-.5,fract(g.y)); float d=length(vec2(f.x,f.y*.8-.05)); float e=smoothstep(.40,.47,d); c=mix(uC0*(.65+.9*f.y),uC2,smoothstep(.06,.0,abs(d-.43))); ro=.28; return mix(c,uC1,e*.5); }
  if(t<5.5){ vec2 g=vec2(q.z*26.,q.y*26.); vec2 i=floor(g),f=fract(g)-.5; f.x*=mod(i.x+i.y,2.)<1.?1.:-1.; float a=atan(f.y,f.x),r=length(f); float sp=abs(fract(r*4.2-a/6.283)-.5); float fl=smoothstep(.13,.05,sp)*smoothstep(.52,.40,r); float tip=smoothstep(.05,.0,abs(abs(f.x)+abs(f.y)*.55-.46)); c=mix(uC0,uC2,smoothstep(.2,.0,r)); float k=max(fl,tip); me=mix(.1,1.,k); ro=mix(.5,.24,k); return mix(c,uC1,k); }
  if(t<6.5){ float h=cN(q*1.6)*13.; float l=abs(fract(h)-.5); float w=fwidth(h)*1.2; c=mix(uC0,uC2,smoothstep(.5-w-.05,.5-.05,l)*.55); return mix(c,uC1,smoothstep(.46-w,.47,l)*step(.79,fract(h/5.+.1))); }
  if(t<7.5){ float h=cN(q*1.9)*7.+cN(q*6.)*1.8; float l=.5+.5*sin(h*9.); ro=mix(.2,.42,l); return mix(uC1,uC2,smoothstep(.2,.8,l)); }
  float a=cN(vec3(q.x,q.y*2.,q.z*.7)*1.3); float b=cN(q*2.2+5.); c=mix(uC0,uC1,smoothstep(.45,.75,a)); c=mix(c,uC2,smoothstep(.5,.78,b)*.8); float st=step(.985,fract(sin(dot(floor(q*420.),vec3(12.98,78.2,37.7)))*43758.5)); ro=.25; return c+st*.7;
}`;
const TRI = MATLIB;
export function assetMaterial(table, o = {}) {
  const n = 24, c = [], m = [];
  for (let i = 0; i < n; i++) {
    const r = table[i] || { c: 0x808080 };
    const col = new THREE.Color(r.c); c.push(new THREE.Vector4(col.r, col.g, col.b, r.r ?? .7));
    m.push(new THREE.Vector4(r.m ?? 0, r.t ?? 15, r.s ?? 1, r.b ?? .6));
  }
  const un = { uRc: { value: c }, uRm: { value: m }, uMatA: U.uMatA, uMatN: U.uMatN, uMean: U.uMean,
    uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uCam: { value: new THREE.Vector4(0, 1, 0, 0) }, uTint: { value: new THREE.Color(1, 1, 1) } };
  const mat = new THREE[o.coat ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ roughness: .7, metalness: 0, side: o.side ?? THREE.FrontSide, envMapIntensity: o.env ?? 1 }); if (o.coat) { mat.clearcoat = 1; mat.clearcoatRoughness = .05; }
  patch(mat, {
    key: 'asset' + (o.key || '') + (o.camo ?? -1), uniforms: un, heat: o.heat, sunMul: o.sunMul,
    vpars: `attribute vec3 acol; varying vec3 vOP,vON,vAO,vX,vY,vZ; flat varying int vReg; ${o.inst ? 'attribute vec3 itint; varying vec3 vTint;' : ''}`,
    vmain: `vOP=position*float(${o.scale ?? 1}); vON=normal; vAO=acol.xyz; vReg=int(acol.y*32.+.5); ${o.inst ? 'vTint=itint;' : ''}`,
    vworld: `mat3 wm=mat3(modelMatrix);
#ifdef USE_INSTANCING
wm=wm*mat3(instanceMatrix);
#endif
#ifdef USE_SKINNING
wm=wm*mat3(skinMatrix);
#endif
vX=mat3(viewMatrix)*normalize(wm[0]); vY=mat3(viewMatrix)*normalize(wm[1]); vZ=mat3(viewMatrix)*normalize(wm[2]); ${o.vworld || ''}`,
    fpars: `${TRI}${CAMO}uniform vec4 uRc[${n}],uRm[${n}]; uniform vec3 uTint; varying vec3 vOP,vON,vAO,vX,vY,vZ; flat varying int vReg; ${o.inst ? 'varying vec3 vTint;' : ''}`,
    fcolor: `
vec4 rc=uRc[vReg],rm=uRm[vReg]; vec3 an=abs(vON); vec2 uv,dx,dy; vec3 T,B; vec3 ddx=dFdx(vOP)*rm.z,ddy=dFdy(vOP)*rm.z,sp=vOP*rm.z;
if(an.x>an.y&&an.x>an.z){uv=sp.zy;dx=ddx.zy;dy=ddy.zy;T=vZ;B=vY;}else if(an.y>an.z){uv=sp.xz;dx=ddx.xz;dy=ddy.xz;T=vX;B=vZ;}else{uv=sp.xy;dx=ddx.xy;dy=ddy.xy;T=vX;B=vY;}
if(rm.y==17.&&an.y>an.x&&an.y>an.z){ uv=uv.yx; dx=dx.yx; dy=dy.yx; vec3 q=T; T=B; B=q; } vec3 ta,tn; wlMat(uv,rm.y,dx,dy,ta,tn);
vec3 base=rc.rgb*uTint${o.inst ? (o.inst > 1 ? `*(vReg==${o.inst}?vTint:vec3(1.))` : '*vTint') : ''}; wlRough=rc.a; wlMetal=rm.x;
${o.camo != null ? `if(vReg==${o.camo}${o.camoB ? '||vReg==' + o.camoB : ''}) base=camo(vOP,base,wlMetal,wlRough);` : ''}
${o.region || ''}
float wr=vAO.z*smoothstep(.35,.75,texture2D(uNoise,uv*3.7+vOP.xy).b); 
base*=mix(vec3(1.),ta,${o.tex ?? '.85'}); base=mix(base,mix(base*1.7+.05,vec3(.5,.49,.47),wlMetal*.6),wr*${o.wear ?? '.6'});
wlRough=clamp(wlRough*(1.12-.3*tn.b)-wr*.15,.06,1.); wlAO=vAO.x; base*=mix(.62,1.,vAO.x);
wlN=T*(tn.x*2.-1.)*rm.w+B*(tn.y*2.-1.)*rm.w;
#ifdef WL_WEATHER
float up=smoothstep(.45,.8,dot(normalize(vNormal),(viewMatrix*vec4(0,1,0,0)).xyz)); base=mix(base,vec3(.86,.89,.93),up*uSnow); wlRough=mix(wlRough,.85,up*uSnow); wlN*=1.-up*uSnow*.8; base*=1.-.35*uWet; wlRough*=1.-.5*uWet; wlMetal*=1.-up*uSnow;
#endif
diffuseColor.rgb=base;`,
    fnormal: 'normal=normalize(normal+wlN*faceDirection);'
  });
  if (o.weather) mat.defines.WL_WEATHER = ''; if (o.coat) { const bc = mat.onBeforeCompile; mat.onBeforeCompile = s => { bc(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nif(vReg!=14&&vReg!=9&&vReg!=13) material.clearcoat=0.;'); }; }
  mat.userData.u = un;
  mat.setCamo = k => { const u = un; if (!k || k.c == null) { u.uCam.value.w = 0; return; } u.uC0.value.set(k.c); u.uC1.value.set(k.a); u.uC2.value.set(k.b); u.uCam.value.set(k.p || 0, k.s || 1, k.m || 0, 1); };
  return mat;
}
// metal, body, polymer, wood, lens, brass, red, rubber, steel, anodised, hole, white
export const RIFLE_TABLE = [
  { c: 0x54575c, r: .40, m: .92, t: 19, s: 5, b: .5 }, { c: 0x5a5d50, r: .50, m: .12, t: 19, s: 6, b: .35 }, { c: 0x26282a, r: .60, m: 0, t: 19, s: 9, b: .8 },
  { c: 0x7a4a2a, r: .34, m: 0, t: 17, s: 2.6, b: .5 }, { c: 0x120a1c, r: .06, m: .9, t: 15, s: 1, b: 0 }, { c: 0xd8a850, r: .24, m: 1, t: 19, s: 4, b: .3 },
  { c: 0xc8321e, r: .5, m: 0 }, { c: 0x1b1b1b, r: .82, m: 0, t: 18, s: 9, b: .5 }, { c: 0xb4b7ba, r: .24, m: 1, t: 19, s: 5, b: .35 },
  { c: 0x3a3c40, r: .42, m: .80, t: 19, s: 7, b: .45 }, { c: 0x050505, r: .9, m: 0, b: 0 }, { c: 0xe8e8e0, r: .6, m: 0, b: 0 }];
// cloth, gear, glove, skin, boot, team, hard, black, glass, straw, pants, metal
export const soldierTable = (k) => [
  { c: k.cloth, r: .92, t: 15, s: 3.2, b: .5 }, { c: k.gear, r: .85, t: 18, s: 4, b: .8 }, { c: k.glove ?? 0x4a463b, r: .78, t: 18, s: 13, b: .45 }, { c: k.skin ?? 0xa87958, r: .6, t: 15, s: 1, b: 0 },
  { c: k.boot ?? 0x4a3d2c, r: .75, t: 15, s: 7, b: .3 }, { c: k.team, r: .75, t: 15, s: 6, b: .4 }, { c: k.hard ?? k.gear, r: .62, t: 15, s: 5, b: .2 }, { c: 0x17181a, r: .6, t: 15, s: 6, b: .2 },
  { c: 0x0b0e14, r: .08, m: .5, t: 15, s: 1, b: 0 }, { c: k.straw ?? 0x8c7f4e, r: .95, t: 15, s: 6, b: .3 }, { c: k.pants ?? k.cloth, r: .92, t: 15, s: 3.2, b: .5 }, { c: 0x8d9094, r: .35, m: .9, t: 15, s: 4, b: .1 }];
// concrete, plaster, brick, planks, metalA, rust, sandbag, tile, black, glass, fabric, rock, bark, orange, white, corrugated, hay, steel, planks2, metalB
export const propTable = (k = {}) => [
  { c: k.concrete ?? 0x8f8c84, r: .88, t: 6, s: .5, b: .7 }, { c: k.plaster ?? 0xb3a78f, r: .9, t: 7, s: .34, b: .9 }, { c: k.brick ?? 0x7d4a38, r: .9, t: 8, s: .8, b: 1 }, { c: k.wood ?? 0x6d5840, r: .82, t: 9, s: .9, b: .8 },
  { c: k.metalA ?? 0x4a5a48, r: .55, m: .35, t: 10, s: .6, b: .35 }, { c: 0x7a4a2c, r: .8, m: .3, t: 11, s: .9, b: .6 }, { c: k.bag ?? 0x9a875f, r: .95, t: 12, s: 3, b: .7 }, { c: k.tile ?? 0x7c4530, r: .75, t: 13, s: .62, b: 1.1 },
  { c: 0x1c1d1e, r: .7, t: 15, s: 3, b: .2 }, { c: 0x141b22, r: .08, m: .4, t: 15, s: 1, b: 0 }, { c: k.fabric ?? 0x59603f, r: .92, t: 15, s: 1.4, b: .8 }, { c: k.rock ?? 0x8a837a, r: .93, t: 2, s: .32, b: 1.15 },
  { c: k.bark ?? 0x51483d, r: .95, t: 14, s: .8, b: 1.2 }, { c: 0xd8541c, r: .5, m: .2, t: 10, s: 1.2, b: .3 }, { c: 0xdedbd0, r: .6, m: .1, t: 10, s: 1.2, b: .3 }, { c: k.corr ?? 0x7d7a72, r: .6, m: .5, t: 11, s: .7, b: .4 },
  { c: 0xb79a55, r: .97, t: 0, s: 1.6, b: .9 }, { c: 0x8f9295, r: .4, m: .8, t: 10, s: 1, b: .2 }, { c: k.wood2 ?? 0x84694a, r: .85, t: 9, s: 1.1, b: .8 }, { c: k.metalB ?? 0x9a4a2a, r: .55, m: .3, t: 10, s: .6, b: .35 }];
