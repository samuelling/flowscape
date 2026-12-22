// Matt Crump's Mega-Clouds (https://github.com/CrumpLabSandbox/Mega-Clouds) as a source of light.
// Nothing of his is copied here. His engines are loaded from his own page as it is today, so what he adds or mends there turns up here by itself.
// They run in a sealed frame that can't reach this page, its camera or its storage: we ask for a picture, it sends one back.
export const HOME = 'https://crumplabsandbox.github.io/Mega-Clouds/';

const INSIDE = `<!doctype html><meta charset="utf-8"><body><script type="module">
const say = (m, t = []) => parent.postMessage(m, '*', t), DEF = { speed: .5, scale: .5, coverage: .5, detail: .6, wind: .5, light: .8, x1: .5, x2: .5, x3: .5, x4: .5 };
let scenes = [], R, cur = null, busy = false; const shots = {};
const rest = () => ({ x: .5, y: .5, down: false, moved: false, dragX: 0, dragY: 0, clicks: [] });
function open(s, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const gl = s.engine.kind === 'gl', x = gl ? c.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false }) : c.getContext('2d', { alpha: false }); if (!x) throw new Error('no ' + s.engine.kind); return { s, c, x, gl, i: s.engine.create(x, s.opts || {}), t: 20 + Math.random() * 80, clock: 0, pt: rest() }; }
function shut(k) { if (!k) return; try { k.i.dispose?.(); } catch {} if (k.gl) k.x.getExtension('WEBGL_lose_context')?.loseContext(); k.c.width = k.c.height = 1; }
function draw(k, m) { const res = k.s.res ?? k.s.engine.res ?? 1, w = Math.max(16, Math.round(m.w * res)), h = Math.max(9, Math.round(m.h * res)); if (k.c.width !== w || k.c.height !== h) { k.c.width = w; k.c.height = h; k.i.resize?.(w, h); } const v = m.p.speed, f = v < .02 ? 0 : 2 ** ((v - .5) * 8); k.t += m.dt * f; k.clock += m.dt; const p = k.pt; if (m.at) { p.x = m.at[0]; p.y = m.at[1]; p.down = !!m.at[2]; p.moved = true; } else p.moved = p.down = false; p.clicks = m.clicks || []; k.i.render({ ctx: k.x, w, h, t: k.t, dt: m.dt * f, clock: k.clock, p: m.p, pointer: p, opts: k.s.opts || {} }); }
addEventListener('message', async ({ data: m }) => {
  try {
    if (m.scene) { const s = scenes.find(q => q.id === m.scene); if (!s) return say({ gone: m.scene }); const n = open(s, 32, 18); shut(cur); cur = n; }
    if (m.draw && cur && !busy) { busy = true; const t0 = performance.now(); try { draw(cur, m.draw); const b = await createImageBitmap(cur.c); say({ pic: b, id: cur.s.id, soft: !cur.s.engine.nearest, ms: performance.now() - t0 }, [b]); } finally { busy = false; } }
    if (m.shot) { const s = scenes.find(q => q.id === m.shot); if (s) { const kind = s.engine.kind; let k = shots[kind]; const w = 208, h = 117; if (k) { k.i.dispose?.(); k.s = s; k.i = s.engine.create(k.x, s.opts || {}); k.t = 30; } else { k = shots[kind] = open(s, w, h); k.t = 30; } const p = { ...DEF, ...R.defaultsFor(s.engine, s) }; for (let i = 0; i < (kind === 'gl' ? 1 : 3); i++) k.i.render({ ctx: k.x, w, h, t: 30 + i / 30, dt: 1 / 30, clock: 30 + i / 30, p, pointer: rest(), opts: s.opts || {} }); const b = await createImageBitmap(k.c); say({ shot: m.shot, pic: b }, [b]); } }
  } catch (e) { say(m.shot ? { shot: m.shot } : { fail: String(e.message || e), id: m.scene || cur?.s.id }); }
});
try { R = await import('${HOME}js/registry.js'); const L = await R.loadAll(); scenes = L.scenes; if (!scenes.length) throw new Error('empty'); say({ ready: scenes.map(s => ({ id: s.id, name: s.name, desc: s.desc || '', kind: s.engine.id, group: s.engine.name, p: { ...DEF, ...R.defaultsFor(s.engine, s) }, more: (s.engine.params || []).map(x => ({ id: x.id, label: x.label })) })) }); }
catch (e) { say({ fail: 'load: ' + (e.message || e) }); }
<\/script>`;

