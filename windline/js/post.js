// The film side of the picture: contact shade from depth, light shafts, wet-street reflections, bloom, exposure, lens, grade, clean edges.
import * as THREE from 'three';
import { U } from './materials.js';
const FSV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
/** depth below .05 belongs to the rifle in hand, which has its own lens */
const DEPTH = /* glsl */`
uniform highp sampler2D tDepth; uniform vec4 uPj,uPv; // a,b of the projection, tan x, tan y : world and rifle
float rawZ(vec2 uv){ return texture2D(tDepth,uv).r; }
float lin(float z,vec4 k){ return k.y/(z*2.-1.+k.x); }
vec3 at(vec2 uv,vec4 k,float g){ float z=rawZ(uv); if(g>.5) z*=20.; else if(z<.05) z=1.; float d=lin(min(z,1.),k); return vec3((uv*2.-1.)*k.zw*d,-d); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`;
const AO = /* glsl */`
varying vec2 vUv; ${DEPTH} uniform vec2 uPx; uniform vec4 uAo; // radius m, power, fade distance, -
void main(){
  float z=rawZ(vUv); if(z>.99999){ gl_FragColor=vec4(1.,1.,0.,1.); return; } float g=step(z,.05); vec4 k=g>.5?uPv:uPj; vec3 P=at(vUv,k,g); float D=-P.z;
  if(g<.5&&D>uAo.z){ gl_FragColor=vec4(1.,D,0.,1.); return; }
  vec3 l=P-at(vUv-vec2(uPx.x,0.),k,g),r=at(vUv+vec2(uPx.x,0.),k,g)-P,d=P-at(vUv-vec2(0.,uPx.y),k,g),u=at(vUv+vec2(0.,uPx.y),k,g)-P; vec3 N=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u)),V=normalize(-P);
  float R=g>.5?.045:uAo.x*(1.+D*.012); float pr=min(R/(D*k.w)*.5,.22); if(pr<uPx.y*1.2){ gl_FragColor=vec4(1.,D,0.,1.); return; } float n1=ign(gl_FragCoord.xy),n2=ign(gl_FragCoord.yx+17.3),vis=0.; vec2 as=vec2(k.w/k.z,1.);
  for(int s=0;s<SLICES;s++){
    float ph=(float(s)+n1)*3.14159/float(SLICES); vec2 w=vec2(cos(ph),sin(ph)); vec3 Dv=vec3(w,0.),oD=Dv-dot(Dv,V)*V,A=normalize(cross(Dv,V)),pN=N-A*dot(N,A); float L=length(pN)+1e-5,cN=clamp(dot(pN,V)/L,-1.,1.),n=sign(dot(oD,pN))*acos(cN);
    for(int q=0;q<2;q++){ float sd=q==0?-1.:1.; float cH=cos(n+sd*1.5708);
      for(int i=0;i<STEPS;i++){ float t=(float(i)+n2)/float(STEPS); t=t*t+uPx.y/pr; vec3 S=at(vUv+w*as*sd*t*pr,k,g)-P; float Ls=length(S)+1e-5; float c=dot(S/Ls,V); cH=max(cH,mix(c,-1.,clamp(Ls/R*1.25-.25,0.,1.))); }
      float h=n+clamp(sd*acos(clamp(cH,-1.,1.))-n,-1.5708,1.5708); vis+=L*(cN+2.*h*sin(n)-cos(2.*h-n))*.25; } }
  vis=clamp(vis/float(SLICES),0.,1.); vis=pow(vis,uAo.y); if(g<.5) vis=mix(vis,1.,smoothstep(uAo.z*.5,uAo.z,D)); gl_FragColor=vec4(vis,g>.5?-D:D,0.,1.);
}`;
const BLUR = /* glsl */`
varying vec2 vUv; uniform sampler2D t; uniform vec2 uDir; void main(){ vec2 c=texture2D(t,vUv).rg; float s=c.r,w=1.; for(int i=1;i<=3;i++) for(int k=0;k<2;k++){ vec2 q=texture2D(t,vUv+uDir*float(i)*(k==0?1.:-1.)).rg; float a=(1.-float(i)*.22)*max(0.,1.-abs(q.g-c.g)/(abs(c.g)*.035+.01)); s+=q.r*a; w+=a; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`;
/** shafts: how much open sky lies between a pixel and the sun, and how open the sun itself is (kept in g) */
const RAYS = /* glsl */`
varying vec2 vUv; uniform highp sampler2D tDepth; uniform vec3 uSun; uniform float uAs; float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec2 d=(uSun.xy-vUv); float n=ign(gl_FragCoord.xy),s=0.,w=0.; for(int i=0;i<RSTEPS;i++){ float t=(float(i)+n)/float(RSTEPS); vec2 p=vUv+d*t; float k=1.-t*.55; float ins=step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.); s+=step(.99999,texture2D(tDepth,clamp(p,0.,1.)).r)*k*ins; w+=k; }
  float o=0.; for(int i=0;i<8;i++){ float a=float(i)*2.4; o+=step(.99999,texture2D(tDepth,uSun.xy+vec2(cos(a)/uAs,sin(a))*.008*sqrt(float(i)+.5)).r); } vec2 q=(vUv-uSun.xy)*vec2(uAs,1.); float r=length(q); gl_FragColor=vec4(s/w*(exp(-r*2.6)*.8+.2*exp(-r*.9)),o/8.*step(abs(uSun.x-.5),.5)*step(abs(uSun.y-.5),.5),0.,1.)*uSun.z; }`;
