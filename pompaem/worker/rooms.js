// ห้องแข่ง: ส่งต่อข้อความระหว่างผู้เล่นในห้องเดียวกันเท่านั้น ไม่เก็บชื่อหรือข้อมูลเกม
// หนึ่งห้อง = หนึ่ง Durable Object ใช้โหมด hibernation จึงไม่กินโควตาตอนห้องเงียบ
import { DurableObject } from 'cloudflare:workers';

const MAX_PEERS = 4, MAX_BYTES = 16384, MAX_RATE = 140; // ข้อความต่อวินาทีต่อคน
const ORIGIN = /^(https:\/\/([a-z0-9-]+\.)?pompaem\.pages\.dev|https:\/\/arsbeal\.github\.io|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;

export default {
  async fetch(req, env) {
    const u = new URL(req.url), code = u.searchParams.get('room') || '';
    if (u.pathname !== '/ws') return new Response('pompaem rooms');
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
    if (!ORIGIN.test(req.headers.get('Origin') || '')) return new Response('origin not allowed', { status: 403 });
    if (!/^\d{5}$/.test(code) || !/^[a-z0-9]{16,40}$/.test(u.searchParams.get('key') || '')) return new Response('bad room', { status: 400 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.rate = new Map(); }

  async fetch(req) {
    const u = new URL(req.url), key = u.searchParams.get('key'), create = u.searchParams.get('create') === '1';
    // เลขประจำตัวมาจากกุญแจลับของเครื่องนั้น คนอื่นจึงสวมรอยไม่ได้
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
    const id = [...h.slice(0, 5)].map(b => b.toString(16).padStart(2, '0')).join('');
    const { 0: client, 1: ws } = new WebSocketPair();
    const live = this.peers().filter(p => p.id !== id);
    const hostId = await this.ctx.storage.get('host');
    const hostHere = live.some(p => p.id === hostId);
    let err = '';
    if (create) { if (hostHere || (live.length && hostId !== id)) err = 'taken'; }
    else if (id !== hostId && !hostHere) err = 'nohost';
    else if (live.length >= MAX_PEERS) err = 'full';
    if (err) { ws.accept(); ws.send(JSON.stringify({ s: 'err', e: err })); ws.close(4000, err); return new Response(null, { status: 101, webSocket: client }); }

    if (create) await this.ctx.storage.put('host', id);
    for (const old of this.ctx.getWebSockets(id)) { old.serializeAttachment({ id, old: 1 }); try { old.close(4001, 'replaced'); } catch {} }
    this.ctx.acceptWebSocket(ws, [id]);
    ws.serializeAttachment({ id });
    ws.send(JSON.stringify({ s: 'hi', id, host: create ? id : hostId, peers: live.map(p => p.id) }));
    this.cast(JSON.stringify({ s: 'join', id }), id);
    return new Response(null, { status: 101, webSocket: client });
  }

  peers() { return this.ctx.getWebSockets().map(ws => ({ ws, ...ws.deserializeAttachment() })).filter(p => p.id && !p.old && p.ws.readyState === 1); }
  cast(text, except, to) { for (const p of this.peers()) if (p.id !== except && (!to || p.id === to)) try { p.ws.send(text); } catch {} }

  webSocketMessage(ws, msg) {
    const { id, old } = ws.deserializeAttachment() || {};
    if (!id || old || typeof msg !== 'string' || msg.length > MAX_BYTES) return;
    const now = Date.now(), r = this.rate.get(id) || { t: now, n: 0 };
    if (now - r.t > 1000) { r.t = now; r.n = 0; }
    this.rate.set(id, r);
    if (++r.n > MAX_RATE) return;
    let m; try { m = JSON.parse(msg); } catch { return; }
    if (!m || typeof m !== 'object') return;
    this.cast(JSON.stringify({ f: id, d: m.d }), id, typeof m.to === 'string' ? m.to : undefined);
  }
  async gone(ws) {
    try { ws.close(1000); } catch { /* ปิดไปแล้ว */ } // ตอบรับการปิด ไม่งั้นฝั่งเครื่องเล่นจะค้างและไม่ต่อใหม่
    const a = ws.deserializeAttachment(); if (!a?.id || a.old) return;
    ws.serializeAttachment({ id: a.id, old: 1 }); this.rate.delete(a.id);
    this.cast(JSON.stringify({ s: 'leave', id: a.id }), a.id);
    if (!this.peers().length) await this.ctx.storage.deleteAll();
  }
  webSocketClose(ws) { return this.gone(ws); }
  webSocketError(ws) { return this.gone(ws); }
}