export class Clouds {
  constructor() { this.scenes = []; this.state = 'off'; this.pic = null; this.id = ''; this.want = ''; this.gain = 1; this.scale = .75; this.asked = 0; this.wait = null; this.shots = new Map(); this.queue = []; this.slow = 0; this.quick = 0; this.taps = []; this.hits = 0; this.ms = 0; this.at = null; }   // want: the scene asked for, id: the one in the last picture
  // resolves with the list of his scenes
  open() {
    if (this.wait) return this.wait; this.state = 'loading';
    return this.wait = new Promise((ok, no) => {
      const f = this.f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.title = 'Mega-Clouds, by Matt Crump'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;border:0;opacity:0;pointer-events:none;z-index:-1'; f.srcdoc = INSIDE;
      const late = setTimeout(() => bad(new Error('slow')), 25000), bad = e => { clearTimeout(late); if (this.state === 'loading') { this.state = 'failed'; this.wait = null; f.remove(); removeEventListener('message', hear); no(e); } };
      const hear = ({ source, data: m }) => {
        if (source !== f.contentWindow || !m) return;
        if (m.ready) { clearTimeout(late); this.scenes = m.ready; this.state = 'ready'; if (this.want) this.send({ scene: this.want }); ok(this.scenes); this.pump(); }
        else if (m.pic && m.shot) { this.shots.set(m.shot, m.pic); this.shooting = null; this.onshot?.(m.shot); this.pump(); } else if (m.shot) { this.shooting = null; this.shots.set(m.shot, null); this.pump(); }
        else if (m.pic) { this.asked = 0; this.ms += (m.ms - this.ms) * .1; if (m.id !== this.want) return m.pic.close(); this.pic?.close?.(); this.pic = m.pic; this.id = m.id; this.soft = m.soft; this.fresh = true; }
        else if (m.fail) { this.asked = 0; if (this.state === 'loading') bad(new Error(m.fail)); else { console.warn('Mega-Clouds:', m.fail); this.onfail?.(m.id); } } else if (m.gone) this.onfail?.(m.gone);
      };
      addEventListener('message', hear); document.body.append(f);
    });
  }
  send(m) { this.f?.contentWindow?.postMessage(m, '*'); }
  find(id) { return this.scenes.find(s => s.id === id); }
  show(id) { if (id === this.want) return; this.want = id; this.taps = []; if (this.state === 'ready') this.send({ scene: id }); }
  // small pictures for the list, one at a time and only when nothing else is waiting
  shot(id) { if (this.shots.has(id)) return this.shots.get(id); if (!this.queue.includes(id)) this.queue.push(id); this.pump(); return undefined; }
  pump() { if (this.state !== 'ready' || this.shooting || !this.queue.length) return; this.shooting = this.queue.shift(); setTimeout(() => this.send({ shot: this.shooting }), 30); }
  // His skies answer to a hand: a press calls down lightning, a click puffs in a cloud, a stroke pushes the smoke. Here the wall is the hand.
  // On a beat, or now and then in silence, it touches a point on an edge, and through his fluid clouds a finger runs along the edges all the time. While a real hand is there (`guest`), the skies are told of that one instead.
  touch(dt, M, ledges) {
    const kind = this.find(this.want)?.kind, any = () => ledges[Math.floor(Math.random() * ledges.length)]; const g = this.guest; if (g) { this.at = [g.x, g.y, g.down || kind === 'fluid' ? 1 : 0]; this.press = null; this.gap = 1.6; this.lull = 6; this.hits = M.hits; return; } if (!ledges?.length) return; this.gap = (this.gap ?? 3) - dt; this.lull = (this.lull ?? 5) - dt;
    const now = M.hits !== this.hits ? Math.random() < .55 : this.lull < 0; this.hits = M.hits; if (now && this.gap < 0) { const q = any(); this.taps.push(q); this.press = { q, t: .32 }; this.gap = 1.6; this.lull = 5 + Math.random() * 6; }   // never often enough to flicker
    if (kind === 'fluid') { const f = this.finger ||= { p: null, d: [0, 0], t: 0 }; f.t -= dt; if (!f.p || f.t < 0) { f.p = any().slice(); const a = Math.random() * 6.283; f.d = [Math.cos(a), Math.sin(a)]; f.t = 2.5 + Math.random() * 3; this.at = null; return; }
      let best = 0, to = null; for (const q of ledges) { const x = q[0] - f.p[0], y = q[1] - f.p[1], l = Math.hypot(x, y); if (l < .006 || l > .045) continue; const c = (x * f.d[0] + y * f.d[1]) / l - l * 6; if (c > best) { best = c; to = [x / l, y / l]; } } if (!to) { f.t = 0; return; }
      const k = Math.min(1, dt * 9), v = .30 + .35 * (M.kick || 0); f.d = [f.d[0] + (to[0] - f.d[0]) * k, f.d[1] + (to[1] - f.d[1]) * k]; f.p = [f.p[0] + f.d[0] * v * dt, f.p[1] + f.d[1] * v * dt]; this.at = [f.p[0], f.p[1], 1]; return; }
    this.at = null; if (kind === 'storm' && this.press) { this.press.t -= dt; if (this.press.t > 0 || !this.press.seen) this.at = [this.press.q[0], this.press.q[1], 1]; else this.press = null; }
  }
  // once a frame: ask for the next picture as soon as the last one is in. The clouds may run slower than the wall does, and nothing waits for them
  step(dt, st, asp, p, M, ledges) {
    if (this.state !== 'ready' || !this.want) return; this.owed = Math.min(.12, (this.owed || 0) + st); this.since = (this.since || 0) + dt;
    // half the frame rate gone: draw them smaller, and larger again when there is time to spare
    if (dt > .030) { if (++this.slow > 40) { this.scale = Math.max(.35, this.scale * .85); this.slow = 0; } } else this.slow = Math.max(0, this.slow - 1); if (dt < .019 && this.ms < 9) { if (++this.quick > 300) { this.scale = Math.min(1, this.scale * 1.12); this.quick = 0; } } else this.quick = 0;
    this.touch(dt, M, ledges);
    if (this.asked && performance.now() - this.asked < 4000) return; if (this.since < 1 / 62) return; this.since = 0;
    const W = Math.round(Math.sqrt(921600 * asp) * this.scale); this.asked = performance.now(); this.send({ draw: { w: W, h: Math.round(W / asp), dt: this.owed, p, clicks: this.taps.splice(0, 3).map(([x, y]) => ({ x, y })), at: this.at } }); this.owed = 0; if (this.press) this.press.seen = true;
  }
}
