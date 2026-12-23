// เสียงทั้งหมดสังเคราะห์สด ไม่มีไฟล์เสียง: เพลงหมอลำซิ่งแบบวนลูป + เสียงตีเพี้ยนๆ
let ac = null, out, sfx, mus, noise, on = localStorage.getItem('pp_snd') !== '0', step = 0, next = 0, timer = 0, heat = 0;
export const soundOn = () => on;
export function toggle() { on = !on; localStorage.setItem('pp_snd', on ? '1' : '0'); if (out) out.gain.value = on ? 0.8 : 0; return on; }
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.8 : 0;
    const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
    sfx = ac.createGain(); sfx.connect(out); mus = ac.createGain(); mus.gain.value = 0.3; mus.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    next = ac.currentTime + 0.1; timer = setInterval(sched, 60);
  }
  if (ac.state !== 'running') ac.resume();
}
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
export const setHeat = h => (heat = h);

function tone(t, f0, f1, dur, vol, type = 'square', dst = sfx) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(t, f, dur, vol, type = 'bandpass', q = 1, f1 = f, dst = sfx) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(dst); s.start(t, Math.random() * 0.5, dur + 0.02);
}
const last = {};
export function play(n, v = 1) {
  if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime; if (t - (last[n] || 0) < 0.045) return; last[n] = t; const r = 0.92 + Math.random() * 0.16;
  switch (n) {
    case 'jump': tone(t, 260 * r, 560 * r, 0.13, 0.16, 'triangle'); break;
    case 'jump2': tone(t, 380 * r, 820 * r, 0.15, 0.16, 'triangle'); break;
    case 'land': hiss(t, 300, 0.08, 0.25 * v, 'lowpass'); break;
    case 'swing': hiss(t, 900 * r, 0.13, 0.22, 'bandpass', 1.5, 2600); break;
    case 'slap': hiss(t, 2400 * r, 0.09, 0.8 * v, 'bandpass', 0.8); tone(t, 210 * r, 70, 0.12, 0.45 * v, 'triangle'); break;
    case 'pan': [523, 1187, 1733, 2611].forEach((f, i) => tone(t, f * r, f * r * 0.995, 0.75 - i * 0.12, 0.2 * v / (i * 0.5 + 1), 'sine')); hiss(t, 3200, 0.05, 0.5); break;
    case 'fish': hiss(t, 1300 * r, 0.12, 0.9 * v, 'bandpass', 0.7, 500); tone(t, 420, 110, 0.2, 0.25, 'sine'); break;
    case 'wood': tone(t, 340 * r, 150, 0.13, 0.7 * v, 'triangle'); tone(t, 900 * r, 400, 0.05, 0.4, 'square'); break;
    case 'boom': hiss(t, 700, 0.55, 1.1, 'lowpass', 1, 60); tone(t, 130, 32, 0.5, 0.9, 'sine'); break;
    case 'splash': hiss(t, 600, 0.75, 0.75 * v, 'bandpass', 0.5, 2600); tone(t + 0.05, 160, 480, 0.18, 0.3, 'sine'); tone(t + 0.2, 220, 640, 0.13, 0.2, 'sine'); break;
    case 'chomp': tone(t, 180, 60, 0.12, 0.6, 'sawtooth'); hiss(t + 0.02, 1500, 0.06, 0.7); tone(t + 0.1, 500, 1500, 0.35, 0.25, 'sawtooth'); break;
    case 'boing': { const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.4); l.frequency.value = 24; lg.gain.value = 60; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45); o.connect(g); g.connect(sfx); o.start(t); l.start(t); o.stop(t + 0.46); l.stop(t + 0.46); break; }
    case 'pick': tone(t, 660, 660, 0.07, 0.16); tone(t + 0.07, 990, 990, 0.12, 0.16); break;
    case 'fire': hiss(t, 500, 0.4, 0.35, 'lowpass', 1, 1600); break;
    case 'spray': hiss(t, 3800, 0.08, 0.14, 'bandpass', 0.8); break;
    case 'whistle': tone(t, 1900, 2050, 0.35, 0.16, 'square'); break;
    case 'tick': tone(t, 700, 700, 0.09, 0.2); break;
    case 'go': [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.05, f, f, 0.24, 0.17)); break;
    case 'win': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(t + i * 0.1, f, f, 0.2, 0.16)); break;
    case 'lose': [392, 370, 349, 262].forEach((f, i) => tone(t + i * 0.16, f, f * 0.96, 0.25, 0.14, 'sawtooth')); break;
    case 'taunt': [0, 0.12, 0.24].forEach((d, i) => tone(t + d, (300 + i * 90) * r, (430 + i * 40) * r, 0.1, 0.16, 'sawtooth')); break;
    case 'click': tone(t, 520, 760, 0.06, 0.13, 'triangle'); break;
  }
}
// ลายแคนไมเนอร์เพนทาโทนิก คีย์ A
const S = { a: 220, c: 261.6, d: 293.7, e: 329.6, g: 392, A: 440, C: 523.3, D: 587.3, E: 659.3, G: 784 };
const MEL = ['A.CDE.DC', 'A.GAC.A.', 'g.Ae.gdc', 'd.eg.eda', 'E.EDC.DE', 'G.EDC.A.', 'C.DCA.ge', 'g.A.A...'];
const BASS = [110, 110, 98, 110, 110, 130.8, 98, 110];
function sched() {
  if (ac.state !== 'running') { next = ac.currentTime + 0.1; return; }
  if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.18) {
    const sp = 60 / (heat > 1 ? 154 : heat ? 140 : 122) / 2, s = step % 8, bar = (step >> 3) % 8, t = next + (s % 2 ? sp * 0.12 : 0);
    const n = MEL[(bar + ((step >> 6) % 3 === 2 ? 4 : 0)) % 8][s];
    if (S[n]) { tone(t, S[n], S[n], sp * 1.5, 0.17, 'sawtooth', mus); tone(t, S[n] * 1.5, S[n] * 1.5, sp * 1.3, 0.05, 'square', mus); }
    if (s % 2 === 0) tone(t, BASS[bar] * (s === 6 ? 1.5 : 1), BASS[bar] * (s === 6 ? 1.5 : 1), sp * 1.4, 0.55, 'triangle', mus);
    if (heat && s % 4 === 0) tone(t, 150, 45, 0.16, 0.95, 'sine', mus);
    if (s % 4 === 2) hiss(t, 1800, 0.1, heat ? 0.5 : 0.22, 'bandpass', 0.8, 1800, mus);
    if (s % 2) hiss(t, 8000, 0.04, 0.2, 'highpass', 1, 8000, mus);
    if (s === 0 || s === 4) tone(t, 2637, 2630, s ? 0.05 : 0.4, 0.08, 'sine', mus); // ฉิ่ง ฉับ
    step++; next += sp;
  }
}
