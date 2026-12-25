// Boot, screens and the frame loop.
import * as THREE from 'three';
import { loadCore, loadBin } from './assets.js';
import { View, QUALITY } from './render.js';
import { Vfx } from './vfx.js';
import { Sound } from './audio.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { Save } from './save.js';
import { UI } from './ui.js';
import { Net } from './net.js';
import { makeStage, customStage } from './biomes.js';
import { CITY_KEYS, toCity } from './cities.js';
import { Rng } from './rng.js';
import { clamp } from './rng.js';
const $ = i => document.getElementById(i), app = $('app'), save = new Save(), snd = new Sound(); let view, game, ui, input, net, vfx, busy = false, paused = false, mx = 0, spin = 0, menuKey;
const autoQ = () => { const t = matchMedia('(pointer:coarse)').matches; return t ? ((navigator.hardwareConcurrency || 4) >= 6 && (navigator.deviceMemory || 6) >= 4 ? 'mid' : 'low') : 'high'; };
const wantQ = () => save.d.opt.q === 'auto' ? (window.__q || autoQ()) : save.d.opt.q;
const size = () => { app.classList.toggle('rot', !!save.d.opt.rot && innerHeight > innerWidth); const w = app.clientWidth, h = app.clientHeight; view?.resize(w, h); ui?.size(w, h); };
const tap = () => { snd.vol = save.d.opt.vol; snd.start(); snd.music = save.d.opt.music; if (game?.state === 'menu') snd.pad(save.d.opt.music); };
/** every second stage is fought in a real city, unless the player fixed the battlefield */
const placed = (s, map = save.d.map || 'auto') => { const n = s.n; if (map === 'nature') return s; if (map !== 'auto') return CITY_KEYS.includes(map) ? toCity(s, map) : s; if (n % 2 || n < 2) return s; const k = n / 2 - 1, L = new Rng('tour' + Math.floor(k / CITY_KEYS.length)).shuffle(CITY_KEYS.slice()); return toCity(s, L[k % CITY_KEYS.length]); };
const act = {
  snd: k => { tap(); snd.ui(k); }, stage: () => placed(makeStage(save.d.stage)),
  play: async k => { tap(); const st = k === 'mission' ? act.stage() : k === 'range' ? customStage({ salt: 'range', n: 3, type: 'range', biome: 'meadow', tod: 'morning', wx: 'clear', dist: 620, wind: 2.4, foes: 0, allies: 0, barrels: 0 }) : ((s, m) => m === 'nature' ? s : m && m !== 'auto' ? toCity(s, m) : Math.random() < .5 ? toCity(s, CITY_KEYS[Math.random() * CITY_KEYS.length | 0]) : s)(customStage({ foes: 5, allies: 4, barrels: 4, type: 'sweep', dist: 200 + Math.random() * 280 | 0 }), save.d.map); await go(st, k, k === 'team' ? { skill: clamp(.22 + save.level * .035, .22, .85), n: 5 } : {}); },
  netStart: async () => { const c = net.cfg, cy = CITY_KEYS.includes(c.biome), s0 = customStage({ salt: 'net' + c.seed, n: 9, biome: cy ? 'town' : c.biome, tod: c.tod, dist: c.dist, wx: 'cloudy', type: 'sweep', barrels: 4, wind: 3.2 }), st = cy ? toCity(s0, c.biome) : s0; await go(st, 'team', { net, team: net.team, n: 4, goal: c.goal, skill: .42 }); net.attach(); },
  ended: e => { release(); const d = save.reward(e); snd.ui(e.win ? 1 : 2); ui.end(e, d); if (net.live) net.detach(); }, next: e => { if (e.kind === 'mission') act.play('mission'); else if (net.room) home('net'); else act.play(e.kind); },
  map: async k => { tap(); save.d.map = k; save.write(); await home('home'); },
  quit: () => { paused = false; if (net.live) { net.detach(); net.leave(); } home(); }, resume: () => { paused = false; input.active = true; lock(); }, opt: k => { if (k === 'q') { const q = wantQ(); view.setQuality(q); rebuild(); loadCore('assets/', { size: QUALITY[q].tex, aniso: QUALITY[q].aniso }).catch(() => { }); } if (k === 'rot') { size(); ui.menu(); } if (k === 'vol') snd.setVol(save.d.opt.vol); if (k === 'music') { snd.music = save.d.opt.music; snd.pad(save.d.opt.music); } },
  preview: p => { const lo = save.loadout(); if (p) { if (p.k === 'rifles') { lo.rifle = p.id; lo.camo = save.d.sel.camo[p.id] || 'none'; } else if (p.k === 'scopes') lo.scope = p.id; else if (p.k === 'camos') lo.camo = p.id; else lo.gear.add(p.id); } const k = JSON.stringify([lo.rifle, lo.scope, lo.camo, [...lo.gear].sort()]); if (game.state === 'menu' && (k !== act.k || !game.gun)) { act.k = k; game.setGun(lo); } }
};
const lock = () => { if (!input.touch && !input.noLock) try { $('gl').requestPointerLock?.()?.catch?.(() => { }); } catch { /* the first click on the scene asks again */ } }, release = () => { input.active = false; input.fire = input.hold = false; if (document.pointerLockElement) document.exitPointerLock(); };
const rebuild = () => { if (game.w) { view.setWorld(game.w, game.models); vfx.setWorld(game.w, view); if (game.kind === 'range' && game.state === 'play') game.setRange(); } };
async function build(st) { if (game.w && game.st.seed === st.seed && !game.used) return; await game.load(st, (t, k) => ui.load(t, k)); game.used = false; }
async function go(st, kind, o) { if (busy) return; busy = true; snd.pad(false); ui.load('กำลังไปที่สนาม', .05); $('dlg').hidden = true; await new Promise(r => setTimeout(r, 30)); game.state = 'menu'; if (game.used || !game.w || game.st.seed !== st.seed) { game.used = false; await game.load(st, (t, k) => ui.load(t, k)); } game.used = true; game.start(kind, o); vfx.p.length = 0; paused = false; ui.close(); ui.startHud(); menuKey.intensity = 0; view.comp.uniforms.uBlur.value = 0; warm(); ui.loaded(); input.active = true; input.dx = input.dy = 0; input.stance = null; lock(); busy = false; }
/** compile shaders for both cameras before the first frame is shown */
function warm() { game.update(.001, input); view.render(game.ro); }
async function home(tab = 'home') { if (busy) return; busy = true; release(); paused = false; app.classList.remove('cine'); game.state = 'menu'; ui.load('กลับฐาน', .05); await new Promise(r => setTimeout(r, 30)); const st = act.stage(); await game.load(st, (t, k) => ui.load(t, k)); game.used = false; act.k = ''; ui.open(tab); menuKey.intensity = 1.7; warm(); ui.loaded(); snd.ambient(st.wind * .6, 0); snd.pad(save.d.opt.music); busy = false; }
function keys(c) {
  const g = game, z = g.ads > .8, a = { ads: () => { g.adsT = !g.adsT; }, reload: () => g.reload(), range: () => g.measure(), dial: () => g.dial(), thermal: () => { if (g.S.thermal && z) { g.thermal = !g.thermal; snd.click(); } }, stance: () => { input.stance = (g.p.stance + 1) % 3; }, nest: () => g.nextPost(1), eu: () => g.turret(.1, 0), ed: () => g.turret(-.1, 0), wl: () => g.turret(0, -.1), wr: () => g.turret(0, .1), pause: () => pause(), unlock: () => pause(), use: () => { if (!z) g.use(); } }, k = { Space: 'use', KeyH: 'use', KeyR: 'reload', KeyF: 'range', KeyG: 'dial', KeyT: 'thermal', KeyV: 'nest', ArrowUp: 'eu', ArrowDown: 'ed', ArrowLeft: 'wl', ArrowRight: 'wr', Escape: 'pause', KeyP: 'pause' }; if (g.state !== 'play') return; if (g.cam) { if (c === 'pause' || k[c] === 'pause') pause(); else g.endCam(); return; }
  if (c === 'KeyC') input.stance = g.p.stance === 1 ? 0 : 1; else if (c === 'KeyZ') input.stance = g.p.stance === 2 ? 0 : 2; else if (c === 'KeyX') input.stance = 0; else if (c === 'KeyB') ui.dope(); else (a[c] || a[k[c]])?.();
}
function pause() { if (paused || game.state !== 'play') return; paused = !net.live; release(); ui.pause(); }
let last = 0, slow = 0, fast = 0, acc = 0, cnt = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; const dt = clamp(raw, .001, .05); if (!game?.w || busy) return; tick(dt);
  watch(raw);
}
function tick(dt) {
  input.zoomed = game.zoomed; input.tick(dt); if (!paused) game.update(dt, input); if (net.live) net.update(dt);
  if (game.state === 'menu') { menuGun(dt); ui.windline(dt, game.st.wind); game.ro = { scope: 0, vm: !!game.gun, sunMul: .9, blur: .0032, back: 1 }; } else ui.update(dt); view.render(game.ro || {});
}
/** trade resolution, then detail, for a steady frame rate; back off if the device is simply capped at 30 */
let base = 0, dud = 0, capped = false;
function watch(raw) {
  if (game.state !== 'play' || paused || capped || document.visibilityState !== 'visible') return; acc += raw; if (++cnt < 45) return; const ms = acc / cnt * 1000; acc = cnt = 0;
  if (ms > 27) { fast = 0; if (++slow < 2) return; slow = 0; if (base && ms > base * .95) { if (++dud >= 2) { capped = true; view.scale = 1; size(); return; } } else dud = 0; base = ms; if (view.scale > .62) { view.scale *= .84; size(); } else if (save.d.opt.q === 'auto' && view.qn !== 'low') { window.__q = view.qn === 'ultra' ? 'high' : view.qn === 'high' ? 'mid' : 'low'; view.scale = .85; view.setQuality(window.__q); rebuild(); } }
  else if (ms < 14.5) { slow = 0; if (++fast > 5 && view.scale < 1) { fast = 0; view.scale = Math.min(1, view.scale * 1.12); size(); } } else slow = fast = 0;
}
function menuGun(dt) { const g = game.gun; if (!g) return; const c = view.vmCam, a = c.aspect, port = a < 1.1, arms = ui.tab === 'arms'; g.g.visible = ui.tab === 'home' || arms; spin += dt; mx += (0 - mx) * dt * .4; c.fov = 26; c.updateProjectionMatrix(); const T = Math.tan(13 * Math.PI / 180), L = 1.42, fill = port ? .86 : arms ? .60 : .60, d = Math.max(L / 2 / (T * a * fill), 1.9), hw = T * d * a, hh = T * d; const x = port ? 0 : hw * (arms ? .36 : .42), y = port ? hh * (arms ? .42 : .37) : hh * (arms ? .20 : .12); g.g.position.set(x, y, -d); g.g.rotation.set(.10, -Math.PI / 2 + .22 + Math.sin(spin * .35) * .16 + mx, 0, 'YXZ'); const k = g.g.localToWorld ? new THREE.Vector3(0, -.05, .12).applyEuler(g.g.rotation) : null; if (k) g.g.position.sub(k); }
async function boot() {
  ui = null; const L = (t, k) => { $('lt').textContent = t; $('lb').style.width = k * 100 + '%'; }; L('โหลดพื้นผิว', .06); let n = 0; const step = x => (L('โหลดโมเดล', .06 + .5 * ++n / 7), x), q = wantQ();
  view = new View($('gl'), q); view.vm.add(menuKey = new THREE.DirectionalLight(0xfff2e0, 1.7)); menuKey.position.set(-2, 3, 4);
  const [, rifles, people, props, trees, street, foliage] = await Promise.all([loadCore('assets/', { size: QUALITY[q].tex, aniso: QUALITY[q].aniso, progress: step }), ...['rifles', 'people', 'props', 'trees', 'street'].map(f => loadBin(`assets/${f}.json`).then(step)), new THREE.TextureLoader().loadAsync('assets/foliage.webp').then(step)]); Object.assign(props.mesh, street.mesh); Object.assign(props.extra, street.extra); foliage.colorSpace = THREE.SRGBColorSpace; foliage.anisotropy = 4;
  vfx = new Vfx(view); game = new Game(view, { rifles, people, props, trees, foliage }, snd, save); game.vfx = vfx; input = new Input(app, save); input.act = keys; net = new Net(game, save); ui = new UI(app, game, save, input, net, act); size(); addEventListener('resize', size); new ResizeObserver(size).observe(app); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (game.state === 'play' && !net.live) pause(); snd.ctx?.suspend?.(); } else snd.ctx?.resume?.(); }); addEventListener('pointerdown', tap, { capture: true }); window.__G = { game, view, ui, input, save, net, vfx, act, home, go, snd, tick };
  save.cloud(); await home(); requestAnimationFrame(frame); if (!window.claude?.use) { const r = new URLSearchParams(location.search).get('room'); if (r) { ui.invite = r.replace(/\D/g, '').slice(0, 6); ui.open('net'); } }
}
boot().catch(e => { console.error(e); $('load').classList.remove('off'); $('lt').textContent = 'เปิดเกมไม่สำเร็จ เบราว์เซอร์นี้อาจไม่รองรับ WebGL 2 ลองเปิดด้วย Chrome หรือ Safari รุ่นล่าสุด'; });
