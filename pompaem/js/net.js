// ห้องออนไลน์: ต่อผ่านเซิร์ฟเวอร์ห้องบน Cloudflare ก่อน แล้วพยายามต่อตรงระหว่างเครื่อง (WebRTC) ให้ลื่นขึ้น
// ต่อตรงไม่ได้ (เน็ตมือถือบางค่าย) ก็เล่นต่อผ่านเซิร์ฟเวอร์ได้เลย ไม่ต้องทำอะไรเพิ่ม
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const SERVER = new URLSearchParams(location.search).get('ws') && local ? new URLSearchParams(location.search).get('ws')
  : local ? 'ws://127.0.0.1:8787' : 'wss://pompaem-rooms.pariwattokasaem.workers.dev';
const NORTC = local && new URLSearchParams(location.search).has('nortc');
const ICE = { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }] };
const newKey = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');

export class Room {
  constructor() { this.key = newKey(); this.peers = new Map(); this.on = {}; this.closed = false; this.id = null; this.host = null; this.tries = 0; }
  emit(n, ...a) { this.on[n]?.(...a); }
  get isHost() { return this.id !== null && this.id === this.host; }

  async create() {
    for (let i = 0; i < 6; i++) {
      this.code = String(10000 + Math.floor(Math.random() * 90000));
      try { await this.open(true); return this.code; } catch (e) { if (e.message !== 'taken') throw e; }
    }
    throw new Error('taken');
  }
  join(code) { this.code = code; return this.open(false); }

  open(create) {
    return new Promise((ok, no) => {
      const ws = new WebSocket(`${SERVER}/ws?room=${this.code}&key=${this.key}${create ? '&create=1' : ''}`); this.ws = ws; this.create_ = create;
      const to = setTimeout(() => { no(new Error('timeout')); ws.close(); }, 9000); let up = false;
      ws.onmessage = ev => {
        let m; try { m = JSON.parse(ev.data); } catch { return; }
        if (m.s === 'err') { clearTimeout(to); no(new Error(m.e)); return; }
        if (m.s === 'hi') {
          clearTimeout(to); up = true; this.tries = 0; this.id = m.id; this.host = m.host;
          for (const id of m.peers) this.meet(id); ok();
          return;
        }
        if (m.s === 'join') return this.meet(m.id);
        if (m.s === 'leave') { const p = this.peers.get(m.id); if (p) { p.gone = true; clearTimeout(p.tm); p.tm = setTimeout(() => { if (p.gone) this.drop(m.id); }, p.dc?.readyState === 'open' ? 12000 : 7000); } return; }
        if (m.f) this.recv(m.f, m.d);
      };
      ws.onclose = () => {
        clearTimeout(to); if (!up) { no(new Error('offline')); return; }
        if (this.closed || this.ws !== ws) return;
        this.retry();
      };
    });
  }
  retry() {
    if (this.closed) return;
    if (++this.tries > 8) { this.closed = true; this.emit('lost'); return; }
    this.emit('weak');
    setTimeout(() => { if (!this.closed) this.open(this.create_).then(() => this.emit('back')).catch(() => this.retry()); }, 600 + this.tries * 500);
  }
  meet(id) {
    let p = this.peers.get(id); if (p) { p.gone = false; clearTimeout(p.tm); }
    else { p = { id }; this.peers.set(id, p); }
    if (this.isHost && (!p.dc || p.dc.readyState !== 'open')) this.dial(p);
    this.emit('peer', id);
  }
  drop(id) { const p = this.peers.get(id); if (!p) return; clearTimeout(p.tm); p.pc?.close(); this.peers.delete(id); this.emit('leave', id); }

  recv(from, d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'rtc') return this.signal(from, d).catch(() => {});
    if (!this.peers.has(from)) this.meet(from);
    this.emit('msg', from, d);
  }
  // fast = ข้อมูลที่หายได้ (ภาพล่าสุดชนะ) ส่งทางตรงถ้ามี
  send(to, d, fast) {
    const p = this.peers.get(to);
    if (fast && p?.dc?.readyState === 'open') { if (p.dc.bufferedAmount < 60000) p.dc.send(JSON.stringify(d)); return true; }
    if (this.ws?.readyState === 1 && !(fast && this.ws.bufferedAmount > 40000)) this.ws.send(JSON.stringify({ to, d }));
    return false;
  }
  all(d) { for (const id of this.peers.keys()) this.send(id, d); }
  direct(id) { return this.peers.get(id)?.dc?.readyState === 'open'; }

  pc(p) {
    p.pc?.close(); const pc = p.pc = new RTCPeerConnection(ICE); p.ice = [];
    pc.onicecandidate = e => { if (e.candidate) this.send(p.id, { t: 'rtc', c: e.candidate.toJSON() }); };
    return pc;
  }
  wire(p, dc) { p.dc = dc; dc.onmessage = e => { try { this.recv(p.id, JSON.parse(e.data)); } catch { /* ข้อความเสีย ทิ้งไป */ } }; }
  async dial(p) {
    if (NORTC || !window.RTCPeerConnection) return;
    const pc = this.pc(p); this.wire(p, pc.createDataChannel('g', { ordered: false, maxRetransmits: 0 }));
    await pc.setLocalDescription(await pc.createOffer()); this.send(p.id, { t: 'rtc', o: pc.localDescription.sdp });
  }
  async signal(from, d) {
    if (NORTC) return;
    let p = this.peers.get(from); if (!p) { p = { id: from }; this.peers.set(from, p); }
    if (typeof d.o === 'string') {
      if (from !== this.host) return;
      const pc = this.pc(p); pc.ondatachannel = e => this.wire(p, e.channel);
      await pc.setRemoteDescription({ type: 'offer', sdp: d.o }); await pc.setLocalDescription(await pc.createAnswer());
      this.send(from, { t: 'rtc', a: pc.localDescription.sdp });
    } else if (typeof d.a === 'string') await p.pc?.setRemoteDescription({ type: 'answer', sdp: d.a });
    else if (d.c && p.pc) { if (p.pc.remoteDescription) await p.pc.addIceCandidate(d.c); else p.ice.push(d.c); }
    if (p.pc?.remoteDescription && p.ice.length) { const q = p.ice; p.ice = []; for (const c of q) await p.pc.addIceCandidate(c); }
  }
  close() { this.closed = true; this.ws?.close(); for (const p of this.peers.values()) { clearTimeout(p.tm); p.pc?.close(); } this.peers.clear(); }
}
export const ERR = { taken: 'หาเลขห้องว่างไม่ได้ ลองกดสร้างอีกครั้ง', nohost: 'ไม่พบห้องนี้ เช็กเลขกับเพื่อน หรือให้เพื่อนเปิดห้องค้างไว้', full: 'ห้องเต็มแล้ว (4 คน)', timeout: 'ต่อเซิร์ฟเวอร์ห้องไม่ได้ ลองใหม่อีกครั้ง', offline: 'ต่อเซิร์ฟเวอร์ห้องไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่' };
