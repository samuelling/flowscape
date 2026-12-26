// The phone as the camera. It stands still and watches the wall while the projector shows its patterns, works out by itself where every one of them landed, with the same code the computer would use (js/scan.js), and hands over the finished shape.
// No picture of the room leaves it, apart from a small one for the computer's screen, to aim by, and one plain photo at the start of a scan if Claude is to look at the room, which somebody has to switch on at the computer.
import { pack } from '../js/parcel.js';
const now = () => performance.now(), sleep = ms => new Promise(r => setTimeout(r, ms)), deg = t => 2 * Math.atan(t) * 180 / Math.PI;
// how wide a lens sees along the long side of its picture: the tangent of half the angle
const WIDE = .666, ULTRA = 1.33; let CameraEye_ = null;
// what went wrong, in the words of whoever stands there
const WHY = { moved: ['Something moved', 'Prop the phone up so that nothing can nudge it, then scan again.'], dark: ['It couldn’t see the stripes', 'Darken the room, or bring the phone closer, so that the lit part fills most of the picture.'], late: ['The picture came too late', 'Close other apps, then scan again.'], lost: ['The line dropped', 'Keep the phone and the computer on the same Wi-Fi, then scan again.'], away: ['This page was put away', 'Keep it open and in front while it scans.'], turned: ['The phone was turned', 'Stand it up first, then scan.'] };
export class EyeView {
  // o: { wire() → a channel to the computer, or null, how() → how the two reach each other, again() tries another way, up() → which way is up for the phone, or null, awake(), feel(ms) }
  constructor(box, o) {
    Object.assign(this, { box, o, state: 'off', ch: null, stream: null, wait: new Map(), n: 0, lenses: [], lens: 0, why: null, stopped: '' }); const $ = q => box.querySelector(q); this.v = $('video'); this.t = $('b'); this.s = $('span'); this.bar = $('i'); this.B = Object.fromEntries([...box.querySelectorAll('[data-e]')].map(b => [b.dataset.e, b]));
    box.addEventListener('click', e => { const k = e.target.closest('[data-e]')?.dataset.e; if (!k) return; this.o.feel(10); if (k === 'on') this.on(); if (k === 'lens') this.other(); if (k === 'go') this.send({ go: 1 }); if (k === 'halt') { this.stopped = 'cancelled'; this.send({ halt: 1 }); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'scan') this.stopped = 'away'; else if (!document.hidden && this.stream) { this.o.awake(); this.v.play().catch(() => {}); } }); setInterval(() => this.glance(), 340);
  }
  get busy() { return this.state === 'scan' || this.state === 'ready'; }
  // the computer wants a camera, or doesn't any more
  want(yes) { if (yes === this.wanted) return; this.wanted = yes; if (!yes && !this.busy) this.off(); this.draw(); }

