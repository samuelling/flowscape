// Puts a piece on. The writing (compose.js of each piece) runs a couple of seconds ahead, the studio (core.js) plays it, and the light on the wall reads the same page at the same moment.
const FILE = new URL('./core.js', import.meta.url), ready = new Map(), AHEAD = 2.4;
// wave tables, and drums that are worked out, take a moment, so a helper does it off to one side
const prepare = (sr, want) => { const key = sr + want.join(); if (!ready.has(key)) { const p = new Promise((ok, no) => { const w = new Worker(FILE, { type: 'module' }); w.onmessage = e => { ok(e.data); w.terminate(); }; w.onerror = e => { w.terminate(); no(new Error(e.message || 'helper')); }; w.postMessage({ sr, want }); }).catch(() => import(FILE).then(m => m.make(sr, want))); ready.set(key, p); p.catch(() => ready.delete(key)); } return ready.get(key); };
// Recordings, packed end to end in one mp3 with a map of where each one starts. A click at 0.1 s says how much silence this browser added when it decoded the file
async function records(ctx, url, only) {
  const get = async (u, how) => { const r = await fetch(u); if (!r.ok) throw new Error('recordings ' + r.status); return r[how](); }, [map, raw] = await Promise.all([get(url + '.json', 'json'), get(url + '.mp3', 'arrayBuffer')]), buf = await new Promise((ok, no) => { const q = ctx.decodeAudioData(raw, ok, no); q?.catch?.(no); }), ch = Array.from({ length: Math.min(2, buf.numberOfChannels) }, (_, c) => buf.getChannelData(c).slice()), sr = buf.sampleRate, d = ch[0]; let k = 0, v = 0; for (let i = 0; i < sr * .28; i++) if (Math.abs(d[i]) > v) { v = Math.abs(d[i]); k = i; }
  const off = v > .2 ? k / sr - map._mark : 0; delete map._mark; if (only) for (const q in map) if (!only.includes(q)) delete map[q]; for (const L of Object.values(map)) for (const e of L) e.t += off; return { ch, sr, map };
}
// piece: { Composer, RIG, BANKS, WANT?, RING? }, here: the folder it lives in. A bank may be asked for some of its instruments only: 'bank:vn,vc'
export async function studio(ctx, out, piece, here, { seed = 1 } = {}) { ctx.__studio ||= ctx.audioWorklet.addModule(FILE); const [made, , ...banks] = await Promise.all([prepare(ctx.sampleRate, piece.WANT || []), ctx.__studio, ...(piece.BANKS || []).map(u => { const [f, only] = u.split(':'); return records(ctx, new URL(f, here).href, only?.split(',')); })]); return new Score(ctx, out, piece, made, banks, seed); }

