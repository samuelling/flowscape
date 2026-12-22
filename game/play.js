// Sanguine, the game. Draw one line; she dances it.
import * as T3 from './vendor/three.js';
import { Terrain, TALL } from './terrain.js';
import { Rules, R, air } from './rules.js';
import { World } from './world.js';
import { Stage } from './stage.js';
import { Dancer, makeEnv, SCALE } from './dancer.js';
import { Saints, Gazes, Sight } from './saints.js';
import { Flora } from './flora.js';
import { Blood } from './blood.js';
import { Stroke, Marks, K } from './marks.js';
import { Regard } from './regard.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, hyp = Math.hypot;
const CHALK = [1.05, 1.15, 1.6], ROSE = [1.7, .16, .24], GOLD = [1.7, 1.05, .34], DIM = [.45, .48, .75];
export const MOVES = [
  { n: 'I', name: 'Prelude', say: 'Press her and draw. Whatever the line crosses, she cuts.' },
  { n: 'II', name: 'The Watchers', say: 'When one falls, the others turn to look. Never come to rest in their light.' },
  { n: 'III', name: 'Brambles', say: 'Blood grows into lilies. A lily will hold you, and it will hide you.' },
  { n: 'IV', name: 'The Regard', say: 'Three cuts to close the eye. After each one it looks somewhere new.' },
];
const ICON = { rewind: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/>', hint: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>', x: '<path d="M5 5l14 14M19 5L5 19"/>', wall: '<path d="M3 6h12v9H3zM15 9l6-3v9l-6-3M7 19h4"/>' };
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

let files = null;
export const preload = () => files ||= (() => { const at = f => new URL('./assets/' + f, import.meta.url).href; return Promise.all(['dancer.glb', 'saints.glb'].map(f => fetch(at(f)).then(r => { if (!r.ok) throw new Error(f + ' did not load'); return r.arrayBuffer(); }))); })();

