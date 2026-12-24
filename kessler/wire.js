// How a phone finds the wall. They meet in a room of Sam's Invisible Hands relay, which passes on only short labels and numbers, so the few hundred characters two browsers need to reach each other directly go through it in pieces.
// Once they have, the phone talks straight to this computer and the relay is out of it. If a network won't let them, what the hands do goes through the relay as numbers: a little later, but it plays.
// A phone says one of six things: [mx, my, ax, ay, buttons], two thumbs or two flippers; ['p', six numbers, buttons, token, n], how it is held, as aim.js has it; ['q', x, y, buttons, token, n], a finger that carries the light about; ['a', what, n], a word, said more than once so that it is heard; ['s', key, v, w, n], one of the things it can change (js/board.js) and what it should be; ['w', s, v, open], which list of those it has. n: so that what arrives late can be told from what is new.
const RELAY = 'wss://invisible-hands.samuelling.workers.dev/room/', ICE = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }], HOST = 'flowscape', PHONE = 'flowscape-pad', PIECE = 60, MANY = 120, LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => LETTERS[b % LETTERS.length]).join('');
export const tidy = c => String(c || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
const wait = ms => new Promise(r => setTimeout(r, ms)), relay = () => globalThis.KESSLER_RELAY || RELAY;

// a seat at the relay, which comes back by itself if the line drops
class Line {
  constructor(code, app, name, on) { Object.assign(this, { code, app, name, on, tries: 0, over: false }); this.open(); }
  open() { if (this.over) return; const w = this.w = new WebSocket(`${relay()}fs-kessler-${this.code}?app=${this.app}&name=${encodeURIComponent(this.name)}`); w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'welcome') { this.tries = 0; this.id = m.id; } if (m.t === 'batch') for (const q of m.m || []) this.on({ ...q, from: m.from }); else this.on(m); }; w.onclose = e => { if (this.over || this.w !== w) return; this.id = null; const no = e.code >= 4001 && e.code < 4100 && e.code !== 4030; this.on({ t: 'lost', no }); if (!no) { const s = Math.min(12, 1.2 * 1.8 ** this.tries++); setTimeout(() => this.open(), s * 1000); } }; w.onerror = () => {}; }
  send(m) { if (this.w?.readyState === 1) this.w.send(JSON.stringify(m)); }
  // anything longer goes in pieces, as the labels of a list
  cut(to, kind, text) { const s = btoa(String.fromCharCode(...new TextEncoder().encode(text))), n = Math.ceil(s.length / PIECE); for (let a = 0; a < n; a += MANY) this.send({ t: 'describe', to, outs: [], params: Array.from({ length: Math.min(MANY, n - a) }, (_, i) => ({ id: `${kind}.${a + i}.${n}`, label: s.slice((a + i) * PIECE, (a + i + 1) * PIECE) })) }); }
  tell(to, kind, desc) { this.cut(to, kind, JSON.stringify({ t: desc.type, s: desc.sdp })); }
  close() { this.over = true; try { this.w?.close(); } catch { /* gone */ } }
}
// and is put together again here. Gives the text once the last piece is in
class Pieces {
  constructor() { this.of = new Map(); }
  take(m, kind) { const P = (m.params || []).filter(p => p.id?.startsWith(kind + '.') && p.label); if (!P.length) return null; const n = +P[0].id.split('.')[2], k = m.from + kind; let q = this.of.get(k); if (!q || q.n !== n || P.some(p => p.id === `${kind}.0.${n}`)) this.of.set(k, q = { n, got: new Map() }); for (const p of P) q.got.set(+p.id.split('.')[1], p.label); if (!(n > 0 && n < 900) || q.got.size < n) return null; this.of.delete(k); try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(Array.from({ length: n }, (_, i) => q.got.get(i)).join('')), c => c.charCodeAt(0)))); } catch { return null; } }
}
const desc = q => q ? { type: q.t, sdp: q.s } : null;
// every way in is gathered first, so that one message each way is enough
const gathered = (pc, most = 1800) => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, most); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
const N = v => Math.max(0, Math.min(1, v));