export class Score {
  constructor(ctx, out, piece, made, banks, seed) {
    Object.assign(this, { ctx, piece, seed, show: [], t0: 0, running: false }); this.out = ctx.createGain(); this.out.connect(out); this.node = new AudioWorkletNode(ctx, 'fs-studio', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { seed, made, rig: piece.RIG } }); this.node.connect(this.out); for (const b of banks) this.node.port.postMessage({ bank: b }, b.ch.map(c => c.buffer)); this.c = new piece.Composer(seed); this.timer = setInterval(() => this.write(), 60);
  }
  send(E) { this.node.port.postMessage(E); }
  begin(wait = false) { this.t0 = this.ctx.currentTime + .15; this.c.wait = wait; this.running = true; this.clock(); this.c.wake?.(); this.write(); }
  // what the time of day is when this piece's own clock stands at nought
  clock() { this.c.epoch = Date.now() / 1000 - (this.ctx.currentTime - this.t0); }
  // What the light gets to see of a page: every note, with who plays it (by). The ones that carry a beat are called pluck, bell, blow, bass or tune; the rest are just notes. Besides: every new part (chord), what stands under it all (tone), and how fast the record turns (spin, and the hand on it)
  seen(e) { if (e.k === 'set') return { k: 'spin', t: e.t, to: e.v, over: e.d }; if (e.k === 'see') { const { k, of, name, ...q } = e; return { ...q, k: of, of: name }; } const big = e.see === 'big' || e.see === 'far', q = { k: big ? 'hit' : e.see || 'note', t: e.t, m: e.m, v: Math.min(1, e.v ?? .5), pan: e.pan || 0, by: e.s || e.p || e.b, bank: e.b, d: e.d }; if (big) q.of = e.see; if (e.who) q.who = e.who; if (e.on !== undefined) q.on = e.on; if (e.len) q.len = e.len; if (e.hand) q.hand = e.hand; if (e.sw) q.sw = e.sw; return q; }
  write() {
    if (!this.running || this.ctx.state !== 'running') return; const c = this.c, now = this.ctx.currentTime; if (c.T[c.b] + this.t0 < now - 1) this.t0 = now + .1 - c.T[c.b]; this.clock();   // the machine slept: carry on from here
    let some = false; while (c.T[c.b] + this.t0 < now + AHEAD) { const at = c.T[c.b] + this.t0, E = c.beat().events, n = c.now; if (n && n !== this.stood) { this.stood = n; this.show.push({ k: 'tone', t: at, pcs: n.pcs, root: n.root }); (this.harm ||= []).push(this.show.at(-1)); some = true; } for (const e of E) { e.t += this.t0; if (e.see || e.k === 'see' || e.p === 'rec.spin' || (e.k.length === 1 && e.m !== null && (e.v ?? 1) > .01)) { this.show.push(this.seen(e)); some = true; } } this.send(E.filter(e => e.k !== 'see')); } if (some) this.show.sort((a, b) => a.t - b.t);
  }
  // Go somewhere now rather than when the page says so: what is already written past that moment is torn up
  jump(name, wait = .06) { const c = this.c, now = this.ctx.currentTime, at = now + wait; if (!this.running) { this.t0 = at - c.T[c.b]; this.running = true; } this.send({ clear: at }); this.show = this.show.filter(e => e.t < at); this.harm = this.harm?.filter(e => e.t < at); this.stood = null; c.last = {}; c.leap(name, at - this.t0); this.write(); }
  // on to the next thing, at the next beat
  rise() { const c = this.c, A = c.arc(Math.max(0, this.heard() - this.t0)), to = c.next ? c.next(A) : 'arrive'; if (!to) return false; const t = this.ctx.currentTime - this.t0; let b = c.b; while (b > 0 && c.T[b - 1] > t + .12) b--; this.jump(to, Math.max(.06, c.T[b] - t)); return true; }
  // What is being heard right now (due), and what is on its way (soon), so that whatever has to land on a note can set off in time. The light needs a moment to reach the wall, so it is told a little early
  heard() { const c = this.ctx; return c.currentTime - Math.min(.35, c.outputLatency || c.baseLatency || .02) + .045; }
  arc() { const t = this.heard(), a = this.c.arc(Math.max(0, t - this.t0)); a.due = []; while (this.show.length && this.show[0].t <= t) a.due.push(this.show.shift()); a.soon = this.show; a.now = t; return a; }
  // the parts of a game, for when somebody plays to it
  scene(name) {
    const t = this.ctx.currentTime; if (name === 'off') { this.running = false; this.send({ clear: t }); this.send([{ t, k: 'hush', r: .8 }]); this.out.gain.setTargetAtTime(0, t + 1.2, .8); return; }
    if (name === 'free') return this.begin(false); if (name === 'title' || name === 'plan' || name === 'rest') { if (!this.running) return this.begin(true); this.c.wait = true; if (name !== 'title') this.jump('drift', .05); } if (name === 'dance') { this.c.wait = false; if (!this.running) this.begin(); this.jump('climb', .05); } if (name === 'bloom') { this.c.wait = true; this.jump('arrive', .05); } if (name === 'end') { this.c.wait = false; this.jump('glow', .05); }
  }
  // the chord that is being heard. The writing is a couple of seconds ahead of that
  tone(i, from = 60) { const H = this.harm || [], t = this.ctx.currentTime + .03; while (H.length > 1 && H[1].t <= t) H.shift(); const P = H[0]?.pcs || this.c.now?.pcs || [0, 4, 7], L = []; for (let m = from; L.length <= i && m < from + 60; m++) if (P.includes(((m % 12) + 12) % 12)) L.push(m); return L[Math.min(i, L.length - 1)] ?? from; }
  // whatever is struck in a game rings on an instrument of this piece
  accent(kind, { i = 0, last, x = 0 } = {}) { const t = this.ctx.currentTime + .01, R = this.piece.RING; if (!R) return; const ring = (n, v, d = 0) => ({ k: 'n', ...R, t: t + d, m: this.tone(n, R.from || 72), v: v * (R.v || 1), pan: x }); if (kind === 'cut') this.send([ring(i + 1, .8), ring(i + 3, .5, .07), ...(last ? [ring(i + 5, .6, .14)] : [])]); if (kind === 'mark') this.send([ring(i + 1, .4)]); if (kind === 'lily') this.send([ring(i + 2, .35)]); if (kind === 'hint' || kind === 'mercy') this.send([0, 1, 2, 3].map(j => ring(j, .4, j * .12))); if (kind === 'seen') this.send([ring(0, .8), ring(2, .7, .1)]); }
  skate() {} line() {} level() {}
  close() { this.scene('off'); clearInterval(this.timer); setTimeout(() => { this.send('close'); this.node.disconnect(); this.out.disconnect(); }, 4600); }
}