  // ---- the camera
  async on() {
    this.state = 'ask'; this.why = null; this.draw(); try { await this.open(); } catch (e) { this.off(); this.why = e.name === 'NotAllowedError' ? ['The camera is blocked', 'Tap the aA or the lock in the address bar, open the website settings, allow the camera, and reload this page.'] : ['No camera answered', 'Close other apps that use it, then try again.']; return this.draw(); }
    this.o.awake(); this.join();
  }
  async open(id) {
    this.stream?.getTracks().forEach(t => t.stop()); const want = { width: { ideal: 1920 }, height: { ideal: 1440 }, frameRate: { ideal: 30 } }, s = await navigator.mediaDevices.getUserMedia({ audio: false, video: id ? { ...want, deviceId: { exact: id } } : { ...want, facingMode: { ideal: 'environment' } } }), k = s.getVideoTracks()[0];
    // An iPhone lists each lens, and some that are several in one and change over by themselves, which must not happen during a scan
    if (!id) { const L = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'), one = L.find(d => /^back camera$/i.test(d.label)), far = L.find(d => /ultra/i.test(d.label) && !/dual|triple|front/i.test(d.label)); this.lenses = [one && { id: one.deviceId, name: '1×', wide: WIDE }, far && { id: far.deviceId, name: '0.5×', wide: ULTRA }].filter(Boolean); this.lens = 0; if (one && k.getSettings().deviceId !== one.deviceId) { s.getTracks().forEach(t => t.stop()); return this.open(one.deviceId); } }
    this.stream = s; k.onended = () => { if (this.stream !== s) return; this.stopped ||= 'lost'; this.off(); this.why = ['The camera stopped', 'Something else took it. Turn it on again.']; this.draw(); }; this.v.srcObject = s; await this.v.play().catch(() => {}); for (let i = 0; i < 60 && !this.v.videoWidth; i++) await sleep(50);
  }
  async other() { if (this.busy || this.lenses.length < 2) return; this.lens = (this.lens + 1) % this.lenses.length; try { await this.open(this.lenses[this.lens].id); } catch { this.lens = 0; await this.open(this.lenses[0].id).catch(() => this.off()); } this.tell(); this.draw(); }
  off() { this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.v.srcObject = null; this.state = 'off'; this.send({ off: 1 }); }
  // How many quarter turns to the right put the picture upright, or null if nobody can tell: a phone that looks straight up, or one that may not feel how it lies.
  // On its side with its rotation locked, a phone gives a picture that lies on its side like the page does. Should a picture be wide while the page is tall, it has been put upright already
  get turn() { const u = this.o.up(); if (!u || Math.hypot(u[0], u[1]) < .45) return null; if ((this.v.videoWidth > this.v.videoHeight) !== (innerWidth > innerHeight) && this.v.videoWidth !== this.v.videoHeight) return 0; const page = screen.orientation?.angle ?? window.orientation ?? 0, a = Math.atan2(u[0], u[1]) * 180 / Math.PI - page; return ((Math.round(-a / 90) % 4) + 4) % 4; }
  // then the projector says which way is down: a slow swell of light from the top of its picture to the bottom, and which way that runs through this one
  async down(engine) {
    const e = new CameraEye_(this.v, 200), V = []; for (let i = 0; i < 4; i++) { await engine.pattern({ kind: 'wave', axis: 1, cell: 4 * engine.size().height, slide: i / 4 }); await sleep(600); V.push(await e.luma(2)); } const w = e.width, h = e.height, A = [], most = V[0].map((v, i) => Math.hypot(v - V[2][i], V[1][i] - V[3][i])), top = most.slice().sort()[Math.floor(most.length * .95)]; if (!(top > 6)) return 0;
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const i = y * w + x; if (most[i] > .3 * top) A.push([x, y, Math.atan2(V[1][i] - V[3][i], V[0][i] - V[2][i])]); } const m = [0, 1, 2].map(k => A.reduce((s, q) => s + q[k], 0) / A.length); let xx = 0, xy = 0, yy = 0, xt = 0, yt = 0; for (const [x, y, t] of A) { const a = x - m[0], b = y - m[1], c = t - m[2]; xx += a * a; xy += a * b; yy += b * b; xt += a * c; yt += b * c; }
    const D = xx * yy - xy * xy; if (!(D > 0)) return 0; return ((Math.round(Math.atan2((xt * yy - yt * xy) / D, (yt * xx - xt * xy) / D) / (Math.PI / 2)) % 4) + 4) % 4;
  }
  get full() { const w = this.v.videoWidth, h = this.v.videoHeight, [a, b] = (this.turn ?? this.way ?? 0) & 1 ? [h, w] : [w, h]; return deg((this.lenses[this.lens]?.wide ?? WIDE) * a / Math.max(a, b)); }