// ---- at the wall. taken(): another window of FlowScape already has this code. on: { phone(id) says which of four it is, or -1, gone(id), sticks(id, c), aim(id, a), word(id, what), state(s) }
export class Host {
  constructor(code, on) { this.on = on; this.code = code; this.P = new Map(); this.bits = new Pieces(); this.others = new Set(); this.state = 'opening'; this.line = new Line(code, HOST, 'The wall', m => this.hear(m)); }
  set(s) { if (this.state !== s) { this.state = s; this.on.state?.(s); } }
  async hear(m) {
    if (m.t === 'welcome') { this.set('open'); this.others = new Set(m.peers.filter(p => p.app === HOST).map(p => p.id)); if (this.others.size) setTimeout(() => { if (this.others.size && !this.line.over) this.on.taken?.(); }, 2600); for (const p of m.peers) if (p.app === PHONE) this.meet(p.id); } if (m.t === 'lost') this.set(m.no ? 'shut' : 'opening'); if (m.t === 'join' && m.peer.app === PHONE) this.meet(m.peer.id); if (m.t === 'leave') { this.others.delete(m.id); const p = this.P.get(m.id); if (p && !p.live) this.lose(m.id); }
    if (m.t === 'state' && this.P.has(m.from)) { const o = m.outs, p = this.P.get(m.from), f = k => o[k] === undefined ? 0 : o[k] * 2 - 1, i = (k, n) => Math.round((o[k] || 0) * n); if (!p.live) this.take(p, o.w !== undefined ? ['w', i('w', 16) - 1, i('v', 16) - 1, i('o', 1)] : o.s !== undefined ? ['s', i('s', 255), o.v || 0, o.x || 0, i('n', 1000)] : o.k === undefined ? [f('mx'), f('my'), f('ax'), f('ay'), i('b', 15)] : i('k', 3) === 3 ? ['a', i('b', 31), i('n', 1000)] : i('k', 3) === 2 ? ['q', o.x, o.y, i('b', 15), o.tk, i('n', 1000)] : ['p', f('p0'), f('p1'), f('p2'), f('p3'), f('p4'), f('p5'), i('b', 15), o.tk, i('n', 1000)]); }
    if (m.t === 'describe') { const d = desc(this.bits.take(m, 'o')); if (d) this.answer(m.from, d).catch(e => console.warn('phone', e)); }
  }
  meet(id) { if (this.P.has(id)) return this.P.get(id); const p = { id, live: false, seen: performance.now() }; this.P.set(id, p); return p; }
  async answer(id, offer) {
    const p = this.meet(id); p.pc?.close(); const pc = p.pc = new RTCPeerConnection({ iceServers: ICE }); pc.ondatachannel = e => { if (e.channel.label === 'eye') return this.on.eye?.(id, e.channel); const d = p.dc = e.channel; const up = () => { p.live = true; this.greet(p); }; if (d.readyState === 'open') up(); else d.onopen = up; d.onmessage = q => { try { const v = JSON.parse(q.data); if (v === 'bye') return this.lose(id); this.take(p, v); } catch { /* not ours */ } }; d.onclose = () => { if (p.dc === d) { p.live = false; this.lose(id); } }; };
    pc.onconnectionstatechange = () => { if (pc === p.pc && ['failed', 'closed'].includes(pc.connectionState)) { p.live = false; if (pc.connectionState === 'closed') this.lose(id); } }; await pc.setRemoteDescription(offer); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); this.line.tell(id, 'a', pc.localDescription);
  }
  // the first word from a phone, by whichever way, is somebody picking it up
  take(p, v) {
    p.seen = performance.now(); if (p.seat === undefined || p.seat < 0) { p.seat = this.on.phone(p.id) ?? -1; this.greet(p); if (p.seat < 0) return; } const late = (n, k = 'n') => { const d = ((n - (p[k] ?? n - 1)) % 1001 + 1001) % 1001; if (d === 0 || d > 500) return true; p[k] = n; return false; };
    if (v[0] === 'w') return this.on.look?.(p.id, v[1], v[2], !!v[3]); if (v[0] === 's') { if (!late(v[4], 'sn') && [v[1], v[2], v[3]].every(Number.isFinite)) this.on.set?.(p.id, v[1], v[2], v[3]); return; }
    if (v[0] === 'a') { if (v[2] !== p.word) { p.word = v[2]; this.on.word(p.id, v[1]); } return; } if (v[0] === 'p' || v[0] === 'q') { const m = v[0] === 'p' ? 7 : 3, q = v.slice(1, m); if (!late(v[m + 2]) && q.every(Number.isFinite)) this.on.aim(p.id, { held: m > 3 ? q : null, at: m > 3 ? null : q, bits: v[m] | 0, token: v[m + 1] }); return; } const [mx, my, ax, ay, b] = v; this.on.sticks(p.id, { mx, my, ax, ay, fire: !!(b & 1), dash: !!(b & 2), tether: !!(b & 4), nova: !!(b & 8) });
  }
  greet(p) { if (p.seat !== undefined) this.say(p.id, { n: p.seat }); if (p.seat >= 0) this.on.met?.(p.id); }
  // m: small numbers, so that either way will carry it: n, ctx, seat, cal, pips, max, nova, left, up, side, buzz. Words only go straight across
  say(id, m) { const p = this.P.get(id); if (!p) return; if (p.live && p.dc?.readyState === 'open') { try { p.dc.send(JSON.stringify(m)); } catch { /* full */ } return; } const o = {}; for (const k in m) if (typeof m[k] === 'number') o[k] = N((m[k] + 1) / (k === 'buzz' ? 1001 : 17)); this.line.send({ t: 'state', to: id, outs: o }); }
  // a longer thing for a phone to know: what it can change, and how it stands
  show(id, o) { const p = this.P.get(id); if (!p) return; const s = JSON.stringify({ board: o }); if (p.live && p.dc?.readyState === 'open') { try { p.dc.send(s); } catch { /* full */ } } else this.line.cut(id, 'b', s); }
  lose(id) { const p = this.P.get(id); if (!p) return; this.P.delete(id); p.pc?.close(); this.on.gone(id); }
  tick() { const t = performance.now(); for (const [id, p] of this.P) if (p.seat >= 0 && t - p.seen > (p.busy ? 90000 : 9000)) this.lose(id); }   // a phone says something every second, even when nobody touches it, unless it is busy working out a shape
  close() { for (const id of [...this.P.keys()]) this.lose(id); this.line.close(); }
}