export class Play {
  constructor(host, { surface, place = '', seed = 1 + Math.floor(Math.random() * 9999), sound = null, exit = null, again = null, wall = null, quality = 1, auto = true } = {}) {
    Object.assign(this, { host, surface, place, seed, snd: sound, exit, again, wall, quality, auto, mode: 'load', t: 0, rt: 0, ts: 1, tsGoal: 1, hold: 0, k: -1, foes: [], red: [], white: [], cracks: 0, falls: 0, history: [], queue: [], garden: [], cam: { x: 0, y: 5, z: 1, vx: 0, vy: 0, vz: 0 }, aimCam: { x: 0, y: 5, z: 1 }, shake: 0, pan: { x: 0, y: 0 }, phrases: 0, kills: 0 });
    host.classList.add('sg'); host.innerHTML = `<canvas class="sg-c" aria-label="The stage"></canvas><div class="sg-head"><button class="sg-b" data-a="exit" aria-label="Leave the game">${icon('x')}</button><p class="sg-name" aria-live="polite"></p><div class="sg-tools"><button class="sg-b" data-a="rewind" aria-label="Rewind one phrase">${icon('rewind')}</button><button class="sg-b" data-a="hint" aria-label="Show a way">${icon('hint')}</button><button class="sg-b" data-a="sound" aria-label="Sound">${icon('sound')}</button></div></div><p class="sg-say" aria-live="polite"></p><div class="sg-foot"><div class="sg-petals" aria-label="Cuts left in this phrase"></div><div class="sg-breath" aria-hidden="true"><i></i></div><div class="sg-body" aria-label="Porcelain"></div></div><p class="sg-undo">Let go down here to take it back</p><section class="sg-title"><h1>Sanguine</h1><p>A dance on your own walls</p><button class="sg-go" data-a="begin" disabled>Setting the stage</button>${sound?.scores ? `<fieldset class="sg-mus"><legend>Music</legend><div>${sound.scores.map(m => `<button data-m="${m.id}" aria-pressed="${m.id === sound.id}">${m.name}</button>`).join('')}</div><p>${sound.scores.find(m => m.id === sound.id)?.line || ''}</p></fieldset>` : ''}</section><section class="sg-end" hidden></section>`;
    this.$ = s => host.querySelector(s); this.canvas = this.$('.sg-c'); this.on = []; const L = (el, e, f, o) => { el.addEventListener(e, f, o); this.on.push(() => el.removeEventListener(e, f, o)); };
    L(host, 'click', e => { const b = e.target.closest('[data-a]'), m = e.target.closest('[data-m]'); if (b) this.act(b.dataset.a); if (m) this.tune(m.dataset.m); }); L(this.canvas, 'pointerdown', e => this.down(e)); L(this.canvas, 'pointermove', e => this.move(e)); L(this.canvas, 'pointerup', e => this.up(e)); L(this.canvas, 'pointercancel', () => this.drop()); L(this.canvas, 'contextmenu', e => { e.preventDefault(); this.drop(); }); L(window, 'keydown', e => this.key(e)); L(window, 'resize', () => this.resize());
    this.ready = this.load().catch(e => { this.fail = e; this.$('.sg-go').textContent = 'This device could not open the stage'; console.error(e); });
  }
  s(name, ...a) { this.snd?.s?.(name, ...a); }
  // where things stand, for music that listens to the level
  where() { const p = l => ({ x: l.x, y: l.cy ?? l.y }); this.s('level', { x: this.at.x, y: this.at.y, foes: this.foes.filter(f => f.alive).map(p), red: this.red.map(p), white: this.white.map(p), thorns: (this.M?.thorns || []).map(t => ({ x: t.x ?? (t.x0 + t.x1) / 2, y: t.y ?? 0 })) }); }
  ask(what, data) { return new Promise((ok, no) => { const id = this.qid = (this.qid || 0) + 1; (this.wait ||= new Map()).set(id, [ok, no]); this.worker.postMessage({ id, do: what, ...data }); }); }
  later(sec, fn) { this.queue.push({ at: this.rt + sec, fn }); }
  async load() {
    const [db, sb] = await preload(), T = this.T = new Terrain(this.surface), q = this.quality; this.rules = new Rules(T);
    this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); this.worker.onmessage = ({ data }) => { const w = this.wait.get(data.id); this.wait.delete(data.id); if (w) data.error ? w[1](new Error(data.error)) : w[0](data.r); }; const S = this.surface, slim = { mw: S.mw, mh: S.mh, aspect: S.aspect, surf: S.surf, mask: S.mask, halo: S.halo };
    this.open = await this.ask('open', { s: slim, seed: this.seed }); const st = this.stage = new Stage(this.canvas, { samples: q < 1 ? 2 : 4, pr: Math.min(devicePixelRatio || 1, q < 1 ? 1.5 : 1.75) }), gl = st.gl; this.world = new World(gl, T, { quality: q }); const env = this.env = makeEnv(gl), ld = new T3.GLTFLoader(), [d, s] = await Promise.all([ld.parseAsync(db.slice(0), ''), ld.parseAsync(sb.slice(0), '')]);
    this.dancer = new Dancer(d, env); this.saints = new Saints(s, env); this.saintStone = this.saints.mat; this.gazes = new Gazes(); this.sight = new Sight(T, this.rules, this.world.extra); this.flora = new Flora(env); this.blood = new Blood(this.world); this.line = null; this.stroke = new Stroke(); this.ghost = new Stroke(500); this.marks = new Marks();
    const key = this.keyLight = new T3.DirectionalLight(0xfff2e6, 1.25); key.position.set(-4, 6, 7); const back = new T3.DirectionalLight(0x7fa0ff, 1.5); back.position.set(5, 4, -4); this.hemi = new T3.HemisphereLight(0x5560a8, 0x30080f, .45); this.glow = new T3.PointLight(0xff3040, 0, 5, 1.6); st.scene.add(key, back, this.hemi, this.glow, this.world.mesh, this.saints.group, this.flora.group, this.dancer.group, this.gazes.mesh, this.blood.mesh, this.stroke.mesh, this.ghost.mesh, this.marks.mesh);
    for (const m of this.dancer.bodyMeshes) m.layers.enable(1); this.white0 = new T3.MeshBasicMaterial({ color: 0xffffff, side: T3.DoubleSide }); const c = this.shadeCam = this.world.cam.clone(); c.layers.set(1); const sh = new T3.Matrix4().set(1, 0, .55, -.10, 0, 1, -.62, .06, 0, 0, 1, 0, 0, 0, 0, 1); c.projectionMatrix.multiplyMatrices(this.world.cam.projectionMatrix, new T3.Matrix4().multiplyMatrices(this.world.cam.matrixWorldInverse, new T3.Matrix4().multiplyMatrices(sh, this.world.cam.matrixWorld))); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.at = { x: this.open.start.x, y: this.open.start.y }; this.dancer.pose('muse'); this.dancer.place(this.at.x, this.at.y, this.zf(this.at.x, this.at.y), .42); for (const l of this.open.white) this.addWhite(l.x, l.y, true); this.resize(); this.mode = 'title'; this.host.dataset.mode = 'title'; this.next = this.ask('movement', { k: 0 }); const go = this.$('.sg-go'); go.disabled = false; go.textContent = 'Begin'; this.shot(true); this.s('scene', 'title'); this.dead = false; if (this.auto) { this.ms = performance.now(); const f = ms => { if (this.dead) return; this.raf = requestAnimationFrame(f); const dt = Math.min(.05, (ms - this.ms) / 1000); this.ms = ms; if (dt > 0) this.tick(dt); }; this.raf = requestAnimationFrame(f); }
  }
  resize() { const c = this.canvas; if (this.stage && c.clientWidth) this.stage.size(c.clientWidth, c.clientHeight); }
  zf(x, y) { return this.rules.zAt(x, y) + .17; }
  say(t = '', hold = 0) { const e = this.$('.sg-say'); if (e.textContent !== t) e.textContent = t; e.classList.toggle('on', !!t); this.sayT = hold ? this.rt + hold : 0; }
  set(mode) { this.mode = mode; this.host.dataset.mode = mode; }
  addWhite(x, y, now) { const l = this.rules.lily(x, y, true); l.bloom = this.flora.add(x, y, this.zf(x, y) - .05, true, now ? 1 : 0); this.white.push(l); return l; }
  addRed(x, y, now) { const l = this.rules.lily(x, y); l.bloom = this.flora.add(x, y, this.zf(x, y) - .05, false, now ? 1 : 0); this.red.push(l); return l; }

  act(a) {
    if (a === 'exit') return this.exit?.(); if (a === 'begin' && this.mode === 'title') { this.s('wake'); this.$('.sg-title').classList.add('off'); this.start(); }
    if (a === 'rewind') this.rewind(); if (a === 'hint') this.hint(); if (a === 'sound') { const on = this.snd?.toggle?.(); const b = this.$('[data-a=sound]'); b.innerHTML = icon(on === false ? 'mute' : 'sound'); b.setAttribute('aria-pressed', on === false); }
    if (a === 'again') this.again?.('again'); if (a === 'place') this.again?.('place'); if (a === 'save') this.save();
  }
  tune(id) { const S = this.snd; if (!S) return; S.unlock?.(); S.choose(id); this.host.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === id)); this.$('.sg-mus p').textContent = S.scores.find(m => m.id === id)?.line || ''; this.onmusic?.(id); }
  key(e) { if (e.target.closest?.('input,select,textarea') || e.metaKey || e.ctrlKey || this.dead) return; const k = e.key.toLowerCase(); if (k === 'escape') { if (this.line) this.drop(); else this.exit?.(); } else if (k === 'r' || k === 'backspace' || k === 'z') this.rewind(); else if (k === 'h') this.hint(); else if (k === 'm') this.act('sound'); else if ((k === 'enter' || k === ' ') && this.mode === 'title') this.act('begin'); else return; e.preventDefault(); }

  // ---- movements
  async start() { const M = await this.next; this.begin(0, M); }
  begin(k, M) {
    this.k = k; this.M = M; this.history = []; this.look = 0; this.lineCount = 0; this.set('grow'); this.$('.sg-name').innerHTML = `<i>${MOVES[k].n}</i>${MOVES[k].name}`; this.saints.clear(); const keep = new Set();
    for (const l of M.white) { let w = this.white.find(o => hyp(o.x - l.x, o.cy - l.y) < .25); if (!w) { const r = this.red.find(o => hyp(o.x - l.x, o.cy - l.y) < .3); if (r) { r.white = true; r.bloom.white = true; this.red.splice(this.red.indexOf(r), 1); this.white.push(r); w = r; } else w = this.addWhite(l.x, l.y); } keep.add(w); }
    for (const w of this.white) if (!keep.has(w)) w.bloom.dying = true; this.white = this.white.filter(w => keep.has(w)); for (const r of this.red) r.bloom.dying = true; this.red = []; this.flora.bramble(M.thorns, this.rules); this.feet = this.rules.feet(M.thorns);
    this.foes = M.foes.map((e, i) => { const f = { ...e, i, alive: true, hits: 0 }; if (e.boss) { f.z = this.T.z(e.x, e.y) + .28; this.eye = new Regard({ x: e.x, y: e.y, r: e.r }, f.z, this.env, this.saintStone); this.eye.aim(...M.looks[0]); this.stage.scene.add(this.eye.g); this.later(1.1, () => { this.eye.goal = 1; this.s('eye'); }); } return f; });
    this.foes.filter(f => !f.boss).forEach((f, q) => this.later(.45 + q * .28, () => this.raise(f))); this.at = { x: M.start.x, y: M.start.y }; this.cuts = M.cuts; this.where(); this.s('scene', 'plan', k); this.s('rise', M.thorns.length);
    this.later(.2, () => this.say(MOVES[k].say)); this.later(M.foes.length * .28 + (M.foes[0]?.boss ? 1.9 : 1.2), () => this.think());
  }
  raise(f) { if (!f.alive) return; f.s = this.saints.add(f, this.zf(f.x, f.y)); for (const m of [f.s.body, f.shieldMesh]) m?.layers.enable(1); this.blood.dust(f.x, f.y + .05, f.s.z + .2, 16); this.s('grind', f.x / this.T.W * 2); }
  snap() { return { at: { ...this.at }, foes: this.foes.map(f => ({ alive: f.alive, face: f.face, tilt: f.tilt, hits: f.hits })), red: this.red.map(l => [l.x, l.cy]), white: this.white.map(l => [l.x, l.cy]), look: this.look, cracks: this.cracks, t: this.t }; }
  // her turn: remember where we are, and ask whether it can still be done
  think() {
    this.set('plan'); this.line = null; this.tsGoal = 1; this.history.push(this.snap()); this.where(); if (this.history.length > 1 || this.phrases) this.s('scene', 'rest', this.k); this.dancer.pose(this.under(this.at.x, this.at.y)?.kind === 'lily' && this.red.length ? 'hush' : 'idle'); this.dancer.yawGoal = this.at.x > 0 ? -.62 : .62; this.hud(); this.way = null; this.wayFor = this.history.length; const id = this.stamp = (this.stamp || 0) + 1, boss = this.foes.find(f => f.boss && f.alive), F = this.foes.filter(f => f.alive).map(({ x, y, face, shield, boss, r, tilt, half, range }) => ({ x, y, face, shield, boss, r, tilt, half, range }));
    this.ask('check', { at: this.at, foes: F, red: this.red.map(l => ({ x: l.x, y: l.cy })), white: this.white.map(l => ({ x: l.x, y: l.cy })), thorns: this.M.thorns, cuts: this.cuts, eye: boss ? { next: this.M.looks[Math.min(3, this.look + 1)] } : null }).then(r => {
      if (id !== this.stamp) return; this.way = r.line || null; if (!r.ok && r.lily) { this.addWhite(r.lily.x, r.lily.y); this.s('mercy'); this.say('A white lily opens where you needed one.', 5); this.history.at(-1).white.push([r.lily.x, r.lily.y]); } else if (!r.ok) this.say('This one has closed up. Rewind a phrase and try another way.', 6); if (this.k === 0 && this.history.length === 1 && this.lineCount === 0) this.teach = this.rt + 1.6;
    }).catch(e => console.warn(e));
  }
  rewind() {
    if (this.mode === 'plan' && this.line) return this.drop(); if (this.mode !== 'plan' || this.history.length < 2) { this.s('no'); return; } this.history.pop(); const h = this.history.pop(); this.restore(h); this.s('rewind'); this.flash = .25; this.say(''); this.think();
  }
  restore(h) {
    this.queue = []; this.at = { ...h.at }; this.look = h.look; this.cracks = h.cracks; this.world.uni.uDry.value = this.t; this.blood.clear(); h.foes.forEach((o, i) => { const f = this.foes[i], was = f.alive; Object.assign(f, o); if (f.boss) { if (this.eye) { this.eye.hits = o.hits; for (let q = o.hits; q < 3; q++) this.eye.uni.uCut.value[q].z = 0; this.eye.goal = 1; this.eye.aim(...this.M.looks[this.look]); } } else if (f.alive && !was) this.raise(f); else if (f.s) f.s.face = f.face; });
    for (const [list, keep, add] of [[this.red, h.red, 'addRed'], [this.white, h.white, 'addWhite']]) { for (let i = list.length - 1; i >= 0; i--) if (!keep.some(([x, y]) => hyp(list[i].x - x, list[i].cy - y) < .05)) { list[i].bloom.dying = true; list.splice(i, 1); } for (const [x, y] of keep) if (!list.some(l => hyp(l.x - x, l.cy - y) < .05)) this[add](x, y); }
    this.dancer.air = 0; this.dancer.spin = this.dancer.spinRate = this.dancer.tilt = 0; this.dancer.pose('land'); this.dancer.place(this.at.x, this.at.y, this.zf(this.at.x, this.at.y));
  }
  hint() { if (this.mode !== 'plan' || !this.way) return this.s('no'); this.teach = this.rt; this.hinted = true; this.s('hint'); }

  // ---- where she can stand
  under(x, y, up = .30, down = .30) { let best = null; for (const l of [...this.feet || [], ...this.white, ...this.red]) { const lily = l.kind === 'lily', pad = lily ? .10 : .06; if (x < l.x0 - pad || x > l.x1 + pad) continue; const g = l.y(clamp(x, l.x0, l.x1)), d = y - g; if (d > up || d < -down) continue; if (!best || Math.abs(d) < best.d) best = { d: Math.abs(d), f: l, y: g, kind: l.kind }; } return best; }
  faces(cuts) { const last = cuts.length ? this.foes[cuts.at(-1).i] : null; return this.foes.map(f => f.boss ? 0 : last && last !== f && Math.abs(last.x - f.x) > .15 ? Math.sign(last.x - f.x) : f.face); }
  eyeLook(cuts) { return this.M.looks[Math.min(3, this.look + (cuts.some(c => this.foes[c.i].boss) ? 1 : 0))]; }
  seers(x, y, cuts) {
    const F = this.faces(cuts), dead = new Set(cuts.map(c => c.i)); if (this.rules.hidden(x, y, this.red)) return []; if (this.foes.some(f => f.boss && f.hits + (dead.has(f.i) ? 1 : 0) >= 3)) return [];
    return this.foes.filter(f => { if (!f.alive) return false; if (f.boss) { const [face, tilt] = this.eyeLook(cuts); return this.rules.sees({ ...f, face, tilt }, x, y); } return !dead.has(f.i) && this.rules.sees({ ...f, face: F[f.i] }, x, y); });
  }

  // ---- drawing
  point(e) { const b = this.canvas.getBoundingClientRect(), v = new T3.Vector3((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, .5).unproject(this.stage.cam), o = this.stage.cam.position, d = v.sub(o), k = (.35 - o.z) / d.z; return { x: o.x + d.x * k, y: o.y + d.y * k }; }
  down(e) {
    if (e.button || this.mode !== 'plan') return; const p = this.point(e), d = hyp(p.x - this.at.x, (p.y - this.at.y - .6) * .8); try { this.canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    if (d > 1.5) { this.panning = { x: e.clientX, y: e.clientY, px: this.pan.x, py: this.pan.y }; this.nudge = this.rt + .9; return; }
    this.teach = 0; this.touch = e.pointerType === 'touch'; this.grab = { x: p.x - this.at.x, y: p.y - this.at.y }; this.line = { pts: [{ x: this.at.x, y: this.at.y, on: true, br: R.breath, len: 0, z: 0 }], cuts: [], stop: null, ptr: p }; this.dancer.pose('ready'); this.say(''); this.s('take'); this.hud();
  }
  move(e) { if (this.panning) { const k = this.aimCam.w / this.canvas.clientWidth; this.pan.x = this.panning.px - (e.clientX - this.panning.x) * k; this.pan.y = this.panning.py + (e.clientY - this.panning.y) * k; return; } if (!this.line || this.mode !== 'plan') return; this.host.classList.toggle('undo', this.inBar(e)); for (const q of e.getCoalescedEvents?.() || [e]) this.pull(this.point(q)); this.hud(); }
  up(e) { this.panning = null; if (!this.line || this.mode !== 'plan') return; if (e && this.inBar(e) && this.line.pts.at(-1).len > .6) return this.drop(); const p = this.plan(); if (p.rest < 3 || this.line.pts[p.rest].len < .35) return this.drop(); this.commit(p); }
  inBar(e) { const b = this.canvas.getBoundingClientRect(); return e.clientY > b.bottom - Math.max(54, b.height * .075); }
  drop() { this.panning = null; if (!this.line || this.mode !== 'plan') return; this.line = null; this.dancer.pose('idle'); this.s('drop'); this.hud(); }
  body(p) { return p.on ? p.y + R.chest : p.y; }
  // the tip of the line follows the pointer, obeying breath, stone and shields as it goes
  pull(ptr) {
    const L = this.line, P = L.pts; L.ptr = ptr; let tip = P.at(-1); const w = Math.exp(-tip.len / 1.1), off = this.touch ? { x: this.grab.x * w, y: this.grab.y * w - (1 - w) * .85 } : { x: this.grab.x * w, y: this.grab.y * w }, tx = ptr.x - off.x, ty = ptr.y - off.y;
    // dragging back along the line rubs it out, as far as the last cut: a cut is a knot
    const knot = L.cuts.length ? L.cuts.at(-1).n + 1 : 0, floor = Math.max(0, tip.len - 1.6); let back = -1, bd = hyp(tx - tip.x, ty - tip.y), tol = this.touch ? .20 : .13; for (let i = P.length - 2; i >= knot && P[i].len > floor - .01; i--) { if (P[i + 1].on && !P[i].on) tol *= .55; const d = hyp(tx - P[i].x, ty - P[i].y); if (d < bd - .06 && d < tol && tip.len - P[i].len > .30) { bd = d; back = i; } }   /* a landing holds: a sharp turn off a ledge is not a change of mind */ if (back >= 0) { P.length = back + 1; L.stop = null; tip = P.at(-1); }
    const W = this.T.W / 2 - .3, step = .07;
    for (let n = 0; n < 90; n++) {
      let dx = tx - tip.x, dy = ty - tip.y, d = hyp(dx, dy); if (d < step * 1.3) break; dx /= d; dy /= d; let nx = clamp(tip.x + dx * step, -W, W), ny = clamp(tip.y + dy * step, .15, TALL - .35), on = false, foot = null;
      if (tip.on) { const f = tip.foot || this.under(tip.x, tip.y)?.f; if (f) { const gx = clamp(tx, f.x0, f.x1), gy = f.y(gx); if (nx >= f.x0 - .04 && nx <= f.x1 + .04 && ty - gy < .42 && ty - gy > -.55 && Math.abs(tx - tip.x) > .02) { nx = tip.x + Math.sign(tx - tip.x) * Math.min(step, Math.abs(tx - tip.x)); ny = f.y(clamp(nx, f.x0, f.x1)); on = true; foot = f; } } }
      if (!on) { // land only when heading for the stone, or when that is where the hand is; leaving it must feel free
        const near = d < .35 ? .24 : .10, g = this.under(nx, ny, near, near); if (g) { const l = g.f, want = Math.abs(ty - l.y(clamp(tx, l.x0, l.x1))) < .28 && tx > l.x0 - .15 && tx < l.x1 + .15, toward = (g.y - tip.y) * dy > 0 && Math.abs(g.y - tip.y) > .001; if (want || (toward && !(tip.on && l === tip.foot))) { on = true; foot = l; ny = g.y; } } }
      const len = tip.len + hyp(nx - tip.x, ny - tip.y); if (len - tip.len < .004) break; const br = on ? R.breath : tip.br - air(tip.x, tip.y, nx, ny); if (br < 0) { if (L.stop !== 'breath') this.s('gasp'); L.stop = 'breath'; break; }
      const p = { x: nx, y: ny, on, foot, br, len }; P.push(p); const hit = this.cross(P.length - 1); if (hit === 'shield') { P.pop(); while (P.length > 1 && P.at(-1).near) P.pop(); if (L.stop !== 'shield') this.s('clang', nx / this.T.W * 2, .5); L.stop = 'shield'; L.cuts = L.cuts.filter(c => c.n < P.length); break; } if (on && !tip.on) this.s('touch', nx / this.T.W * 2); L.stop = null; tip = p; if (P.length > 1300) break;
    }
    if (tip.len > (L.heard || 0)) { this.s('draw', tip.len - (L.heard || 0), tip.x / this.T.W * 2); L.heard = tip.len; } else if (tip.len < (L.heard || 0) - .5) L.heard = tip.len;
  }
  // what the newest bit of line does to whoever is near it
  cross(n) {
    const L = this.line, P = L.pts, b = P[n], a = P[n - 1], bx = b.x, by = this.body(b), ax = a.x, ay = this.body(a), F = this.faces(L.cuts); b.near = false;
    for (const f of this.foes) {
      if (!f.alive) continue; const cy = f.boss ? f.y : f.y + R.chest, rad = f.boss ? f.r * .85 : R.cut, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-6, t = clamp(((f.x - ax) * dx + (cy - ay) * dy) / l2), q = hyp(ax + dx * t - f.x, (ay + dy * t - cy) * .75); if (q > rad) continue; const mine = L.cuts.find(c => c.i === f.i);
      let m = n; while (m > 0 && P[n].len - P[m].len < .55) m--; let ux = bx - P[m].x, uy = by - this.body(P[m]); const ul = hyp(ux, uy) || 1; ux /= ul; uy /= ul;
      if (mine) { if (n - mine.n0 < 14) { mine.dx = ux; mine.dy = uy; if (!f.boss) mine.track = null; } continue; }
      if (f.shield && Math.abs(ux) > .25 && Math.sign(ux) === -F[f.i]) { b.near = true; L.block = f; return 'shield'; } if (L.cuts.length >= this.cuts) { L.spent = this.rt; continue; }
      L.cuts.push({ i: f.i, n, n0: n, dx: ux, dy: uy, track: null }); this.s('mark', L.cuts.length, f.x / this.T.W * 2);
    }
    return null;
  }
  plan() { const L = this.line, P = L.pts; let rest = P.length - 1; while (rest > 0 && !P[rest].on) rest--; const cuts = L.cuts.filter(c => c.n <= rest); for (const c of L.cuts) if (!c.track) { const f = this.foes[c.i]; c.track = this.rules.bleed(f.x, f.boss ? f.y - R.chest : f.y, c.dx, c.dy); } return { rest, cuts, end: P[rest], seers: this.seers(P[rest].x, P[rest].y, cuts), tail: rest < P.length - 1 }; }

  // ---- dancing
  commit(p) {
    const P = this.line.pts.slice(0, p.rest + 1), ds = .05, L = P.at(-1).len, n = Math.max(8, Math.round(L / ds)), X = [], Y = [], ON = []; let j = 0; for (let i = 0; i <= n; i++) { const s = L * i / n; while (j < P.length - 2 && P[j + 1].len < s) j++; const a = P[j], b = P[j + 1], f = clamp((s - a.len) / ((b.len - a.len) || 1)); X.push(mix(a.x, b.x, f)); Y.push(mix(a.y, b.y, f)); ON.push(f < .5 ? a.on : b.on); }
    for (let k = 0; k < 5; k++) for (let i = 1; i < n; i++) { X[i] = (X[i - 1] + 2 * X[i] + X[i + 1]) / 4; if (!ON[i] || !ON[i - 1] || !ON[i + 1]) Y[i] = (Y[i - 1] + 2 * Y[i] + Y[i + 1]) / 4; }
    const A = new Float32Array(n + 1), BY = Y.slice(), Z = X.map((x, i) => ON[i] ? this.zf(x, Y[i]) : Math.max(this.T.z(x, Y[i]), this.rules.zAt(x, Y[i])) + .40), legs = []; let a0 = -1; for (let i = 0; i <= n; i++) { if (!ON[i] && a0 < 0) a0 = i; if ((ON[i] || i === n) && a0 >= 0) { if ((i - a0) * ds > .30) legs.push({ a: a0, b: i, dx: X[i] - X[a0], dy: Y[i] - Y[a0], len: (i - a0) * ds }); a0 = -1; } }
    for (const g of legs) for (let i = g.a; i <= g.b; i++) { const d0 = (i - g.a) * ds, d1 = (g.b - i) * ds, a = ss(0, .85, Math.min(d0, d1)) * ss(.3, 1.2, g.len); A[i] = a; const y0 = Y[g.a], y1 = Y[g.b], need0 = d0 < 1.4 ? .74 * a - (Y[i] - y0) : 0, need1 = d1 < 1.4 ? .74 * a - (Y[i] - y1) : 0; let add = 0; if (Y[i] > y0 - .15) add = Math.max(add, need0 * ss(1.4, .5, d0)); if (Y[i] > y1 - .15) add = Math.max(add, need1 * ss(1.4, .5, d1)); BY[i] = Y[i] + clamp(add, 0, .74); }
    for (let k = 0; k < 7; k++) for (let i = 1; i < n; i++) { Z[i] = (Z[i - 1] + 2 * Z[i] + Z[i + 1]) / 4; A[i] = (A[i - 1] + 2 * A[i] + A[i + 1]) / 4; if (k < 3 && !(ON[i] && ON[i - 1] && ON[i + 1])) BY[i] = (BY[i - 1] + 2 * BY[i] + BY[i + 1]) / 4; }
    const cuts = p.cuts.map(c => ({ ...c, at: clamp(Math.round(this.line.pts[c.n].len / L * n) + 3, 1, n - 1), done: false })); this.d = { X, Y, BY, Z, A, ON, n, ds: L / n, L, s: 0, legs, cuts, end: { x: X[n], y: Y[n] }, seers: p.seers, wet: 0, spin: null, last: 0, all: null }; this.phrases++; this.lineCount++; this.after = this.faces(cuts);
    const dead = new Set(cuts.map(c => c.i)), boss = this.foes.find(f => f.boss), won = boss ? boss.hits + (dead.has(boss.i) ? 1 : 0) >= 3 : this.foes.every(f => !f.alive || dead.has(f.i)); this.d.won = won;
    if (won && this.k < 3) { const g = this.under(this.d.end.x, this.d.end.y, .5, .5), keep = g?.kind === 'lily' ? [{ x: g.f.x, y: g.f.cy }] : []; this.next = this.ask('movement', { k: this.k + 1, at: this.d.end, keep }); }
    this.drawn = this.line.pts.slice(0, p.rest + 1); this.line = null; this.set('dance'); this.say(''); this.dancer.pose('ready'); this.s('scene', 'dance', this.k, cuts.length); this.s('go', L); this.dancer.edge = .4;
  }
  dance(dt) {
    const d = this.d, D = this.dancer, on = d.ON[Math.min(d.n, Math.floor(d.s / d.ds))], v = (on ? 6.3 : 6.9) * Math.min(1, .22 + d.s / .8) * Math.min(1, .26 + (d.L - d.s) / .9); d.s = Math.min(d.L, d.s + v * dt); const f = d.s / d.ds, i = Math.min(d.n - 1, Math.floor(f)), u = f - i, g = A => mix(A[i], A[i + 1], u), x = g(d.X), y = g(d.BY), z = g(d.Z), a = g(d.A), i1 = Math.min(d.n, i + 6), i0 = Math.max(0, i - 6), hx = d.X[i1] - d.X[i0], hy = d.Y[i1] - d.Y[i0];
    D.pos.set(x, y, z); D.air = a; if (Math.abs(hx) > .10) { this.dir = Math.sign(hx); D.yawGoal = this.dir * .86; } const dir = this.dir || 1; D.tilt += (((a > .3 ? clamp(hy / (Math.abs(hx) + .25), -1.2, 1.2) * .34 : clamp(hy / (Math.abs(hx) + .01), -.7, .7) * .5) * dir) - D.tilt) * (1 - Math.exp(-dt * 9));
    // which position she passes through
    const leg = d.legs.find(q => i >= q.a - 3 && i <= q.b + 2), cut = d.cuts.find(c => !c.done), near = cut ? (cut.at - i) * d.ds : 9; let pose = 'glide'; if (leg) { const w = clamp((i - leg.a) / (leg.b - leg.a)), steep = Math.abs(leg.dy) / (Math.abs(leg.dx) + .01); pose = leg.len < .9 ? 'rise' : steep > 1.5 ? (leg.dy > 0 ? (w < .78 ? 'rise' : 'fall') : (w < .82 ? 'dive' : 'fall')) : w < .16 ? 'rise' : w > .84 ? 'fall' : 'jete'; } else if (d.s < .35) pose = 'ready'; if (d.L - d.s < .5) pose = 'land';
    if (cut && near < .85 && !d.spin) d.spin = { t: 0, up: cut.dy > .7, down: cut.dy < -.7, turns: cut.dy > .7 ? 1 : cut.dy < -.7 ? 2 : 1 }; if (d.spin) { const s = d.spin; s.t += dt / .46; const e = clamp(s.t), q = e * e * (3 - 2 * e); D.spin = q * 6.2832 * s.turns * dir; D.spinRate = e < 1 ? 13 * Math.sin(Math.PI * clamp(e, .08, .92)) : 0; pose = s.up ? 'kick' : s.down ? 'dive' : 'spin'; if (s.t >= 1) { d.spin = null; D.spin = 0; D.spinRate = 0; } }
    D.pose(pose, dir < 0 && pose !== 'spin' ? false : false); D.edge += ((d.spin || near < .6 ? 1 : a > .4 ? .55 : .28) - D.edge) * (1 - Math.exp(-dt * 12)); D.speed = 1.25;
    // chalk behind her, red for a while after each cut
    for (; d.last <= i; d.last++) { const q = d.last, r = d.ON[q] ? .034 : .022, k = d.wet > 0 ? d.wet : 0; d.wet -= d.ds * .34; const c = [mix(.80, .62, k), mix(.84, .03, k), mix(1, .06, k)]; this.world.mark(d.X[q], d.Y[q] + (d.ON[q] ? .03 : 0), r * (.8 + .4 * Math.sin(q * .31) ** 2), c, .42 + .2 * k); if (k > .2 && Math.random() < .10) this.world.wet(d.X[q] + (Math.random() - .5) * .2, d.Y[q] - .05, .02 + .03 * Math.random(), .8); }
    if (on) { if (Math.random() < dt * 26) { const p = D.tipL.y < D.tipR.y ? D.tipL : D.tipR; this.blood.sparks(p.x, p.y + .02, p.z, Math.sign(hx), 2); } this.s('skate', v / 6.3, x / this.T.W * 2); } else this.s('skate', 0); if (d.was !== undefined && d.was !== !!on) { if (on) { this.blood.dust(x, d.Y[i] + .03, z, 7, undefined, .8); this.s('land', x / this.T.W * 2, clamp(Math.abs(hy) * .8 + .4)); } else this.s('leap', x / this.T.W * 2, clamp((leg?.len || 1) / 4)); } d.was = !!on;
    if (cut && i >= cut.at) { cut.done = true; this.strike(cut, d.cuts.filter(c => c.done)); }
    if (d.s >= d.L - .004) { D.spin = D.spinRate = 0; this.at = { x: d.end.x, y: this.under(d.end.x, d.end.y, .4, .4)?.y ?? d.end.y }; D.tilt = 0; this.s('skate', 0); this.reply(); }
  }
  strike(c, done) {
    const f = this.foes[c.i], d = this.d, z = f.boss ? this.eye.g.position.z + .4 : this.zf(f.x, f.y) + .1, lasthit = d.won && !d.cuts.some(q => !q.done); d.wet = 1; this.kills++; this.hold = lasthit ? .34 : .17; this.ts = lasthit ? .05 : .08; this.shake = lasthit ? .26 : .15; this.flash = .10;
    if (f.boss) { f.hits++; this.look = Math.min(3, this.look + 1); this.eye.hit(c.dx, c.dy); this.blood.spill(f.x, f.y - R.chest, z, c.dx, c.dy, c.track, 1.7); for (let q = 0; q < 9; q++) this.blood.weep(f.x + (Math.random() - .5) * f.r * 1.5, f.y - f.r * (.2 + .7 * Math.random()), .035 + .05 * Math.random(), 1.2 + 3 * Math.random()); this.s('eyecut', f.hits); if (f.hits < 3) this.later(1.5, () => { if (!this.eye) return; this.eye.aim(...this.M.looks[this.look]); this.eye.goal = 1; this.s('eye'); }); else { f.alive = false; this.eye.dying = true; } }
    else { f.alive = false; if (f.s) { this.saints.fell(f.s, c.dx, c.dy, q => { this.blood.dust(q.m.position.x, q.floor - .1, q.m.position.z, 9); this.s('stone', q.m.position.x / this.T.W * 2); }); } this.blood.spill(f.x, f.y, z, c.dx, c.dy, c.track); this.blood.chips(f.x, f.y + R.chest, z + .1, c.dx, c.dy, 14); this.blood.dust(f.x, f.y + R.chest, z, 10); this.s('cut', done.length, f.x / this.T.W * 2, Math.atan2(c.dy, c.dx), lasthit); }
    c.bloom = this.t; const F = this.faces(done); for (const o of this.foes) if (o.alive && !o.boss && o.face !== F[o.i]) { o.face = F[o.i]; if (o.s) o.s.face = o.face; this.s('turn', o.x / this.T.W * 2); }
    const boss = this.foes.find(o => o.boss); if (boss && !boss.alive) for (const o of this.foes) if (o.alive && !o.boss) { o.alive = false; const s = o.s; this.later(.5 + Math.random() * .5, () => { if (s?.alive) { this.saints.fell(s, Math.random() - .5, .2); this.blood.dust(o.x, o.y + .6, s.z, 20); this.s('stone', 0); } }); }
  }
  // ---- what comes back
  reply() {
    const d = this.d, D = this.dancer; this.set('answer'); const calm = this.under(this.at.x, this.at.y)?.kind === 'lily' || !d.won; D.pose('land'); this.later(.28, () => { if (this.mode === 'answer') D.pose(d.won ? 'bow' : calm ? 'hush' : 'idle'); }); D.edge = 0; const seers = d.won ? [] : this.seers(this.at.x, this.at.y, []); let wait = .30;
    if (seers.length) { this.later(.22, () => { for (const f of seers) { if (f.s) f.s.flare = 1; else if (this.eye) this.eye.uni.uFlare.value = 1; } this.hot = seers; this.s('seen'); }); this.later(.62, () => { this.cracks++; this.falls++; D.pose('hurt'); this.shake = .4; this.flash = .30; this.hurt = 1; this.blood.chips(this.at.x, this.at.y + .9, this.zf(this.at.x, this.at.y) + .2, 0, 1, 10); this.s('crack', this.cracks); this.hud(); }); this.later(1.35, () => { this.hot = null; if (this.cracks < 3) D.pose('hush'); }); wait = 1.6; if (this.falls < 2) this.later(.9, () => this.say('They saw you. End the line in shadow, behind the stone or among red lilies.', 5)); }
    if (seers.length && this.cracks >= 2 && this.cracks + 1 > 3) { /* handled below */ }
    this.later(wait, () => { if (this.cracks >= 3) return this.shatter(); d.cuts.forEach((c, q) => this.later(q * .16, () => { const l = this.addRed(c.track.x, c.track.y); this.garden.push([c.track.x, c.track.y]); this.blood.petals(l.x, l.cy + .1, this.zf(l.x, l.cy) + .15, 7, 1.1); this.s('bloom', q, l.x / this.T.W * 2); })); this.later(d.cuts.length * .16 + .55, () => d.won ? this.bow() : this.think()); });
  }
  shatter() { this.s('shatter'); this.set('fall'); this.fade = 0; this.blood.chips(this.at.x, this.at.y + .8, this.zf(this.at.x, this.at.y) + .2, 0, .5, 60); this.dancer.group.visible = false; this.say('She breaks, and is mended.', 4); this.later(1.5, () => { const h = this.history[0]; this.history = []; this.restore({ ...h, cracks: 0 }); this.dancer.group.visible = true; this.fade = 1; this.think(); }); }
  bow() {
    this.set('bloom'); this.s('scene', 'bloom', this.k); this.dancer.pose('bow'); this.world.uni.uDry.value = this.t; const g = this.under(this.at.x, this.at.y, .4, .4); for (const l of this.red) { this.blood.petals(l.x, l.cy + .25, this.zf(l.x, l.cy) + .2, 22, 2.2); if (g?.f !== l) this.later(.5, () => { l.bloom.dying = true; }); } this.flora.thornGoal = 0; if (this.k >= 3) return this.later(1.6, () => this.finish()); this.later(1.9, async () => { const k = this.k + 1, M = await this.next; if (!this.dead) this.begin(k, M); });
  }
  finish() {
    this.set('end'); this.say(''); this.s('scene', 'end'); this.blood.petals(0, 6, 1.2, 60, 1); const n = this.garden.length; this.garden.forEach(([x, y], i) => this.later(.5 + i * .11, () => { this.flora.add(x, y, this.zf(x, y) - .05, false, 0, .9 + .5 * Math.random()); this.s('bloom', i, x / this.T.W * 2); for (let q = 0; q < 2; q++) this.blood.weep(x + (Math.random() - .5) * .5, y - .05, .03 + .03 * Math.random(), .5 + 1.4 * Math.random()); }));
    const e = this.$('.sg-end'); e.innerHTML = `<h2>${this.falls ? 'She closed the eye' : 'She closed the eye, and nothing saw her'}</h2><p>${this.phrases} lines, ${this.kills} cuts, ${this.falls ? this.falls + (this.falls === 1 ? ' crack' : ' cracks') + ' in the porcelain' : 'not one crack in the porcelain'}</p><div><button class="sg-go" data-a="again">Dance here again</button><button class="sg-alt" data-a="place">Another place</button><button class="sg-alt" data-a="save">Save the picture</button></div>`; this.later(.8 + n * .11 + .8, () => { e.hidden = false; });
  }
  save() { this.want = b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `Sanguine ${this.place || 'dance'}.png`.replace(/[^\w .-]/g, ''); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }; }
  hud() {
    const L = this.line, left = this.cuts - (L ? L.cuts.length : 0), p = this.$('.sg-petals'), want = `${left}/${this.cuts}`; if (p.dataset.v !== want) { p.dataset.v = want; p.innerHTML = Array.from({ length: this.cuts || 0 }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join(''); } const b = this.$('.sg-body'); if (b.dataset.v !== '' + this.cracks) { b.dataset.v = this.cracks; b.innerHTML = [0, 1, 2].map(i => `<i class="${i < 3 - this.cracks ? 'on' : ''}"></i>`).join(''); } const br = L ? L.pts.at(-1).br / R.breath : 1; this.$('.sg-breath i').style.transform = `scaleX(${clamp(br).toFixed(3)})`; this.host.classList.toggle('drawing', !!L); if (!L) this.host.classList.remove('undo'); this.host.classList.toggle('low', br < .28); this.$('[data-a=rewind]').disabled = this.history.length < 2 && !L;
  }

  // ---- a frame
  tick(real) {
    this.rt += real; for (let i = 0; i < this.queue.length; i++) if (this.queue[i].at <= this.rt) { const q = this.queue.splice(i--, 1)[0]; q.fn(); } if (this.sayT && this.rt > this.sayT) this.say('');
    if (this.hold > 0) this.hold -= real; else this.ts += (this.tsGoal - this.ts) * (1 - Math.exp(-real * 5.5)); if (this.mode !== 'dance') this.ts += (1 - this.ts) * (1 - Math.exp(-real * 9)); const dt = real * this.ts; this.t += dt; const t = this.t, D = this.dancer, W = this.world, T = this.T;
    if (this.mode === 'dance') this.dance(dt); else { D.speed = .8; D.air += (0 - D.air) * (1 - Math.exp(-dt * 8)); D.pos.x += (this.at.x - D.pos.x) * (1 - Math.exp(-dt * 10)); D.pos.y += (this.at.y - D.pos.y) * (1 - Math.exp(-dt * 10)); D.pos.z += (this.zf(this.at.x, this.at.y) - D.pos.z) * (1 - Math.exp(-dt * 8)); if (this.mode === 'title') D.yawGoal = .40 + .10 * Math.sin(this.rt * .3); }
    D.update(dt, t, (x, y) => T.z(x, y) + .04); this.saints.update(dt, t); this.blood.update(dt, t); this.flora.update(dt, t, W); if (this.eye) { this.eye.update(dt, t); if (this.eye.gone >= 1) { this.stage.scene.remove(this.eye.g); this.eye = null; } }
    this.guide(real); W.lamp(D.pos.x, D.pos.y + (D.air > .5 ? 0 : .8), this.mode === 'title' ? 2.0 : 2.7, [.70, .78, 1.12], (this.mode === 'title' ? .22 : .30) + .12 * D.edge * (this.mode === 'dance')); this.glow.position.set(D.pos.x, D.pos.y + .4, D.pos.z + 1.2); this.glow.intensity = this.under(this.at.x, this.at.y)?.kind === 'lily' && this.red.length ? 1.2 : 0;
    // shadows of the living on the wall
    const gl = this.stage.gl, sc = this.stage.scene; sc.overrideMaterial = this.white0; const ac = gl.autoClear; gl.autoClear = true; gl.setRenderTarget(W.shade); gl.setClearColor(0, 0); gl.clear(); gl.render(sc, this.shadeCam); gl.setRenderTarget(null); gl.autoClear = ac; sc.overrideMaterial = null; gl.setClearColor(0, 1); W.update(t); this.camera(real);
    const F = this.stage.fin.uniforms; this.flash = Math.max(0, (this.flash || 0) - real * 1.4); this.hurt = Math.max(0, (this.hurt || 0) - real * .9); this.fadeV = (this.fadeV ?? 0) + (((this.fade ?? 1)) - (this.fadeV ?? 0)) * (1 - Math.exp(-real * 2.6)); F.uFlash.value = this.flash * .5; F.uHurt.value = this.hurt * .5; F.uFade.value = this.fadeV;
    if (this.wall) this.throwLight(t); this.stage.render(t); if (this.want) { const w = this.want; this.want = null; this.canvas.toBlob(w, 'image/png'); }
  }
  // beams, sight, the line and its signs
  guide(real) {
    const { gazes: G, sight: S, marks: M, rules, T } = this, L = this.mode === 'plan' ? this.line : null, p = L ? this.plan() : null, dead = new Set(p ? L.cuts.map(c => c.i) : []), F = p ? this.faces(L.cuts) : null, seers = p ? p.seers : this.hot || []; S.begin(); G.begin(); M.begin(); this.fan ||= new Map(); const quiet = this.mode === 'title' || this.mode === 'end' || this.mode === 'bloom';
    for (const f of this.foes) {
      if (f.boss) { const [face, tilt] = p ? this.eyeLook(L.cuts) : this.M.looks[this.look], key = face + '/' + tilt; f.k0 ??= 0; if (f.key !== key) { f.k0 -= real * 5; if (f.k0 <= 0) { f.key = key; f.k0 = 0; f.now = [face, tilt]; } } else f.k0 = Math.min(1, f.k0 + real * 3); if (this.eye && !(this.mode === 'dance')) this.eye.aim(...(f.now || [face, tilt])); if (f.alive && f.now && !quiet) { const e = { ...f, face: f.now[0], tilt: f.now[1] }, hot = seers.includes(f) ? 1 : 0, k = f.k0 * (this.eye ? clamp(this.eye.open * 1.2) : 0); S.add(e, f.now[0], .50 * k, hot); G.add(T, rules, e, f.now[0], (.62 + .75 * hot) * k, f.z + .5); } continue; }
      const s = f.s; if (!s || !f.alive || !s.alive || quiet) continue; s.face = p ? F[f.i] : f.face; const hot = seers.includes(f) ? 1 : 0, k = s.rise * (dead.has(f.i) ? .16 : 1); f.v = (f.v ?? 0) + (k - (f.v ?? 0)) * (1 - Math.exp(-real * 8)); S.add(f, s.t, .52 * f.v * (1 + s.flare), hot); G.add(T, rules, f, s.t, (.70 + .7 * hot + s.flare) * f.v, s.z + .14);
    }
    S.end(); G.end(this.t); this.stroke.uni.uT.value = this.ghost.uni.uT.value = this.rt; const zl = (x, y) => Math.max(T.z(x, y), rules.zAt(x, y)) + .17;
    if (p) {
      const P = L.pts; this.stroke.set(P.map((q, i) => ({ x: q.x, y: q.y + (q.on ? .03 : 0), len: q.len, w: q.on ? .050 : .018 + .030 * q.br / R.breath, dim: i <= p.rest ? 1 : .42, red: L.cuts.some(c => q.len > P[c.n].len - .3 && q.len < P[c.n].len + .9) ? .85 : 0 })), zl); this.stroke.uni.uA.value = 1; const tip = P.at(-1); this.world.lamp(tip.x, tip.y + .2, 1.6, [.7, .8, 1.2], .5);
      for (const c of L.cuts) { const f = this.foes[c.i], ok = c.n <= p.rest, y = f.boss ? f.y : f.y + R.chest, a = Math.atan2(c.dy, c.dx); M.add(K.slash, f.x, y, zl(f.x, y) + .05, f.boss ? f.r * 1.3 : .78, ROSE, ok ? 1 : .4, a, 1); M.add(K.glow, f.x, y, zl(f.x, y) + .04, .9, [.8, .05, .08], ok ? .5 : .15); const Q = c.track.P; let acc = 0; for (let i = 1; i < Q.length; i++) { acc += hyp(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); if (acc > .17) { acc = 0; M.add(K.dot, Q[i][0], Q[i][1], zl(...Q[i]), .032, ROSE, (ok ? .85 : .3) * (.6 + .4 * Math.sin(i * .5 - this.rt * 7))); } } M.add(K.lily, c.track.x, c.track.y + .16, zl(c.track.x, c.track.y), .34 + .02 * Math.sin(this.rt * 3), ROSE, ok ? .95 : .35, 0); }
      if (P[p.rest].len > .3) { const e = p.end, seen = p.seers.length, c = seen ? GOLD : [.9, 1.05, 1.5], y = e.y + 1.62, pu = 1 + .05 * Math.sin(this.rt * 5); M.add(K.ring, e.x, e.y + .03, zl(e.x, e.y), .30 * pu, c, .95, 0, 1.5); M.add(seen ? K.open : K.shut, e.x, y, zl(e.x, y) + .03, .27 * (seen ? pu : 1), c, 1, 0, 1.25); for (const f of p.seers) { const ex = f.x + (f.boss ? 0 : F[f.i] * .1), ey = f.boss ? f.y : f.y + R.eye, n = Math.max(3, Math.round(hyp(e.x - ex, e.y + .7 - ey) / .22)); for (let i = 1; i < n; i++) M.add(K.dot, mix(ex, e.x, i / n), mix(ey, e.y + .7, i / n), zl(e.x, e.y) + .02, .024, GOLD, .75 * (.5 + .5 * Math.sin(i * .9 - this.rt * 9))); } }
      if (L.stop === 'breath') { M.add(K.ring, tip.x, tip.y, zl(tip.x, tip.y), .16 + .05 * Math.sin(this.rt * 18), DIM, .9); } if (L.stop === 'shield' && L.block) { const f = L.block; M.add(K.clang, f.x + F[f.i] * .30, f.y + .7, zl(f.x, f.y) + .2, .42 + .05 * Math.sin(this.rt * 20), GOLD, .9, this.rt * .5); }
    } else if (this.mode === 'dance' && this.drawn) { const P = this.drawn, s = this.d.s; this.stroke.set(P.map(q => ({ x: q.x, y: q.y + (q.on ? .03 : 0), len: q.len, w: q.on ? .040 : .022, dim: q.len > s - .1 ? .55 : 0 })), zl); } else this.stroke.set([], zl);
    // the way the solver would go, drawn by a small light
    const TT = this.teach; if (TT && this.way && this.mode === 'plan' && !L && this.rt > TT) { const Q = this.way, seg = [0]; for (let i = 1; i < Q.length; i++) seg.push(seg[i - 1] + hyp(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const len = seg.at(-1), per = len / 4.2 + 1.3, u = (this.rt - TT) % per, s = Math.min(len, u * 4.2), P = []; for (let d = 0; d <= s; d += .12) { let i = 1; while (i < seg.length - 1 && seg[i] < d) i++; const f = clamp((d - seg[i - 1]) / ((seg[i] - seg[i - 1]) || 1)); P.push({ x: mix(Q[i - 1][0], Q[i][0], f), y: mix(Q[i - 1][1], Q[i][1], f), len: d, w: .026, dim: .55 * clamp((per - u) * 1.6) }); } this.ghost.set(P, zl); const h = P.at(-1); if (h) M.add(K.hand, h.x, h.y, zl(h.x, h.y) + .1, .26, CHALK, clamp((per - u) * 1.6), 0, 1, this.rt * 1.2); if (this.hinted && this.rt - TT > per * 2) { this.teach = 0; this.hinted = false; } } else this.ghost.set([], zl);
    if (this.mode === 'plan' && !L) { const k = this.nudge > this.rt ? 1 : .55; M.add(K.ring, this.at.x, this.at.y + .62, this.dancer.pos.z, .84 + .06 * Math.sin(this.rt * 2.6) + (k > .9 ? .1 : 0), CHALK, .32 * k + .10 * Math.sin(this.rt * 2.6)); } M.end(this.t);
  }
  shot(now) {   // where the camera would like to be
    const a = this.stage.cam.aspect, T = this.T, H1 = Math.max(TALL, T.W / a) * 1.09, D = this.dancer, c = this.aimCam, plan = Math.max(1, H1 / 12.6), dz = Math.max(plan * 1.12, H1 / 6.4); this.planZ = plan; if (this.mode === 'title') { const w = a > 1.1; c.z = H1 / 2.25; c.x = D.pos.x + (w ? 2.25 * a * .21 : 0); c.y = D.pos.y + (w ? 1.02 : .72); }
    else if (this.mode === 'dance') { const d = this.d, k = clamp(1 - Math.abs(d.cuts.reduce((m, q) => Math.min(m, Math.abs(q.at * d.ds - d.s)), 9)) / 1.3); c.x = D.pos.x + (this.dir || 0) * .5; c.y = D.pos.y + .5; c.z = dz * (1 + .26 * k); }
    else if (this.mode === 'plan') { const tip = this.line?.pts.at(-1) || { x: this.at.x, y: this.at.y + .5 }; if (plan > 1.12) { c.x = tip.x + this.pan.x; c.y = tip.y + this.pan.y; } else { c.x = this.pan.x * .2; c.y = 4.55; } c.z = plan; if (this.line) { this.pan.x *= .92; this.pan.y *= .92; } } else if (this.mode === 'answer' || this.mode === 'fall') { c.x = D.pos.x; c.y = D.pos.y + .6; c.z = mix(plan, dz, .7); } else if (this.mode === 'bloom') { c.x = D.pos.x; c.y = D.pos.y + .7; c.z = dz * 1.15; } else { c.x = plan > 1.12 ? this.at.x : 0; c.y = 4.55; c.z = this.mode === 'end' ? 1 : plan; } c.w = T.W * 1.09 / c.z * Math.max(1, H1 * a / (T.W * 1.09)); if (now) Object.assign(this.cam, { x: c.x, y: c.y, z: c.z, vx: 0, vy: 0, vz: 0 });
  }
  camera(real) {
    this.shot(); const c = this.cam, g = this.aimCam, w = this.mode === 'dance' ? 5.2 : this.mode === 'title' ? 1.2 : 3.0, n = Math.max(1, Math.ceil(real / .012)), h = real / n; for (let i = 0; i < n; i++) for (const [k, v, q] of [['x', 'vx', w], ['y', 'vy', w], ['z', 'vz', w * .72]]) { const e = k === 'z' ? Math.log(g.z / c.z) * c.z : g[k] - c[k]; c[v] += (q * q * e - 2 * q * c[v]) * h; c[k] += c[v] * h; } this.shake *= Math.exp(-real * 7); const s = this.shake, r = this.rt, still = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1; this.stage.frame(c.x + Math.sin(r * 71) * s * .22 * still, c.y + Math.sin(r * 83) * s * .22 * still, c.z, this.T, [(.42 * Math.sin(r * .21) - c.vx * .015) * still / Math.sqrt(c.z), (.22 * Math.sin(r * .17) + .12) * still / Math.sqrt(c.z)]);
  }
  // the same scene as pure light, square on to the wall, for a projector
  throwLight(t) {
    const st = this.stage, w = Math.min(st.W, this.wall.width), h = Math.min(st.H, Math.round(w / this.T.aspect)), W = Math.round(h * this.T.aspect); if (!this.wp || this.wp.W !== W || this.wp.H !== h) { this.wp?.free(); this.wp = st.pipe(W, h, 2); this.wall.height = h; this.wall.width = W; this.wx = this.wall.getContext('2d'); } if (!this.wc) { this.wc = this.world.cam.clone(); this.wc.near = -20; this.wc.far = 30; this.wc.updateProjectionMatrix(); } const u = this.world.uni; u.uPaper.value = 0; u.uMoon.value = .10; st.render(t, this.wc, { pipe: this.wp, tilt: 0 }); u.uPaper.value = 1; u.uMoon.value = 1; this.wx.drawImage(this.canvas, 0, st.H - h, W, h, 0, 0, W, h); this.onwall?.(this.wall);
  }
  close() { this.dead = true; cancelAnimationFrame(this.raf); this.on.forEach(f => f()); this.worker?.terminate(); this.s('scene', 'off'); try { this.world?.dispose(); this.dancer?.dispose(); this.stage?.gl.dispose(); this.stage?.gl.forceContextLoss(); } catch { /* already gone */ } this.host.innerHTML = ''; this.host.classList.remove('sg'); }
}