  // ---- the line to the computer
  join() {
    if (this.ch?.readyState === 'open') { this.state = 'live'; this.tell(); return this.draw(); } const c = this.ch = this.o.wire(); if (!c) { this.state = this.o.how() === 'relayed' ? 'apart' : 'join'; return this.draw(); }
    c.binaryType = 'arraybuffer'; c.onopen = () => { if (this.ch !== c) return; this.state = this.stream ? 'live' : 'off'; this.tell(); this.draw(); }; c.onmessage = e => { try { this.hear(JSON.parse(e.data)); } catch (x) { console.warn(x); } }; c.onclose = () => { if (this.ch !== c) return; this.ch = null; this.stopped ||= 'lost'; for (const q of this.wait.values()) q.no(new Error('lost')); this.wait.clear(); if (this.stream && !this.busy) { this.state = 'join'; this.draw(); } }; this.state = 'join'; this.draw();
  }
  send(m) { if (this.ch?.readyState === 'open') try { this.ch.send(JSON.stringify(m)); } catch { /* full */ } }
  tell() { if (this.stream) this.send({ here: { w: this.v.videoWidth, h: this.v.videoHeight, full: this.full } }); }
  // a small picture now and then, for whoever aims it from the computer
  async glance() {
    if ((this.state === 'apart' || this.state === 'join') && this.stream && !document.hidden) { const t = now(); if (this.ch?.readyState !== 'connecting' && t - (this.tried || 0) > 1000) { this.tried = t; if (this.state === 'apart') this.o.again(); this.join(); } return; } if (this.state !== 'live' || document.hidden || !this.v.videoWidth || this.ch?.readyState !== 'open' || this.ch.bufferedAmount > 120000 || this.drawing) return; this.drawing = true;
    try { const w = this.v.videoWidth, h = this.v.videoHeight, k = (this.lively ? 288 : 640) / Math.max(w, h), t = this.turn ?? 0, a = Math.round(w * k), b = Math.round(h * k), c = this.small ||= document.createElement('canvas'); c.width = t & 1 ? b : a; c.height = t & 1 ? a : b; const x = c.getContext('2d'); x.setTransform(...[[1, 0, 0, 1, 0, 0], [0, 1, -1, 0, b, 0], [-1, 0, 0, -1, a, b], [0, -1, 1, 0, 0, a]][t]); x.drawImage(this.v, 0, 0, a, b); const q = await new Promise(r => c.toBlob(r, 'image/jpeg', .62)); if (q && this.state === 'live' && this.ch?.readyState === 'open') { const y = new Uint8Array(q.size + 1); y[0] = 1; y.set(new Uint8Array(await q.arrayBuffer()), 1); if (y.length < 200000) this.ch.send(y); } } catch { /* the next one */ } this.drawing = false;
  }
  hear(m) {
    if ('lively' in m) { this.lively = !!m.lively; clearInterval(this.often); if (this.lively) this.often = setInterval(() => this.glance(), 70); }   // people are followed: small pictures, and many
    if (m.did) { this.wait.get(m.did)?.ok(); this.wait.delete(m.did); } if (m.ready) { this.state = 'ready'; this.why = null; this.o.feel(20); this.draw(m.ready); } if (m.rest) { this.state = this.stream ? 'live' : 'off'; this.draw(); } if (m.scan) this.scan(m.scan.opt, m.scan.size); if (m.stop) this.stopped ||= 'cancelled'; if (m.off) this.off(), this.draw(); if (m.got) { this.off(); this.state = 'done'; this.o.feel(60); this.draw(); }
  }