// ---- in the hand. on: { say(m), state(s) }
export class Phone {
  constructor(code, on) { this.on = on; this.bits = new Pieces(); this.live = false; this.t = 0; this.last = ''; this.host = null; this.n = Math.floor(Math.random() * 1000); this.w = Math.floor(Math.random() * 1000); this.line = new Line(code, PHONE, 'Phone', m => this.hear(m)); this.watch = setTimeout(() => { if (!this.host) this.on.state('nobody'); }, 7000); }
  async hear(m) {
    if (m.t === 'welcome') { const h = m.peers.find(p => p.app === HOST); if (h) this.call(h.id); } if (m.t === 'join' && m.peer.app === HOST) this.call(m.peer.id); if (m.t === 'leave' && m.id === this.host) { this.host = null; if (!this.live) this.on.state('nobody'); } if (m.t === 'lost') { if (m.no) this.on.state('shut'); else if (!this.live) this.on.state('looking'); }
    if (m.t === 'describe' && m.from === this.host) { const d = desc(this.bits.take(m, 'a')), b = this.bits.take(m, 'b'); if (d && this.pc?.signalingState === 'have-local-offer') this.pc.setRemoteDescription(d).catch(() => {}); if (b) this.on.say(b); } if (m.t === 'state' && m.from === this.host) { const o = {}; for (const k in m.outs) o[k] = Math.round(m.outs[k] * (k === 'buzz' ? 1001 : 17) * 10) / 10 - 1; if (o.nova !== undefined) o.nova = Math.round(o.nova * 10) / 10; this.on.say(o); }
  }
  async call(id) {
    this.host = id; clearTimeout(this.watch); this.on.state('found'); try { this.pc?.close(); const pc = this.pc = new RTCPeerConnection({ iceServers: ICE }), d = this.dc = pc.createDataChannel('pad', { ordered: false, maxRetransmits: 0 }); d.onopen = () => { this.live = true; this.on.state('direct'); this.last = ''; }; d.onclose = () => { if (this.dc !== d) return; this.live = false; this.on.state(this.host ? 'looking' : 'nobody'); setTimeout(() => { if (this.dc === d && !this.live && this.line.id && this.host) this.call(this.host); }, 1500); }; d.onmessage = e => { try { this.on.say(JSON.parse(e.data)); } catch { /* not ours */ } }; await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (this.pc === pc) this.line.tell(id, 'o', pc.localDescription); } catch (e) { console.warn(e); }
    await wait(5000); if (!this.live && this.host === id) this.on.state('relayed');
  }
  // the sticks, as often as it is worth: straight away when they change, and now and then when they don't. hot: this must not get lost, so say it several times
  sticks(v, hot = false) { const t = performance.now(), s = JSON.stringify(v), gap = this.live ? (hot ? 8 : 15) : 50; if (!this.host || t - this.t < (s === this.last && !hot ? (this.live ? 400 : 1000) : gap)) return; this.t = t; this.last = s; if (this.live) { try { this.dc.send(s); } catch { /* full */ } } else this.line.send({ t: 'state', to: this.host, outs: { mx: (v[0] + 1) / 2, my: (v[1] + 1) / 2, ax: (v[2] + 1) / 2, ay: (v[3] + 1) / 2, b: v[4] / 15 } }); }
  // how it is held (six numbers), or a finger's place (two). The same rules, but these are numbered
  aim(v, bits, token, hot = false) { const t = performance.now(), gap = this.live ? (hot ? 4 : 11) : 50; if (!this.host || t - this.t < gap) return; this.t = t; this.last = ''; this.n = (this.n + 1) % 1001; const six = v.length > 2; if (this.live) { try { this.dc.send(JSON.stringify([six ? 'p' : 'q', ...v.map(q => Math.round(q * 1e5) / 1e5), bits, token, this.n])); } catch { /* full */ } } else this.line.send({ t: 'state', to: this.host, outs: { k: six ? 1 / 3 : 2 / 3, ...(six ? Object.fromEntries(v.map((q, i) => ['p' + i, N((q + 1) / 2)])) : { x: N(v[0]), y: N(v[1]) }), b: bits / 15, tk: token, n: this.n / 1000 } }); }
  // one word, three times over, because nothing here is sent twice by itself
  word(what) { const n = this.w = (this.w + 1) % 1001, say = () => { if (!this.host) return; if (this.live) { try { this.dc.send(JSON.stringify(['a', what, n])); } catch { /* full */ } } else this.line.send({ t: 'state', to: this.host, outs: { k: 1, b: what / 31, n: n / 1000 } }); }; say(); setTimeout(say, 45); setTimeout(say, 110); }
  // which list of things to change it has, how that stood last, and whether it is in front of somebody now. The wall sends whatever is newer
  look(s, v, open) { if (!this.host) return; if (this.live) { try { this.dc.send(JSON.stringify(['w', s, v, open ? 1 : 0])); } catch { /* full */ } } else this.line.send({ t: 'state', to: this.host, outs: { w: (s + 1) / 16, v: (v + 1) / 16, o: open ? 1 : 0 } }); }
  // One thing changed. While a finger slides, as often as it is worth; the last of it, and every tap (sure), three times over
  set(key, v, w = 0, sure = true) {
    const t = performance.now(); if (!this.host || (!sure && t - (this.ts || 0) < (this.live ? 32 : 130))) return; this.ts = t; const n = this.sn = ((this.sn ?? Math.floor(Math.random() * 1000)) + 1) % 1001, f = q => Math.round(q * 1e6) / 1e6, say = () => { if (!this.host || this.sn !== n && !sure) return; if (this.live) { try { this.dc.send(JSON.stringify(['s', key, f(v), f(w), n])); } catch { /* full */ } } else this.line.send({ t: 'state', to: this.host, outs: { s: key / 255, v: N(v), x: N(w), n: n / 1000 } }); }; say(); if (sure) { setTimeout(say, 45); setTimeout(say, 110); }
  }
  // try once more to reach each other directly. An iPhone tells its own address on the network only once a page has its camera, so it's worth asking again then
  again() { if (!this.live && this.host && performance.now() - (this.asked || 0) > 6000) { this.asked = performance.now(); this.call(this.host); } }
  // a second way across, on which nothing gets lost, for a phone that is the camera. None if the two only reach each other through the relay
  eye() { return this.live && this.pc ? this.pc.createDataChannel('eye', { ordered: true }) : null; }
  close() { try { if (this.live) this.dc.send('"bye"'); } catch { /* gone */ } this.pc?.close(); this.line.close(); }
}