/** reflections in standing water, marched through the depth picture */
const SSR = /* glsl */`
varying vec2 vUv; ${DEPTH} uniform sampler2D tMain,tSoft,uNoise; uniform mat4 uCw,uCv; uniform vec3 uCam; uniform float uTime,uRain; uniform vec2 uPx;
void main(){
  float m=1.-texture2D(tMain,vUv).a,z=rawZ(vUv); if(m<.02||z<.05||z>.99999){ gl_FragColor=vec4(0.); return; } vec3 P=at(vUv,uPj,0.),W=(uCw*vec4(P,1.)).xyz; float D=-P.z;
  vec2 a=texture2D(uNoise,W.xz/3.7+uTime*.011).rg-.5,b=(texture2D(uNoise,W.xz/.9-uTime*.05).gb-.5)*uRain; vec3 N=normalize(vec3((a.x*.022+b.x*.030)/(1.+D*.02),1.,(a.y*.022+b.y*.030)/(1.+D*.02))); vec3 v=normalize(W-uCam),r=reflect(v,N); r.y=abs(r.y); vec3 R=normalize((uCv*vec4(r,0.)).xyz);
  float n=ign(gl_FragCoord.xy),t=.12+D*.004,dt=.16+D*.010,hit=0.; vec2 uv=vUv; float pt=t; t+=dt*n;
  for(int i=0;i<SSTEPS;i++){ vec3 Q=P+R*t; if(Q.z>-.1) break; uv=Q.xy/(-Q.z*uPj.zw)*.5+.5; if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) break; float sz=rawZ(uv); if(sz>=.05){ float sd=lin(sz,uPj); if(-Q.z>sd&&sz<.99999){ if(-Q.z-sd<dt*2.2+.3+sd*.02){ float lo=pt,hi=t; for(int k=0;k<5;k++){ float md=(lo+hi)*.5; vec3 q=P+R*md; vec2 u2=q.xy/(-q.z*uPj.zw)*.5+.5; float s2=lin(rawZ(u2),uPj); if(-q.z>s2) hi=md; else lo=md; uv=u2; } hit=1.; } break; } } pt=t; t+=dt; dt*=1.17; }
  float F=.04+.96*pow(1.-clamp(dot(-v,N),0.,1.),4.); vec2 e=smoothstep(vec2(0.),vec2(.10),uv)*smoothstep(vec2(0.),vec2(.06),1.-uv); float k=hit*e.x*e.y*m*F; vec3 c=mix(texture2D(tMain,uv).rgb,texture2D(tSoft,uv).rgb,clamp(.25+t*.02,0.,.8)); gl_FragColor=vec4(min(c,vec3(30.))*k,k);
}`;
const COMP = /* glsl */`
varying vec2 vUv; uniform sampler2D tMain,tBloom,tAo,tRay,tSsr,tExp,uNoise; ${DEPTH} uniform vec4 uScope,uFx,uGrade,uOn,uFlare; uniform vec3 uMir,uRayC,uSun,uShade,uLight; uniform vec2 uRes,uAoPx; uniform float uTime,uExp,uTherm,uBlur,uBack;
vec3 tone(vec3 c){ // filmic curve (Hill's ACES fit) then grade in display space
  c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.432951)+.238081; c=a/b; c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
  c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); float m=dot(c,vec3(.2126,.7152,.0722)); c=m+(c-m)*uGrade.x; c=mix(c,c*c*(3.-2.*c),uGrade.y); c*=mix(uShade,uLight,smoothstep(.0,.75,m)); return clamp(c,0.,1.); }
float ao(vec2 uv,float z){ if(uOn.x<.5||z>.99999) return 1.; float D=z<.05?-lin(z*20.,uPv):lin(z,uPj); vec2 f=uv/uAoPx-.5,i=floor(f); f-=i; float s=0.,w=1e-4; for(int k=0;k<4;k++){ vec2 o=vec2(float(k&1),float(k>>1)); vec2 q=texture2D(tAo,(i+o+.5)*uAoPx).rg; float b=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)*(1./(.02+abs(q.g-D)/(abs(D)*.03+.004))); s+=q.r*b; w+=b; } return s/w; }
vec3 lens(vec2 uv,vec2 q){ // glare around the sun and a few faint ghosts
  float v=uFlare.w; if(v>0.) v*=texture2D(tRay,vec2(.5)).g; if(v<.004) return vec3(0.); vec2 s=(uSun.xy-.5)*vec2(uRes.x/uRes.y,1.); vec3 c=vec3(0.); float r=length(q-s); c+=vec3(1.,.82,.6)*.055/(1.+r*r*90.); float st=abs(sin(atan(q.y-s.y,q.x-s.x)*4.+.6)); c+=vec3(1.,.86,.7)*.030*pow(st,18.)*exp(-r*7.);
  for(int i=0;i<4;i++){ float k=float(i); float p=.35+k*.42; vec2 g=-s*p+s*.12; float R=.030+.032*fract(k*.618+.2); float d=length(q-g); c+=mix(vec3(.35,.7,1.),vec3(1.,.55,.3),fract(k*.37))*smoothstep(R,R*.86,d)*(.35+.65*smoothstep(R*.4,R,d))*.016; } return c*v*uFlare.rgb; }
void main(){
  vec2 uv=vUv; float as=uRes.x/uRes.y; vec2 q=(uv-.5)*vec2(as,1.); float sc=uScope.x;
  if(uMir.z>0.){ vec2 p=q*uMir.z*9.; vec2 f=vec2(uMir.x*uTime*.55,-uTime*(.55+uMir.y)); float a=texture2D(uNoise,p*vec2(.35,.9)*.12+f*.11).b,b=texture2D(uNoise,p*vec2(.35,.9)*.21+f*.16+.4).b; uv+=vec2(a-.5,(b-.5)*1.6)*.0024*uMir.z*sc; }
  float ca=(uFx.x*.6+sc*.35+.05)*dot(q,q)*.010; vec3 c; vec2 dir=q/vec2(as,1.); float z=rawZ(uv),gun=step(z,.05);
  c=vec3(texture2D(tMain,uv+dir*ca).r,texture2D(tMain,uv).g,texture2D(tMain,uv-dir*ca).b);
  float bl0=uBlur*(1.-gun*uBack); float coc=0.; if(gun>.5&&uOn.w>.5&&uBack<.5){ float D=lin(z*20.,uPv); coc=clamp((.46-D)/.30,0.,1.); bl0=max(bl0,coc*coc*.0062); }
  if(bl0>.0003){ vec3 s=c; float w=1.; for(int i=0;i<14;i++){ float a=float(i)*2.39996+ign(gl_FragCoord.xy)*1.2; vec2 u2=uv+vec2(cos(a)/as,sin(a))*bl0*sqrt((float(i)+.6)/14.); float k=coc>0.?step(rawZ(u2),.05)*.9+.1:1.; s+=min(texture2D(tMain,u2).rgb,vec3(12.))*k; w+=k; } c=s/w; }
  vec3 bl=texture2D(tBloom,uv).rgb;
  if(uTherm>.5){ float t=c.r; float g=texture2D(uNoise,uv*uRes/256.+fract(uTime*vec2(7.1,3.7))).b; t=clamp(t*1.02+(g-.5)*.06,0.,1.); vec3 hot=mix(vec3(.02,.03,.04),vec3(.62,.70,.72),smoothstep(.0,.55,t)); hot=mix(hot,vec3(1.,.93,.72),smoothstep(.6,.95,t)); c=hot; }
  else {
    if(uOn.y>.5){ vec4 r=texture2D(tSsr,uv); c=c*(1.-r.a)+r.rgb; }
    float o=ao(uv,z); o=mix(o,1.,.62*smoothstep(1.1,1.8,texture2D(tMain,uv).a)); if(o<.999){ float l=dot(c,vec3(.3,.6,.1))*uExp; o=mix(o,1.,smoothstep(.35,1.6,l)*.55); vec3 al=clamp(c*uExp*1.3,0.,.75); c*=max(vec3(o),((o*(2.04*al-.332)+(-4.795*al+.6417))*o+(2.755*al+.69))*o); }
    if(uOn.z>.5){ float r=texture2D(tRay,uv).r; c+=uRayC*r*(gun>.5?.25:1.)*(1.-.6*sc); }
    c=mix(c,bl,uFx.z); c+=lens(uv,q)*(1.-sc); c*=uExp*texture2D(tExp,vec2(.5)).r; c=tone(c); }
  float vg=1.-dot(q,q)*uGrade.z; c*=clamp(vg,0.,1.); c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(1.1,.62,.55),uFx.x*smoothstep(.1,.9,length(q))); c+=uFx.w;
  if(sc>0.){ vec2 o=q-uScope.zw; float d=length(q)/uScope.y,e=length(o)/uScope.y; float m=smoothstep(1.,.972,d)*smoothstep(1.03,.80,e); float rim=smoothstep(.02,.0,abs(d-1.012))*(.10+.10*q.y/uScope.y); vec3 k=c*m+vec3(.55,.62,.7)*rim*.35+vec3(.010,.011,.013); c=mix(c,k,sc); }
  gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));
}`;
/** last pass, at screen resolution: smooth stair steps, bring back fine detail, add grain */
const OUT = /* glsl */`
varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform vec3 uK; uniform float uTime; // sharpen, grain, antialias
void main(){
  vec4 m=texture2D(t,vUv); float n=texture2D(t,vUv+vec2(0.,px.y)).a,s=texture2D(t,vUv-vec2(0.,px.y)).a,e=texture2D(t,vUv+vec2(px.x,0.)).a,w=texture2D(t,vUv-vec2(px.x,0.)).a; float hi=max(m.a,max(max(n,s),max(e,w))),lo=min(m.a,min(min(n,s),min(e,w))),rg=hi-lo; vec3 c=m.rgb;
  if(uK.z>.5&&rg>max(.045,hi*.11)){ float nw=texture2D(t,vUv+vec2(-px.x,px.y)).a,ne=texture2D(t,vUv+px).a,sw=texture2D(t,vUv-px).a,se=texture2D(t,vUv+vec2(px.x,-px.y)).a; vec2 d=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se)); float r=max((nw+ne+sw+se)*.03125,.0078),k=1./(min(abs(d.x),abs(d.y))+r); d=clamp(d*k,-8.,8.)*px; vec4 a=.5*(texture2D(t,vUv+d*(1./3.-.5))+texture2D(t,vUv+d*(2./3.-.5))),b=a*.5+.25*(texture2D(t,vUv-d*.5)+texture2D(t,vUv+d*.5)); c=(b.a<lo||b.a>hi)?a.rgb:b.rgb; }
  else { vec3 a=texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb+texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb; float k=sqrt(clamp(min(lo,1.-hi)/max(hi,.001),0.,1.))*uK.x; c=max(c+(c*4.-a)*k*.25,0.); }
  c+=(fract(sin(dot(gl_FragCoord.xy+uTime*60.,vec2(12.9898,78.233)))*43758.5453)-.5)*uK.y; gl_FragColor=vec4(c,1.);
}`;
export class Post {
  constructor(r) {
    this.r = r; this.fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.fsq.frustumCulled = false; this.cam = new THREE.Camera(); this.sc = new THREE.Scene(); this.sc.add(this.fsq); this.key = ''; const V2 = () => ({ value: new THREE.Vector2() }), V3 = (a = 0, b = a, c = a) => ({ value: new THREE.Vector3(a, b, c) }), V4 = (a = 0, b = 0, c = 0, d = 0) => ({ value: new THREE.Vector4(a, b, c, d) }), T = () => ({ value: null });
    const sm = this.sm = (f, u, defines = {}) => new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: f, uniforms: u, defines, depthTest: false, depthWrite: false, toneMapped: false }); const D = this.D = { tDepth: T(), uPj: V4(), uPv: V4() };
    this.down = sm('varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first; vec4 g(vec2 o){ vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(40.)); float w=first>.5?1./(1.+max(c.r,max(c.g,c.b))*.35):1.; return vec4(c*w,w); } void main(){ vec4 s=g(vec2(0.))*4.+g(vec2(1.))+g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.)); gl_FragColor=vec4(s.rgb/s.a,1.); }', { t: T(), px: V2(), first: { value: 0 } });
    this.up = sm('varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 s=(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb)*.125+(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv-vec2(px.x,-px.y)).rgb)*.0625+texture2D(t,vUv).rgb*.25; gl_FragColor=vec4(s,k); }', { t: T(), px: V2(), k: { value: .6 } }); this.up.transparent = true; this.up.blending = THREE.CustomBlending; this.up.blendSrc = THREE.SrcAlphaFactor; this.up.blendDst = THREE.OneMinusSrcAlphaFactor;
    this.ex = sm('uniform sampler2D t,o; uniform vec3 k; void main(){ float l=0.; for(int j=0;j<4;j++) for(int i=0;i<6;i++){ vec2 u=vec2((float(i)+.5)/6.,(float(j)+.5)/4.); vec3 c=min(texture2D(t,u).rgb,vec3(20.)); l+=log2(dot(c,vec3(.25,.65,.1))*k.x+.004); } l=exp2(l/24.); float e=clamp(pow(.34/l,.48),.74,1.75); gl_FragColor=vec4(mix(texture2D(o,vec2(.5)).r,e,k.y),0.,0.,1.); }', { t: T(), o: T(), k: V3(1) });
    this.exp = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false })); this.snap = 1; this.t = 0;
    this.comp = sm(COMP, { ...D, tMain: T(), tBloom: T(), tAo: T(), tRay: T(), tSsr: T(), tExp: T(), uNoise: U.uNoise, uScope: V4(0, .45), uFx: V4(0, 0, .055), uGrade: V4(1.1, .25, .30, .018), uOn: V4(), uFlare: V4(), uMir: V3(), uRayC: V3(), uSun: V3(), uShade: V3(1), uLight: V3(1), uRes: V2(), uAoPx: { value: new THREE.Vector2(1, 1) }, uTime: U.uTime, uExp: { value: 1 }, uTherm: U.uThermal, uBlur: { value: 0 }, uBack: { value: 0 } });
    this.out = sm(OUT, { t: T(), px: V2(), uK: V3(.5, .014, 1), uTime: U.uTime });
    this.rays = this.ssr = this.ao = null; this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); this.black.needsUpdate = true;
  }
  quality(q) { const D = this.D, V2 = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null }); this.q = q; for (const k of ['ao', 'rays', 'ssr', 'blur']) this[k]?.dispose(); this.ao = q.ao ? this.sm(AO, { ...D, uPx: V2(), uAo: { value: new THREE.Vector4(1.1, 1.25, 140, 0) } }, { SLICES: q.ao[0], STEPS: q.ao[1] }) : null; this.blur = q.ao ? this.sm(BLUR, { t: T(), uDir: V2() }) : null; this.rays = q.rays ? this.sm(RAYS, { tDepth: D.tDepth, uSun: { value: new THREE.Vector3() }, uAs: { value: 1 } }, { RSTEPS: q.rays }) : null; this.ssr = q.ssr ? this.sm(SSR, { ...D, tMain: T(), tSoft: T(), uNoise: U.uNoise, uCw: { value: new THREE.Matrix4() }, uCv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uTime: U.uTime, uRain: { value: 0 }, uPx: V2() }, { SSTEPS: q.ssr }) : null; }
  size(W, H) {
    const hf = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }), q = this.q; this.free(); this.W = W; this.H = H; const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); dt.minFilter = dt.magFilter = THREE.NearestFilter; this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: q.msaa, depthTexture: dt }); this.bl = []; let a = W, b = H; for (let i = 0; i < q.bloom; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.bl.push(hf(a, b)); }
    if (q.ao) { this.a0 = hf(W / 2, H / 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.a1 = hf(W / 2, H / 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); } if (q.rays) this.ry = hf(W / 4, H / 4); if (q.ssr) this.sr = hf(W / 2, H / 2); this.ldr = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, depthBuffer: false }); this.D.tDepth.value = dt; this.comp.uniforms.uRes.value.set(W, H);
  }
  free() { this.rt?.depthTexture?.dispose(); for (const k of ['rt', 'a0', 'a1', 'ry', 'sr', 'ldr']) { this[k]?.dispose(); this[k] = null; } this.bl?.forEach(b => b.dispose()); }
  pass(m, t) { this.fsq.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
  /** s: options of View.render, c: camera, vc: rifle camera, w: world info { sun, rayC, wet, rain, night } */
  run(s, c, vc, w, dt) {
    const u = this.comp.uniforms, D = this.D, th = U.uThermal.value > .5, W = this.W, H = this.H, k = (cam, v) => { const e = cam.projectionMatrix.elements, y = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1); v.set(e[10], e[14], y * cam.aspect, y); }; k(c, D.uPj.value); k(vc, D.uPv.value); // distance = e14 / (ndc + e10)
    let src = this.rt; if (!th) { this.bl.forEach((b, i) => { const d = this.down.uniforms; d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i ? 0 : 1; this.pass(this.down, b); src = b; }); }
    const useAo = this.ao && !th && s.ao !== false; if (useAo) { const a = this.ao.uniforms, p = [1 / this.a0.width, 1 / this.a0.height]; a.uPx.value.set(...p); a.uAo.value.set(s.scope > .5 ? .9 : 1.15, 1.35, s.scope > .5 ? 900 : 150, 0); this.pass(this.ao, this.a0); const b = this.blur.uniforms; b.t.value = this.a0.texture; b.uDir.value.set(p[0], 0); this.pass(this.blur, this.a1); b.t.value = this.a1.texture; b.uDir.value.set(0, p[1]); this.pass(this.blur, this.a0); u.uAoPx.value.set(...p); }
    const sr = this.ssr && w.wet && !th; if (sr) { const a = this.ssr.uniforms; a.tMain.value = this.rt.texture; a.tSoft.value = this.bl[1].texture; a.uCw.value.copy(c.matrixWorld); a.uCv.value.copy(c.matrixWorldInverse); a.uCam.value.copy(c.position); a.uRain.value = w.rain ? 1 : 0; a.uPx.value.set(2 / W, 2 / H); this.pass(this.ssr, this.sr); }
    if (!th) for (let i = this.bl.length - 1; i > 0; i--) { const d = this.up.uniforms; d.t.value = this.bl[i].texture; d.px.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); d.k.value = .62; this.pass(this.up, this.bl[i - 1]); }
    const sp = this.sp ||= new THREE.Vector3(), f = c.getWorldDirection(this.fd ||= new THREE.Vector3()), mu = f.dot(w.sun); sp.copy(c.position).addScaledVector(w.sun, 1000).project(c); const on = this.rays && !th && mu > .1 && w.sun.y > .01, sx = sp.x * .5 + .5, sy = sp.y * .5 + .5, off = Math.max(Math.abs(sp.x), Math.abs(sp.y)), fade = on ? Math.max(0, 1 - Math.max(0, off - 1) / 1.6) : 0; if (fade > 0) { const a = this.rays.uniforms; a.uSun.value.set(sx, sy, fade); a.uAs.value = W / H; this.pass(this.rays, this.ry); }
    if (!th) { const e = this.ex.uniforms, a = this.exp[this.t], b = this.exp[this.t ^= 1]; e.t.value = this.bl[Math.min(3, this.bl.length - 1)].texture; e.o.value = a.texture; e.k.value.set(u.uExp.value, this.snap > 0 ? 1 : 1 - Math.exp(-dt * 1.6), 0); this.snap = 0; this.pass(this.ex, b); }
    u.tMain.value = this.rt.texture; u.tBloom.value = this.bl[0].texture; u.tAo.value = useAo ? this.a0.texture : this.black; u.tRay.value = fade > 0 ? this.ry.texture : this.black; u.tSsr.value = sr ? this.sr.texture : this.black; u.tExp.value = this.exp[this.t].texture; u.uOn.value.set(useAo ? 1 : 0, sr ? 1 : 0, fade > 0 ? 1 : 0, this.q.dof ? 1 : 0); u.uSun.value.set(sx, sy, 0); u.uRayC.value.copy(w.rayC); u.uFlare.value.set(1, .9, .75, fade > 0 && off < 1 && !w.night && this.q.dof ? w.flare : 0); u.uBack.value = s.back ? 1 : 0;
    this.pass(this.comp, this.ldr); const o = this.out.uniforms; o.t.value = this.ldr.texture; o.px.value.set(1 / W, 1 / H); this.pass(this.out, null);
  }
}