  // ---- the scan. The patterns go up over there, and the word that one is up comes back
  async scan(opt, size) {
    if (!this.stream) return this.send({ err: 'lost' }); this.state = 'scan'; this.stopped = ''; this.why = null; this.o.awake(); this.draw(0, 'Getting ready'); const w0 = this.v.videoWidth; try {
      const [{ scan, CameraEye }, { seenBy }, { thin }] = await Promise.all([import('../js/scan.js'), import('../js/net.js'), import('../js/keep.js')]); CameraEye_ = CameraEye; const gone = () => { if (this.v.videoWidth !== w0) this.stopped ||= 'turned'; if (this.ch?.readyState !== 'open') this.stopped ||= 'lost'; return !!this.stopped; };
      const engine = { size: () => size, pattern: p => new Promise((ok, no) => { if (gone()) return no(new Error('cancelled')); const n = ++this.n; this.wait.set(n, { ok, no }); this.send({ pat: p, n }); setTimeout(() => { if (this.wait.delete(n)) no(new Error('lost')); }, 12000); }) }; this.way = this.turn ?? await this.down(engine); const eye = new CameraEye(this.v, opt.deep ? 1600 : 1280, this.way), full = this.full;
      const { surface } = await scan(engine, eye, { ...opt, onLook: opt.look ? p => this.glimpse(p).catch(e => console.warn(e)) : null, cancelled: gone, onProgress: (f, t) => { if (f >= 1) return; this.draw(f * .97, t); this.send({ at: [f * .97, t] }); } }); eye.letGo?.(); this.draw(.97, 'Sending the shape'); await sleep(30); const seen = seenBy(surface); await this.ship(await pack({ surface, seen: seen ? thin(seen) : null }), full);   // what it saw goes along, much smaller, so that the corners can be put right on the computer
    } catch (e) { const k = e.message === 'cancelled' ? this.stopped || 'cancelled' : WHY[e.message] ? e.message : 'other'; if (k === 'other') console.warn(e); this.state = !this.stream ? 'off' : this.ch?.readyState === 'open' ? 'live' : 'join'; this.why = k === 'cancelled' ? null : WHY[k] || ['The scan stopped', String(e.message).slice(0, 120)]; this.send({ err: k === 'other' ? e.message : k === 'turned' ? 'moved' : k }); this.draw(); }
  }
  // the photo for Claude goes over while the stripes begin
  async glimpse({ data, w, h }) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), w, h), 0, 0); const q = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); if (!q) return; const z = new Uint8Array(await q.arrayBuffer()), C = this.ch, P = 16000; this.send({ look: { bytes: z.length } }); for (let a = 0; a < z.length && C.readyState === 'open'; a += P) { const b = new Uint8Array(Math.min(P, z.length - a) + 1); b[0] = 3; b.set(z.subarray(a, a + P), 1); C.send(b); if (C.bufferedAmount > 300000) await sleep(60); } }
  async ship(z, full) { const c = this.ch, P = 16000; this.send({ surf: { bytes: z.length, full } }); c.bufferedAmountLowThreshold = 200000; for (let a = 0; a < z.length; a += P) { if (c.readyState !== 'open') throw new Error('lost'); if (c.bufferedAmount > 900000) await new Promise(r => { c.onbufferedamountlow = r; setTimeout(r, 500); }); const b = new Uint8Array(Math.min(P, z.length - a) + 1); b[0] = 2; b.set(z.subarray(a, a + P), 1); c.send(b); if (a % (P * 40) === 0) { this.draw(.97 + .03 * a / z.length, 'Sending the shape'); await sleep(0); } } }

  // ---- what it says
  draw(f = 0, words = '') {
    const s = this.state, W = this.why, [t, d] = W && (s === 'live' || s === 'off') ? W : { off: ['Be the camera', 'This phone watches the wall while the projector learns its shape.'], ask: ['One moment', 'Your phone asks whether this page may use the camera. Tap Allow.'], join: ['One moment', 'Reaching the computer.'], apart: ['Same Wi-Fi, please', 'The phone and the computer have to reach each other directly. Put both on the same network, and this goes on by itself.'], live: ['Get the whole frame in', 'All four sides of the light, filling most of the picture. Then prop the phone up so that it can’t move, and tap Scan.'], ready: ['Hands off', 'It starts in a moment.'], scan: ['Scanning', words || 'Don’t touch the phone.'], done: ['Done', 'You can pick the phone up.'] }[s];
    this.t.textContent = t; this.s.textContent = d; this.bar.style.width = f * 100 + '%'; this.box.dataset.s = s; const show = { on: s === 'off', lens: s === 'live' && this.lenses.length > 1, go: s === 'live', halt: s === 'scan' || s === 'ready' }; for (const k in show) this.B[k].hidden = !show[k]; const l = this.lenses[this.lens]; if (l) this.B.lens.textContent = l.name; this.B.on.textContent = W ? 'Try again' : 'Turn the camera on'; this.B.go.textContent = W ? 'Scan again' : 'Scan';
  }
}
