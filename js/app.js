import { Engine, SCENES, ORDER, SHOWS, BUILDS, FIGURES, FRACTALS, WASHES, CLOUDS, ASCENT, PALETTES, DEFAULTS } from './engine.js';
import { describe, flatten, refold } from './planes.js';
import { Room, SPACES } from './sim.js';
import { scan, CameraEye } from './scan.js';
import { growRegion, findHero } from './decode.js';
import { Ear, SCORES, isScore } from './ear.js';
import { MixPad, CREW } from './mixpad.js';
import { lean } from './scores/ambit/lean.js';
import { find, near, guess, say } from './places.js';
import { MODE_NAMES } from './codered.js';
import { Pad, walk, spots } from './pad.js';
import { Clouds, HOME as CLOUDHOME } from './clouds.js';
import { over } from '../stars/overhead.js';
import { Arcade, GAMES } from './arcade.js';
import { Remote, CTX } from './remote.js';
import { Board, slide, tick } from './board.js';

const $ = s => document.querySelector(s), body = document.body, card = $('#card'), stage = $('#stage'), cam = $('#cam'), paint = $('#paint');
const phone = matchMedia('(max-width:640px)').matches, touch = matchMedia('(pointer:coarse)').matches, OS = navigator.userAgentData?.platform || navigator.platform || '', WIN = /^win/i.test(OS), MAC = /^mac/i.test(OS) && !(navigator.maxTouchPoints > 1);
// on some computers Chrome paints everything by itself, without the graphics chip. Nothing here runs well then, and it is better to say so
let chipSay; const slowChip = () => { if (chipSay === undefined) { let n = ''; try { const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'); n = g ? String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : 'none'; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* then it is not known */ } chipSay = /swiftshader|basic render|llvmpipe|software/i.test(n) ? 'Chrome is painting without this computer’s graphics chip, so the light will stutter. In Chrome’s settings, under System, turn on graphics acceleration.' : ''; } return chipSay; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('gf-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('gf-' + k, JSON.stringify(v)); } catch { /* private window */ } } };

// three things to do with a scanned surface
const MODES = {
  exhibit: { name: 'Exhibit', step: 'flow', line: 'Living light that grows along whatever you point it at.', where: 'Where should it flow?' },
  play: { name: 'Play', step: 'play', line: 'Games that take your wall as their level.', where: 'Which wall is the level?' },
  stars: { name: 'Stars', step: 'stars', line: 'The real sky above you, as if the ceiling were gone.', where: 'What should open to the sky?' },
};
const S = { step: 'hello', mode: store.get('mode', 'exhibit'), kind: '', set: 'chapel', pretend: false, light: null, surface: null, cams: [], camId: '', tool: 'tap', last: null, msg: '', undo: [] };
const look = { ...DEFAULTS, ...store.get('look2', {}), hush: DEFAULTS.hush, ...store.get('look3', {}) };
if (!store.get('look3', {}).layers) look.layers = { [look.scene ?? SHOWS[0]]: 1 }; delete look.scene; look.layers = { ...look.layers }; delete look.layers[6]; if (!PALETTES[look.palette]) look.palette = DEFAULTS.palette;
const RING = SCENES.findIndex(q => q.id === 'marbles'), lit = () => ORDER.filter(i => look.layers[i] > 0), has = (...k) => lit().some(i => k.some(s => s.includes(i)));
const scanOpt = { cell: 4, frames: 2, settle: 0, threshold: .12, ...store.get('scan', {}) };
const ear = new Ear(); ear.vol(store.get('loud', 1)); ear.onend = () => { S.msg = 'The sound stopped.'; render(); };
// Ambit's pad outlives the card it is drawn on
const mix = new MixPad([0, 0], p => ear.score?.puck?.(...p), p => lean(...p)); mix.onrest = () => tellMix();
let room = null, E = null, win = null, stream = null, cancel = false, videoEl = null;

// ---- the opening screen is the same engine, on an imaginary wall
function fit(c, max = 1280) { const w = c.clientWidth, h = c.clientHeight, k = Math.min(devicePixelRatio, max / Math.max(w, h)); const W = Math.round(w * k), H = Math.round(h * k); if (W && H && (c.width !== W || c.height !== H)) { c.width = W; c.height = H; } }
const fresh = () => { const c = $('#stage').cloneNode(); c.classList.remove('dip'); $('#stage').replaceWith(c); return c; };
function dropRoom() { live = null; if (bare) { bare.stop(); bare.gl.g.getExtension('WEBGL_lose_context')?.loseContext(); if (E === bare) E = null; bare = null; fresh(); } if (!room) return; room.e.stop(); for (const x of [room.gl, room.e.gl]) x.g.getExtension('WEBGL_lose_context')?.loseContext(); room = null; if (S.pretend) E = null; fresh(); }
let bare = null;
function makeRoom(set = 'chapel') {
  dropRoom(); const c = fresh(); fit(c, phone ? 1000 : 1500); const p = document.createElement('canvas'); p.width = 1280; p.height = 720;
  const asp = Math.max(.8, Math.min(2, c.clientWidth / c.clientHeight)), w = (asp > 1.2 ? 960 : 720) * (touch || phone ? 1 : 4 / 3), h = Math.round(w / asp);
  const e = new Engine(p, { simW: phone ? 360 : 480, state: { ...look } }); room = new Room(c, e, { w, h, set }); e.after = () => room?.show(e.mode === 'sky' ? .009 : undefined); return e;
}
// the opening screen is the pretend chapel, already lit, and shows whichever mode is pointed at
let seen = '', cycle = 0, bg = 0;
function background() { S.pretend = false; const e = makeRoom(), id = ++bg; e.set({ layers: { 26: 1 }, palette: 'Night chapel', drift: false, every: 32 }); e.order = []; e.snap(); e.ear = ear; const k = room.known(); e.setSurface(k); e.cycle = 9; e.play(); e.start(touch ? 30 : 60); if (!phone && !touch) setTimeout(() => { if (id === bg) e.prepare(); }, 6000); seen = ''; preview(S.mode); clearInterval(cycle); cycle = setInterval(() => { if (S.step !== 'hello' || id !== bg) return clearInterval(cycle); if (!document.hidden) preview(['exhibit', 'play', 'stars'][(['exhibit', 'play', 'stars'].indexOf(seen) + 1) % 3]); }, 9000); }
const asVideo = c => { Object.defineProperties(c, { readyState: { get: () => 4, configurable: true }, videoWidth: { get: () => c.width, configurable: true }, videoHeight: { get: () => c.height, configurable: true } }); return c; };   // a canvas the engine takes for a video
let live = null; const quietly = () => { live?.close(); live = null; };   // behind the opening menu, ships that fly by themselves
async function preview(m) {
  if (seen === m || !room || E || !['hello', 'place'].includes(S.step)) return; seen = m; const e = room.e, id = bg; body.dataset.see = m; document.querySelectorAll('#menu [data-mode]').forEach(b => b.toggleAttribute('aria-current', b.dataset.mode === m)); const t = $('#menuline'); if (t) t.textContent = MODES[m].line;
  const st = $('#stage'); st.classList.add('dip'); try { const got = m === 'stars' ? await skyFor(e) : null; await sleep(320); if (seen !== m || id !== bg || E) return; quietly();
    if (m === 'stars') { got.set({ ...sky, when: got.tonight().getTime() + 3 * 36e5, rate: 90, az: 150, tilt: 42, fov: 95, lines: .35, names: false, stone: .5, trails: false, life: false }); got.show = 0; e.mode = 'sky'; } else if (m === 'play') live = new Arcade(e, e.surface, { bare: true }); else { e.set({ layers: { 26: 1 } }); e.order = []; e.snap(); e.play(); } } catch (x) { console.warn(x); } finally { st.classList.remove('dip'); }
}
addEventListener('resize', () => { if (room) fit($('#stage'), 1500); if (bare) fitBare(); });

// ---- stars
const sky = { ...(p => ({ lat: p.lat, lon: p.lon, place: p.n, exact: false }))(guess()), face: 180, faceUp: 0, up: false, tilt: 38, fov: 105, life: false, limit: 6.4, lines: .45, names: false, stone: .5, trails: false, meteors: true, moon: true, sats: true, milky: 1, camFov: 66, ...store.get('sky', {}), when: null, rate: 1 };
let skyKit = null; const skyFor = async e => { skyKit ||= import('../stars/sky.js').catch(x => { skyKit = null; throw x; }); const { Sky, loadSky } = await skyKit; const [d] = await Promise.all([loadSky(), document.fonts.load('400 28px Figtree').catch(() => {}), document.fonts.load('600 28px Figtree').catch(() => {})]); return e.sky ||= new Sky(e, d); };
const turned = () => sky.up ? sky.faceUp : sky.face, aim = () => ({ ...sky, inset: S.kind === 'real' ? 0 : .13, az: sky.up ? (sky.faceUp + 180) % 360 : sky.face, tilt: sky.up ? 90 : sky.tilt });
function setSky(o, draw = true) { Object.assign(sky, o); if ('lat' in o && over.w) over.place(sky.lat, sky.lon); if ('sats' in o && E?.sky?.lights) E.sky.lights.show = sky.sats; const { when, rate, ...keep } = sky; store.set('sky', keep); E?.sky?.set('when' in o ? { ...aim() } : (({ when, ...r }) => r)(aim())); if (('lat' in o || 'when' in o) && ear.score) ear.score.own?.(); if (draw) render(); }
// The sky is a window, so it needs the wall as the camera saw it. Everything else wants the walls laid side by side
function lay(window_) { const s = S.surface, on = E?.surface; if (!s?.flatOf || !E || (window_ ? on?.unfolded === s : on === s)) return; E.setSurface(window_ ? refold(s) : s); }
async function openSky() { const e = E; if (!e) return; lay(true); try { const s = await skyFor(e), { Lights } = await import('../stars/lights.js'); if (E !== e || S.step !== 'stars' && S.step !== 'music') return; s.set(aim()); s.lights ||= new Lights(s, over); s.lights.show = sky.sats; s.lights.cue = () => ear.score?.cue?.() || null; over.open(sky.lat, sky.lon); e.mode = 'sky'; if (S.pretend && !touch && !phone) Object.assign(e.canvas, { width: 1920, height: 1080 }); tellSky(); } catch (x) { S.msg = 'The star data did not load. Check the connection and try again.'; console.warn(x); render(); } }
// what the music hears
const skyScore = () => { const k = E?.sky; if (!k) return { stars: [], planets: [] }; k.heavens(); const d = k.dat, R = 180 / Math.PI, m = k.sky, stars = []; for (let i = 0; i < d.n && d.mag[i] < 3.35; i++) { const r = d.ra[i] / R, q = d.de[i] / R, v = [Math.cos(q) * Math.cos(r), Math.cos(q) * Math.sin(r), Math.sin(q)], h = [0, 1, 2].map(j => m[j] * v[0] + m[3 + j] * v[1] + m[6 + j] * v[2]), alt = Math.asin(h[2]) * R; if (alt > 4) stars.push({ ra: d.ra[i], dec: d.de[i], mag: d.mag[i], alt, az: (Math.atan2(h[0], h[1]) * R + 360) % 360, top: 90 - Math.abs(sky.lat - d.de[i]) }); } return { stars, planets: [...k.bodies, k.moon].filter(b => b.alt > 4) }; };
setInterval(() => { const k = E?.sky; if (k && E.mode === 'sky') { const w = ear.score?.sweep_?.(); k.sweep = w || [0, 0, .1, 0]; } }, 16);
const hm = (d, o) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', ...o });
function skyLine() {
  const k = E?.sky; if (!k?.sky || E.mode !== 'sky') return 'Reading the star catalog.'; const i = k.info(), m = i.moon, up = i.planets, L = []; L.push(`${i.date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', ...(i.date.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) })}, ${hm(i.date)}.`);
  if (i.sun > -.8) L.push(sky.when === null && sky.rate === 1 ? 'It is day outside, and these stars are up there now, hidden by the blue.' : 'Daytime, with the blue taken away.'); else if (i.sun > -12) L.push('Twilight.'); if (m.alt > 0 && sky.moon) L.push(`The ${m.name} is up.`); if (up.length) L.push(`${up.length > 1 ? up.slice(0, -1).join(', ') + ' and ' + up.at(-1) + ' are' : up[0] + ' is'} ${i.sun > -.8 ? 'up too' : 'out'}.`); if (i.shower && sky.meteors && i.sun < -8) L.push(`The ${i.shower} are falling.`); for (const c of sky.sats ? over.crew() : []) if (c.el > 10) L.push(`${c.name === 'ISS' ? 'The space station' : c.name} is crossing, ${Math.round(c.el)}° up in the ${bearing(c.az)}.`); return L.join(' ');
}
const RATES = [[1, 'Real time'], [60, 'Minute a second'], [600, 'Ten minutes'], [3600, 'Hour']], night = on => { S.night = on; setSky({ when: on ? E?.sky?.tonight().getTime() ?? null : null, rate: 1 }); }, run = r => { const k = E?.sky; setSky(r === 1 && sky.rate !== 1 && k ? { rate: 1, when: k.clock } : { rate: r }); }, widen = f => setSky(f === 'life' ? { life: true } : { life: false, fov: f === 'all' ? 190 : 105, ...(f === 'all' && !sky.up ? { tilt: 62 } : {}) }), ambit = who => { const to = who === 'orbit' ? CREW.orbit.to : [0, 0]; if (ear.kind === 'ambit') mix.glide(to); else { mix.at = to; hear('ambit'); } };
function tellSky() { const e = $('#skysay'); if (e) { const t = skyLine(); if (e.textContent !== t) e.textContent = t; } }
setInterval(() => { if (S.step === 'stars') tellSky(); tellMix(); }, 500);
function locate() {
  if (!navigator.geolocation) { S.msg = 'This browser cannot tell where it is. Type a city or coordinates instead.'; return render(); } S.msg = 'Asking for your position.'; render();
  navigator.geolocation.getCurrentPosition(p => { const { latitude: lat, longitude: lon } = p.coords, n = near(lat, lon); S.msg = ''; setSky({ lat, lon, exact: true, place: n || say(lat, lon) }); }, e => { S.msg = e.code === 1 ? 'Your position is blocked. Allow it from the icon in the address bar, or type a city.' : 'No position came back. Type a city or coordinates instead.'; render(); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 600000 });
}
// a phone lying against the wall, or pointed along the ceiling, can say which way that is
async function compass() {
  try { if (window.DeviceOrientationEvent?.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0; } catch { S.msg = 'The compass is blocked on this device. Turn the dial by hand.'; return render(); }
  const ev = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation'; let n = 0, t = setTimeout(() => { removeEventListener(ev, f); if (!n) { S.msg = 'No compass answered. Turn the dial by hand.'; render(); } }, 3000); const f = e => { const h = e.webkitCompassHeading ?? (e.absolute || ev.endsWith('absolute') ? (360 - e.alpha) % 360 : null); if (h === null || Number.isNaN(h)) return; if (++n > 5) { clearTimeout(t); removeEventListener(ev, f); setSky({ [sky.up ? 'faceUp' : 'face']: Math.round(h) }); } }; addEventListener(ev, f);
}
// no scan: the sky fills this whole screen, for a plain ceiling or just to look at
const whole = e => { const z = e.size(); e.asp = z.width / z.height; e.way = { cols: [], lo: [-e.asp / 2, -.5], hi: [e.asp / 2, .5] }; };   // an unscanned picture is as wide as the light itself
function fitBare() { fit($('#stage'), 2200); whole(bare); }
function openBare() { closeLight(); dropRoom(); S.pretend = false; S.surface = null; S.kind = 'bare'; const c = fresh(); fit(c, 2200); E = bare = new Engine(c, { simW: 240, state: { ...look } }); fitBare(); E.start(60); wire(E); if (!store.get('sky', null)) sky.up = true; sky.camFov = 45; go('stars'); }
const flat = () => S.kind === 'bare' || !!E?.ident;

// a demo room, with the exact answer a perfect scan would give
function demo(id) {
  closeLight(); S.kind = 'demo'; S.pretend = true; S.set = id; S.haloed = false; S.undo = []; E = makeRoom(id); wire(E); const k = room.known(); k.halo ||= findHero(k); S.surface = k; E.setSurface(k); Object.assign(E.s, look); E.snap(); E.start(touch ? 40 : 60);
  const sp = SPACES.find(x => x.id === id), asp = room.w / room.h; sky.camFov = 2 * Math.atan(asp / Math.min(sp.fov, asp * sp.tall)) * 180 / Math.PI; if (S.mode === 'stars') sky.up = !!sp.up; go(MODES[S.mode].step);
}
function wire(e) { e.ear = ear; e.clouds = clouds; e.onwander = () => cloudy(1, true); e.onscene = L => { look.layers = { ...L }; store.set('look3', look); if (S.step === 'flow') render(); }; if (videoEl) e.setVideo(videoEl); }

// ---- the real projector window
window.gfAttach = (engine, w) => { shutGames(); win = w; E = engine; S.pretend = false; Object.assign(E.s, look); E.snap(); wire(E); if (S.surface) { E.setSurface(S.surface); if (['flow', 'shape', 'music'].includes(S.step)) E.play(); } if (S.step === 'stars') openSky(); if (S.step === 'play' && !game) openGames(); };
const RESIZED = 'The projector window changed size, so the old scan may be off. Scan again if the light looks shifted.';
window.gfLight = l => {
  const was = S.light, F = S.surface; S.light = l; if (!l) { if (arcade && !S.pretend && S.kind === 'real') { shutGames(); E = null; win = null; S.msg = 'The light window was closed. Open it again to go on.'; S.step = 'light'; } E = S.pretend || S.kind === 'last' ? E : null; win = null; } else if (S.noscan && !S.surface && E) whole(E);
  if (l && F && was && (was.w !== l.w || was.h !== l.h) && !S.pretend) { if (F.projW !== l.w || F.projH !== l.h) S.msg = RESIZED; else if (S.msg === RESIZED) S.msg = ''; }
  if (['light', 'flow', 'music', 'scan'].includes(S.step)) render();
};
window.gfKey = (k, up, code) => { if (arcade && S.step === 'play') return void arcade.key(k, !up, code); if (up || k === null) return; game ? game.key?.({ key: k, target: {}, preventDefault() {} }) : key(k); };
// the mouse, when it is on the wall: where it points there is where it points in the game
window.gfPoint = (what, x, y, how) => {
  if (!E) return; if (arcade && S.step === 'play') { if (what === 'lost' || what === 'back') return arcade.unlit(what === 'lost'); const q = x === undefined ? null : E.spot(x, y); return arcade.point(what, q?.[0], q?.[1], how); } if (game) { if (!game.onWall || what === 'out') return; if (what === 'lost' || what === 'back') return game.unlit(what === 'lost'); const q = x === undefined ? null : E.where(x, y); return game.onWall(what, q?.[0], q?.[1], how); }
  if (how?.right) return; if (what === 'out' || x === undefined) return feelAt(what, null); feelAt(what, E.spot(x, y));
};
// When the pointer leaves this screen on the side the projector is on, wake the light window. On a Mac the first click on a sleeping window does nothing but wake it, and it shows no pointer of its own until then
let away = false, crossing = 0; const rouse = () => { try { if (away && (game ? game.wall && game.onWall : arcade ? !S.pretend : stirs() && !S.pretend)) win?.focus(); } catch { /* the window has gone */ } };
document.documentElement.addEventListener('mouseenter', () => { away = false; clearTimeout(crossing); });
document.documentElement.addEventListener('mouseleave', e => {
  stir('out'); clearTimeout(crossing); if (!win || win.closed || e.buttons) return; const d = { l: e.clientX, r: innerWidth - e.clientX, t: e.clientY, b: innerHeight - e.clientY }, side = Object.keys(d).reduce((a, b) => d[b] < d[a] ? b : a), w = win;
  away = { l: w.screenX + w.outerWidth <= screenX + 9, r: w.screenX >= screenX + outerWidth - 9, t: w.screenY + w.outerHeight <= screenY + 9, b: w.screenY >= screenY + outerHeight - 9 }[side]; if (away) crossing = setTimeout(rouse, side === 't' ? 400 : 200);   // a hand that only slipped over the edge is back by then, and upwards the browser's own bar is on the way
});
// ---- a hand in the light. In Exhibit the wall can be stirred like water: on the wall itself, in the camera's view of it on this screen, or in a pretend room
const lightOf = () => E || (['hello', 'place'].includes(S.step) ? room?.e : null), stirs = () => !game && lightOf()?.mode === 'play' && (['hello', 'place'].includes(S.step) || (S.mode === 'exhibit' && ['shape', 'flow', 'music'].includes(S.step)));
let nth = 0; function stir(what, u, v) { if (!stirs()) { if (what === 'up' || what === 'cancel' || what === 'out') lightOf()?.hand?.feel('cancel'); return 0; } const b = lightOf().touch(what, u, v); if (b && E) try { ear.score?.accent?.(b > .9 ? 'hint' : 'lily', { i: nth++ % 6, x: (u * 2 - 1) * .7 }); } catch { /* not every score answers */ } return b; }   // what opens has a note in it, in the key of whatever is being made up
// under the stars a hand points rather than stirs: the sky says what is there
const gazes = () => !game && !!E?.sky && E.mode === 'sky' && ['stars', 'music'].includes(S.step), feelAt = (what, q) => { if (!gazes()) return stir(what, q?.[0], q?.[1]); E.sky.point(what, q ? [(q[0] - .5) * E.asp, q[1] - .5] : null); };
// which point of the scan's picture is under this screen's pointer
function pictured(e) {
  const live = body.classList.contains('cam'), r = (live ? cam : $('#stage')).getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; let k = 1, m = 1;
  if (live) { const q = r.width / r.height * cam.videoHeight / cam.videoWidth; k = Math.max(1, q); m = Math.max(1, 1 / q); } else if (room) { const q = r.width / r.height * room.h / room.w; k = Math.min(1, q); m = Math.min(1, 1 / q); } else if (bare && E?.surface?.ident) return [x + .5, y + .5]; else if (bare && E?.surface) { const q = r.width / r.height / E.asp; const a = x * Math.max(1, q) + .5, b = y * Math.max(1, 1 / q) + .5; return a > 0 && b > 0 && a < 1 && b < 1 ? [a, b] : null; } else return null;
  const u = x * k + .5, v = y * m + .5; if (!(u > 0 && v > 0 && u < 1 && v < 1)) return null; const R = lightOf()?.surface?.room; if (!R || !lightOf().surface.flatOf) return [u, v]; const q = flatten(R, u, v); return q[0] > 0 && q[1] > 0 && q[0] < 1 && q[1] < 1 ? [q[0], q[1]] : null;
}
const lightAt = t => t?.id === 'stage' || t?.id === 'cam', playAt = (what, e) => { const q = pictured(e); arcade.point(what, q?.[0], q?.[1], { buttons: e.buttons, touch: e.pointerType === 'touch', id: e.pointerId }); };
for (const [n, what] of [['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'], ['pointercancel', 'cancel']]) document.addEventListener(n, e => { if (!arcade || S.step !== 'play' || body.classList.contains('cam')) return; if (what === 'down') { if (!lightAt(e.target)) return; try { e.target.setPointerCapture(e.pointerId); } catch { /* fine */ } document.activeElement?.blur?.(); } else if (what === 'move' && !lightAt(e.target)) return; playAt(what, e); });
document.addEventListener('contextmenu', e => { if (arcade && S.step === 'play' && lightAt(e.target)) e.preventDefault(); });
let press = null;
document.addEventListener('pointerdown', e => { press = null; if (e.button || !lightAt(e.target) || !(stirs() || gazes())) return; press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0, down: true }; const q = pictured(e); if (q) { try { e.target.setPointerCapture(e.pointerId); } catch { /* fine */ } feelAt('down', q); } });
document.addEventListener('pointermove', e => { const on = press?.down; if (on ? e.pointerId !== press.id : e.pointerType === 'touch' || !(lightAt(e.target) || (S.step === 'hello' && !e.target.closest?.('button,a')))) return; if (!(stirs() || gazes())) return; if (on) press.far = Math.max(press.far, Math.hypot(e.clientX - press.x, e.clientY - press.y)); const q = pictured(e); if (q) feelAt('move', q); });
for (const [n, what] of [['pointerup', 'up'], ['pointercancel', 'cancel']]) document.addEventListener(n, e => { if (!press?.down || e.pointerId !== press.id) return; press.down = false; press.long = e.timeStamp - press.t; const q = pictured(e); feelAt(q ? what : 'cancel', q); if (e.pointerType === 'touch') feelAt('out', null); });
const stirred = () => !!press && (press.far > 10 || press.long > 350);   // a stroke or a hold, not a tap
const STIR = () => `<p class="small">${pad.live ? `Stir the light with ${touch ? 'a finger' : 'the mouse'}, or ${pad.feels ? 'a thumb on the controller’s touchpad' : 'the controller’s right stick'}.` : touch ? 'Drag a finger across the wall to stir the light.' : S.pretend ? 'Move the mouse over the wall to stir the light.' : 'Slide the mouse onto the wall to stir the light.'} Press and hold, then let go, and it blooms.${pad.more && !pad.feels ? ' <button class="link" data-a="extras">Use the controller’s touchpad</button>' : ''}</p>`;

// ---- phones. Each is a laser pointer, whatever is on the wall, and can say a few words besides
const lands = (() => { const W = new WeakMap(); return s => { let f = W.get(s); if (!f) W.set(s, f = (x, y) => x > 0 && y > 0 && x < 1 && y < 1 && !!E?.spot(x, y)); return f; }; })();
const remote = new Remote({
  scene() {
    if (E && E.over !== remote) E.over = remote; const busy = S.kind !== 'real' && remote.aiming; if (busy !== this.busy) body.classList.toggle('aiming', this.busy = busy); const own = !!game && !game.wall, c = E?.canvas, st = S.step, k = game ? (['load', undefined].includes(game.mode) ? 'none' : 'sanguine') : st === 'play' ? (arcade ? arcade.C ? 'carom' : arcade.mode === 'kessler' ? 'kessler' : 'games' : 'none') : !E || E.mode === 'pattern' ? 'none' : S.mode === 'exhibit' && ['flow', 'music'].includes(st) ? 'exhibit' : S.mode === 'stars' && ['stars', 'music'].includes(st) ? 'stars' : 'none';
    return { ctx: CTX[k], key: own ? 'screen' : 'light', asp: own ? innerWidth / innerHeight : c ? c.width / c.height : 16 / 9, overhead: S.mode === 'stars' && sky.up && !S.pretend, lands: own || !E?.surface ? null : lands(E.surface), name: k === 'exhibit' ? lit().map(nameOf).join(' + ') || 'Dark' : k === 'stars' ? E.sky?.wing?.said || `The sky over ${sky.place}` : k === 'games' ? arcade.note : '' };
  },
  point(what, x, y, how) { if (game && !game.wall) return game.onScreen?.(what, x, y, how); window.gfPoint(what, x, y, how); },
  word(w) {
    if (game) { if (w === 'back') game.hand?.('down', null, { right: true, phone: true }); else if (w === 'way') game.hint?.(); else if (w === 'pause') game.pause?.(!game.paused); else if (w === 'leave') game.exit?.(); return; }
    if (w === 'leave' || w === 'pause') { if (arcade && !arcade.calm) w === 'leave' ? ACT.othergames() : arcade.pause(); return; } if (MODES[w]) return w === S.mode ? null : pick(w); if (S.step === 'play') return; if (w === 'burst') burst(); else if (w === 'next' || w === 'last') key(w === 'next' ? 'ArrowRight' : 'ArrowLeft');
  },
  board: new Board(() => tabs()),
  changed() { const n = remote.count, was = remote.had || 0; remote.had = n; if (n > was) { store.set('phones', Date.now()); if (!$('#pair').open) toast('Phone connected. It is the remote now, and a laser pointer.'); } tellPair(); if (S.step === 'play' && arcade) tellGame(); else if (['flow', 'music', 'stars'].includes(S.step) && !game && !card.contains(document.activeElement?.closest?.('input'))) render(); },
  code: { get: () => store.get('code', ''), set: v => store.set('code', v) },
  kept: { get() { try { return JSON.parse(sessionStorage.getItem('gf-aims')); } catch { return null; } }, set(v) { try { sessionStorage.setItem('gf-aims', JSON.stringify(v)); } catch { /* private window */ } } },
});
// where a phone is offered. In the games a friend may walk up at any time, so the square code hangs right there on the card; everywhere else one line opens it
const phoneBox = (words, always) => {
  if (phone) return ''; const n = remote.count, open = words && remote.state !== 'off'; if (n && !always) return `<p class="small">${n > 1 ? `${n} phones are` : 'A phone is'} connected. If a light drifts off, aim at the middle and tap Center. <button class="link" data-a="pair">Pair another</button></p>`; if (!open) return `<p class="small"><button class="link" data-a="pair">Pair a phone</button> to choose scenes and settings from the sofa, and to point at the wall.</p>`;
  return `<div class="join"><canvas class="qr" aria-label="Code to join with a phone"></canvas><div><b>${words}</b><p class="small">${remote.state === 'open' ? `Point its camera at the code, or go to linglab.org/flowscape/join and type <b>${remote.code.toUpperCase()}</b>.` : remote.state === 'shut' ? 'Phones can’t join just now.' : 'Getting the code ready.'} <button class="link" data-a="pair">Show me how</button></p></div></div>`;
};
const drawCodes = () => { const Q = document.querySelectorAll('canvas.qr'); if (Q.length && remote.code) remote.qr().then(r => { for (const q of Q) { q.width = q.height = r.c.width; q.getContext('2d').drawImage(r.c, 0, 0); } }).catch(() => {}); };
// ---- how to pair one, a tap away wherever you are
let pairAs = ''; const pairBox = $('#pair');
function pairing() { remote.open(); pairAs = ''; if (!pairBox.open) pairBox.showModal(); tellPair(); }
function tellPair() {
  const n = remote.count, st = remote.state; { const b = $('#pairb'); b.hidden = phone || body.classList.contains('playing'); const t = n ? (n > 1 ? `${n} phones` : 'Phone paired') : 'Pair a phone'; if (b.textContent !== t) b.textContent = t; b.classList.toggle('on', n > 0); } if (!pairBox.open) return;
  const as = [n, st, remote.code].join('|'); if (as === pairAs) return; pairAs = as; const C = remote.code?.toUpperCase() || '', say = st === 'shut' ? 'Phones can’t join just now. The relay that introduces them is closed, so try again later.' : st !== 'open' ? 'Getting the code ready.' : n ? `${n > 1 ? `${n} phones are` : 'Your phone is'} connected. Look at its screen.` : 'Waiting for a phone.';
  $('#pairin').innerHTML = `<h1 id="pairt">${n ? 'Paired' : 'Pair a phone'}</h1><p>It becomes the remote for everything on the wall: scenes, colors, music and brightness. It is also a laser pointer, and a controller for the games.</p>
  <div class="how"><div class="code"><canvas class="qr" aria-label="Square code that opens the remote on a phone"></canvas><p class="state ${n ? 'ok' : ''}" role="status"><span>${say}</span></p></div>
  <ol><li><b>Scan the square</b>Point your phone’s camera at it, then tap the link that appears. Or open <b>linglab.org/flowscape/join</b> on the phone and type <b class="six">${C}</b></li><li><b>Tap Start, then Allow</b>An iPhone asks whether the page may sense motion. That is how it knows where you point.</li><li><b>Choose from the sofa</b>${S.surface || E ? 'What the wall can do is on the phone now, in tabs along the bottom.' : 'As soon as a wall is lit, everything it can do is on the phone, in tabs along the bottom.'}</li><li><b>Tap Point to aim</b>The first time, two rings light up on the wall, one after the other. Aim the top of the phone at each and press. From then on a light goes where you point.</li></ol></div>
  <details class="mc"><summary>What it does in each mode</summary><dl><dt>Exhibit</dt><dd>Pick a scene or layer several, change colors, pace, brightness and music, and set the big scenes off. Pointed at the wall it stirs the light: hold, then let go, and the light opens there.</dd><dt>Play</dt><dd>Start any of the games. In Sanguine you draw her dance with it, in Kessler your ship follows its light, and in Carom each half of the glass is a flipper. Up to four phones can play.</dd><dt>Stars</dt><dd>Set the time, let the night run, and turn the sky the right way with the phone’s own compass and position. Pointed at a star, it tells you the name.</dd></dl></details>
  <details class="mc"><summary>If it doesn’t connect</summary><ul><li>The phone and this computer both need internet. They don’t have to be on the same Wi-Fi.</li><li>Keep this page open. If the phone says nobody is there, its code is an old one: scan the square again.</li><li>Tapped Don’t Allow? Close that tab on the phone, open the link again and tap Allow. Without motion everything still works, and you slide the light about with a finger.</li><li>If the light drifts away from where you aim, point at the middle of the picture and tap Center.</li><li>The code stays the same, so next time just open the page on the phone again. If somebody has it who shouldn’t, <button class="link" data-a="newcode">make a new code</button>.</li></ul></details>`; drawCodes();
}
$('#pairb').onclick = pairing; $('#pairx').onclick = () => pairBox.close(); pairBox.addEventListener('click', e => { if (e.target === pairBox) pairBox.close(); });
// over a game that has this screen to itself, the lights are drawn here
function laserOver() { const c = document.createElement('canvas'), x = c.getContext('2d'); c.id = 'laser'; document.body.append(c); let on = false; const f = () => { if (!c.isConnected) return; requestAnimationFrame(f); if (!remote.count) { if (on) x.clearRect(0, 0, c.width, c.height); on = false; return; } const k = Math.min(1.5, devicePixelRatio || 1), w = Math.round(innerWidth * k), h_ = Math.round(innerHeight * k); if (c.width !== w || c.height !== h_) { c.width = w; c.height = h_; } remote.step(); remote.paint(x, w, h_); on = true; }; requestAnimationFrame(f); return c; }

async function openLight() {
  dropRoom(); S.kind = 'real'; if (S.pretend) S.surface = null;
  win = window.open('projector.html', 'gf-light', `popup,width=960,height=540,left=${screenX + 80},top=${screenY + 80}`);
  if (!win) { S.msg = 'Chrome blocked the new window. Allow pop-ups for this page, then try again.'; background(); return render(); }
  S.msg = '';
  try { // with permission, Chrome can put the window on the projector by itself
    if (window.screen.isExtended && 'getScreenDetails' in window) {
      const d = await getScreenDetails(), o = d.screens.find(x => x !== d.currentScreen);
      if (o && win) { win.moveTo(o.availLeft, o.availTop); win.resizeTo(o.availWidth, o.availHeight); }
    }
  } catch { /* they can drag it */ }
}
function closeLight() { try { win?.close(); } catch { /* gone */ } win = null; S.light = null; }

// ---- camera
async function openCam(id = store.get('cam', '')) {
  S.msg = '';
  try {
    stream?.getTracks().forEach(t => t.stop());
    const want = { width: { ideal: 1920 }, height: { ideal: 1080 } };
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: id ? { ...want, deviceId: { exact: id } } : { ...want, facingMode: 'environment' } }); }
    catch (e) { if (!id || e.name === 'NotAllowedError') throw e; stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: want }); }
    cam.srcObject = stream; await cam.play().catch(() => {});
    S.camId = stream.getVideoTracks()[0].getSettings().deviceId || ''; store.set('cam', S.camId);
    S.cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    const mine = stream; mine.getVideoTracks()[0].onended = () => { if (stream !== mine) return; stream = null; S.msg = 'That camera went away. Bring it back, or pick another.'; render(); };
  } catch (e) { stream = null; S.msg = e.name === 'NotAllowedError' ? 'The camera is blocked. Allow it from the icon in the address bar, then try again.' : 'No camera answered. Check that nothing else is using it, then try again.'; }
  render();
}

// an iPhone turns up in the list a while after it is put in place
navigator.mediaDevices?.addEventListener?.('devicechange', async () => { if (S.step !== 'eye') return; const L = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'), id = q => q.map(d => d.deviceId).join(); if (id(L) !== id(S.cams)) { S.cams = L; render(); } });

// ---- scan
function chime(ok) { try { const a = new AudioContext(), t = a.currentTime; (ok ? [392, 494, 587, 880] : [294, 247]).forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .16); g.gain.linearRampToValueAtTime(.09, t + i * .16 + .03); g.gain.exponentialRampToValueAtTime(.0004, t + i * .16 + 1.6); o.connect(g).connect(a.destination); o.start(t + i * .16); o.stop(t + i * .16 + 1.7); }); setTimeout(() => a.close(), 3000); } catch { /* silent */ } }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function doScan(deep) {
  cancel = false; S.msg = ''; let away = false, eye; const hid = () => { if (document.hidden && !S.pretend) away = cancel = true; }; document.addEventListener('visibilitychange', hid); const d = $('#dark'), m = $('#darkmsg'), i = $('#dark i'); d.hidden = false; d.classList.toggle('pretend', S.pretend); body.classList.add('scanning'); i.style.width = 0;
  try {
    if (!S.pretend) { E.pattern({ kind: 'black' }); for (let k = 5; k > 0 && !cancel; k--) { m.textContent = `Hands off in ${k}`; await sleep(1000); } }
    if (cancel) throw new Error('cancelled');
    eye = S.pretend ? room.eye : new CameraEye(cam, deep ? 1920 : 1280);
    const { surface } = await scan(E, eye, { ...scanOpt, deep, cancelled: () => cancel, onProgress: (f, t) => { i.style.width = f * 100 + '%'; m.textContent = t; } });
    S.surface = surface; S.noscan = false; if (!S.pretend) sky.camFov = 66; S.haloed = false; S.undo = []; E.setSurface(surface); Object.assign(E.s, look); E.snap(); E.play(); if (!S.pretend) { chime(true); save(surface); }
    done(); go('shape');
  } catch (e) {
    done(); if (!S.pretend) chime(false); E?.pattern({ kind: 'aim' });
    S.msg = e.message === 'cancelled' ? (away ? 'The scan stopped because this tab went behind another. Keep it in front, then scan again.' : '') : e.message === 'moved' ? 'Something moved during the scan. Steady the camera and the projector, then scan again.' : e.message === 'dark' ? 'The camera could not see the stripes. Darken the room, check that the camera sees the lit area, or bring the projector closer.' : e.message === 'late' ? 'The camera’s picture kept arriving late. If it comes over Wi-Fi, connect it with a cable, then scan again.' : 'The scan stopped: ' + e.message;
    render();
  }
  function done() { eye?.letGo?.(); document.removeEventListener('visibilitychange', hid); d.hidden = true; body.classList.remove('scanning'); }
}
$('#stopscan').onclick = () => { cancel = true; };

// ---- remember the last real scan, so a refresh doesn't cost one
const db = () => new Promise((r, j) => { const q = indexedDB.open('flowscape', 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => r(q.result); q.onerror = j; });
async function save(s) { try { (await db()).transaction('s', 'readwrite').objectStore('s').put({ ...s, when: Date.now() }, 'last'); S.last = { ...s, when: Date.now() }; } catch { /* fine */ } }
(async () => { try { const q = (await db()).transaction('s').objectStore('s').get('last'); q.onsuccess = () => { S.last = q.result || null; if (S.step === 'scan') render(); }; } catch { /* fine */ } })();

// ---- mask
function drawPaint() {
  const s = S.surface; if (!s) return; paint.width = s.mw; paint.height = s.mh; const x = paint.getContext('2d'), im = x.createImageData(s.mw, s.mh), d = im.data;
  for (let j = 0; j < s.mask.length; j++) {
    const on = s.mask[j] > 127, X = j % s.mw, rim = on && (s.mask[j + 1] <= 127 || s.mask[j - 1] <= 127 || s.mask[j + s.mw] <= 127 || s.mask[j - s.mw] <= 127) && X;
    for (let c = 0; c < 3; c++) { const p = Math.min(255, s.photo[j * 4 + c] * 1.25); d[j * 4 + c] = rim ? [111, 240, 176][c] : s.halo?.[j] && on ? p * .35 + [225, 236, 255][c] * .65 : on ? p * .62 : p * .16; } d[j * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0); for (const c of s.creases || []) { x.strokeStyle = '#ffcf7a'; x.lineWidth = 2; x.setLineDash(c.cut ? [3, 4] : []); x.beginPath(); c.P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }
}
const keep = () => { S.undo.push(S.surface.mask.slice()); if (S.undo.length > 20) S.undo.shift(); };
const apply = m => { S.surface.mask = m; E?.setMask(m); drawPaint(); };
function at(e) { const r = paint.getBoundingClientRect(), s = S.surface, k = Math.min(r.width / s.mw, r.height / s.mh), x = (e.clientX - r.left - (r.width - s.mw * k) / 2) / k, y = (e.clientY - r.top - (r.height - s.mh * k) / 2) / k; return x >= 0 && y >= 0 && x < s.mw && y < s.mh ? [x | 0, y | 0] : null; }
const all = () => { const s = S.surface, m = new Uint8Array(s.mw * s.mh); for (let j = 0; j < m.length; j++) m[j] = s.surf[j * 4 + 2] ? 255 : 0; return m; };
const isAll = () => { const a = all(), m = S.surface.mask; for (let j = 0; j < m.length; j += 11) if (a[j] !== m[j]) return false; return true; };
let brushing = false;
function dab(p) { const s = S.surface, r = 9, v = S.tool === 'add' ? 255 : 0; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const X = p[0] + x, Y = p[1] + y; if (x * x + y * y <= r * r && X >= 0 && Y >= 0 && X < s.mw && Y < s.mh) s.mask[Y * s.mw + X] = v; } drawPaint(); }
paint.onpointerdown = e => {
  const p = at(e); if (!p || !S.surface) return; keep();
  if (S.tool === 'halo') { S.undo.pop(); const s = S.surface, m = growRegion(s, p[0], p[1], 1); const had = s.halo[p[1] * s.mw + p[0]]; if (!S.haloed) { S.haloed = true; s.halo = new Uint8Array(m.length); } for (let j = 0; j < m.length; j++) if (m[j]) s.halo[j] = had ? 0 : 255; s.picked = true; E.setHalo(s.halo); drawPaint(); }
  else if (S.tool === 'tap') { const start = isAll(), g = growRegion(S.surface, p[0], p[1]); const m = start ? new Uint8Array(g.length) : S.surface.mask.slice(); const off = !start && m[p[1] * S.surface.mw + p[0]] > 127; for (let j = 0; j < g.length; j++) if (g[j]) m[j] = off ? 0 : 255; apply(m); render(); }
  else { brushing = true; paint.setPointerCapture(e.pointerId); dab(p); }
};
paint.onpointermove = e => { if (brushing) { const p = at(e); if (p) dab(p); } };
paint.onpointerup = paint.onpointercancel = () => { if (brushing) { brushing = false; apply(S.surface.mask); render(); } };

// ---- look. Scenes are layers of light: tap to add, tap again to take away.
function layer(i, v) { const L = { ...look.layers }; if (v > 0) L[i] = v; else delete L[i]; const top = () => $(`[data-scene="${i}"]`)?.getBoundingClientRect().top || 0, y = top(); set({ layers: L }); render(); card.scrollTop += top() - y; }   // the tapped button stays under the finger
function set(o) { Object.assign(look, o); store.set('look3', look); E?.set(o); }
$('#file').onchange = e => {
  const f = e.target.files[0]; if (!f) return; if (videoEl) URL.revokeObjectURL(videoEl.src);
  videoEl = document.createElement('video'); Object.assign(videoEl, { src: URL.createObjectURL(f), loop: true, muted: true, playsInline: true }); videoEl.play().catch(() => {}); E?.setVideo(videoEl); layer(6, look.layers[6] || 1); e.target.value = '';
};
let wake; async function awake() { try { wake = wake && !wake.released ? wake : await navigator.wakeLock?.request('screen'); } catch { /* fine */ } }

// ---- steps
const PATH = { real: ['place', 'light', 'eye', 'scan', 'shape'], demo: ['place', 'scan', 'shape'], bare: ['place'] }, NAMES = { place: 'Place', light: 'Light', eye: 'Camera', scan: 'Scan', shape: 'Shape', flow: 'Scenes', stars: 'Sky', music: 'Music', play: 'Games' };
const steps = () => [...(PATH[S.kind] || ['place']), ...(S.kind ? S.mode === 'exhibit' ? ['flow', 'music'] : S.mode === 'stars' ? ['stars', 'music'] : ['play'] : [])];
const open = id => id === 'place' || (id === 'shape' || id === 'flow' ? !!S.surface && !!E : id === 'play' ? !!S.surface : id === 'stars' || id === 'music' ? !!E && (!!S.surface || S.kind === 'bare' || S.noscan) : id === 'scan' ? !!E : !S.pretend);
function go(step) {
  if (!lights) lamp(true);
  if (step !== 'play') shutGames(); S.step = step; S.msg = step === 'flow' ? S.msg : ''; body.classList.remove('bare'); if ((step !== 'flow' && step !== 'music' && step !== 'stars') || (ear.kind === 'ambit' && S.mode !== 'stars')) ear.stop();
  if (step === 'hello') { closeLight(); stream?.getTracks().forEach(t => t.stop()); stream = null; dropRoom(); E = null; S.surface = null; S.kind = ''; S.noscan = false; background(); }
  if (step === 'place') { if (S.kind === 'demo' || S.kind === 'bare' || S.kind === 'last' || (!E && !room)) { dropRoom(); E = null; S.surface = null; S.kind = ''; S.pretend = false; background(); } else if (!E) preview(S.mode); }
  if (step === 'eye') { E?.pattern({ kind: 'aim' }); if (!stream) openCam(); }
  if (step === 'scan') { E?.pattern({ kind: 'aim' }); if (!S.pretend && !stream) return openCam(); }
  if (step === 'play') { lay(false); return openGames(); }
  if (S.pretend && E && step !== 'stars' && step !== 'music' && E.canvas.width > 1280) Object.assign(E.canvas, { width: 1280, height: 720 });
  if (step === 'shape' || step === 'flow' || (step === 'music' && S.mode !== 'stars')) lay(false); if (step === 'shape' || step === 'flow') E?.play(); if (step === 'stars' && E?.mode !== 'sky') openSky(); if (step === 'music') { if (S.mode === 'stars') { if (E?.mode !== 'sky') openSky(); } else E?.play(); } if (['flow', 'music', 'stars'].includes(step)) awake();
  if (!phone && !touch && ['flow', 'music', 'stars', 'play'].includes(step)) setTimeout(() => E?.prepare(), 4000);   // what the other scenes need, while there is time
  render(); history.replaceState(null, '', step === 'hello' ? location.pathname : '#' + S.mode); if (!phone && ['flow', 'stars'].includes(step) && Date.now() - store.get('phones', 0) < 30 * 864e5) remote.open();   // a phone that has been here before finds its own way back
}
// choose from the menu, or switch while a surface is already lit
function pick(m) { S.mode = m; store.set('mode', m); const to = MODES[m].step; if (S.step === 'hello' || S.step === 'place') return go('place'); if (S.kind === 'bare' && m !== 'stars') return go('place'); if (open(to)) return go(to); if (S.kind === 'real' && S.noscan && !S.surface) return go(m === 'stars' ? 'light' : 'eye'); render(); }

// ---- the game takes over the screen, and lights the wall if there is a real one
let game = null;
async function dance(id) {
  const surface = S.surface; if (!surface || game) return; shutGames(); ear.stop(); game = { close() {} }; body.classList.add('playing'); const host = document.createElement('div'); host.id = 'game'; document.body.append(host); if (room) room.e.stop(); bare?.stop(); const calm = on => { for (const e of [E, room?.e, bare]) if (e) e.gl.hush = on; }; calm(true);
  const { Sound } = await import('../game/sound.js'), wallE = !S.pretend && E && S.kind === 'real' ? E : null, sp = SPACES.find(q => q.id === S.set); let snd = null, wall = null; const laser = wallE ? null : laserOver();
  const hand = on => { try { win?.document.body.classList.toggle('play', on); } catch { /* the window has gone */ } }, leave = (to = 'play') => { calm(false); hand(false); game?.close?.(); game = null; pad.R2 = pad.L2 = null; host.remove(); laser?.remove(); body.classList.remove('playing'); if (wallE) { wallE.setVideo(videoEl); Object.assign(wallE.s, look); wallE.snap(); } room?.e.start(touch ? 40 : 60); bare?.start(60); go(to); };
  if (!document.querySelector('link[data-game]')) await new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'game/game.css'; l.dataset.game = 1; l.onload = l.onerror = ok; document.head.append(l); }); let Play; try { ({ Play } = await import('../game/play.js')); } catch (x) { console.warn(x); leave(); S.msg = 'The game did not load. Check the connection and try again.'; return render(); }
  const start = seed => {
    snd = new Sound({ score: store.get('score', 'chamber'), seed, volume: store.get('volume', .9) }); snd.unlock(); if (wallE) { wall = asVideo(Object.assign(document.createElement('canvas'), { width: 1600, height: 900 })); wallE.setVideo(wall); Object.assign(wallE.s, look, { layers: { 6: 1 } }); wallE.snap(); wallE.play(); hand(true); }
    game = new Play(host, { surface, place: S.kind === 'demo' ? sp?.name : 'Your wall', seed, sound: snd, wall, pad, phones: phone ? null : () => remote, quality: touch || phone ? .7 : 1, exit: () => leave(), again: w => { if (w === 'place') return leave('place'); game.close(); host.innerHTML = ''; start(1 + Math.floor(Math.random() * 9999)); } }); game.onmusic = q => store.set('score', q); game.ready.then(rouse); window.P = game;
  };
  start(id || 1 + Math.floor(Math.random() * 9999)); awake();
}
// ---- the games that are played in light on the wall itself, and the menu of all of them that hangs there
let arcade = null, tellAt = 0; const wallHand = on => { try { const c = win?.document.body.classList; c?.toggle('play', on); c?.toggle('fly', on); } catch { /* the window has gone */ } };
// the last wall that was scanned, laid flat on this screen
function openFlat() { closeLight(); dropRoom(); S.pretend = false; const c = fresh(), s = S.surface; c.width = touch || phone ? 1280 : 1600; c.height = Math.round(c.width / s.aspect); E = bare = new Engine(c, { simW: 240, state: { ...look } }); E.setSurface(s); E.ident = true; E.start(60); wire(E); }
function openGames() { if (!E || !S.surface) return go('place'); if (arcade) return render(); try { arcade = new Arcade(E, S.surface, { pad, photo: E.ident ? .10 : 0, best: store.get('kessler', 0), bests: { carom: store.get('carom', 0) }, remote: phone ? null : remote, gentle: store.get('gentle', false) }); } catch (e) { console.warn(e); S.msg = 'The games did not start here.'; return render(); } if (S.pretend && !touch && !phone) Object.assign(E.canvas, { width: 1920, height: 1080 }); if (!phone) remote.open(); arcade.onpick = g => g.id === 'carom' ? table() : g.wall ? flyGame() : dance(); arcade.onbest = v => store.set(arcade.C ? 'carom' : 'kessler', v); arcade.onchange = tellGame; wallHand(!S.pretend && !!win); rouse(); awake(); render(); }
function shutGames() { if (!arcade) return; const a = arcade; arcade = null; a.close(); wallHand(false); body.classList.remove('flying'); if (E) { Object.assign(E.s, look); E.set({ layers: { ...look.layers } }); E.snap(); } }
async function flyGame() { const a = arcade; if (!a || a.mode !== 'menu') return; const { Noise } = await import('../kessler/sound.js'); if (a !== arcade || a.mode !== 'menu') return; const n = new Noise({ score: store.get('kscore', 'ascent'), seed: 1 + Math.floor(Math.random() * 9999), volume: store.get('volume', .9), music: .62 }); n.unlock(); document.activeElement?.blur?.(); a.fly(n); render(); }
// the pinball
async function table() { const a = arcade; if (!a?.calm || a.dealing) return; const { Chimes } = await import('../carom/sound.js'); if (a !== arcade || !a.calm || a.dealing) return; const n = new Chimes({ score: store.get('kscore', 'ascent'), seed: 1 + Math.floor(Math.random() * 9999), volume: store.get('volume', .9), music: .46 }); n.unlock(); document.activeElement?.blur?.(); const ok = await a.table(n); if (!ok) n.s('scene', 'off'); if (ok === false) S.msg = /lit/.test(a.sorry?.why) ? 'Not enough lit wall for pinball. Move the projector back a little, or turn the camera so that the light fills more of its picture, and scan again.' : `${a.sorry?.why || 'Pinball did not start'}. Check the connection and try again.`; render(); }
// what the card says, kept up with the game without drawing the card anew
let toldAs = ''; function tellGame() {
  const a = arcade; if (!a || S.step !== 'play') return; const W = a.W, fight = !a.calm && a.fight && !a.paused; if (S.kind !== 'real') { const was = body.classList.contains('bare'); if (fight !== was && a.wasFight !== fight) body.classList.toggle('bare', fight); } a.wasFight = fight;
  const as = [a.mode, a.dealing, a.focus, a.rule, remote.state, remote.code, remote.count, a.paused, W.state === 'over', [...a.players.seats.values()].map(s => s.slot + s.kind).join()].join('|'); if (as !== toldAs) { toldAs = as; return render(); } const e = $('#flysay'), t = flySay(); if (e && e.textContent !== t) e.textContent = t;
}
const caromSay = () => { const a = arcade, W = a.W, m = W.me, who = ['Green', 'Amber', 'Blue', 'Pink'][W.now % 4], pts = v => Math.round(v).toLocaleString(); return a.paused ? 'Paused. Click the wall, or press P, to go on.' : W.state === 'idle' ? (W.men.size ? 'Press again to start. Anybody else can join first.' : touch ? 'Touch the wall, left or right, and you are in.' : `Press ${remote.count ? 'the phone, ' : ''}${pad.live ? 'L1 or R1, ' : ''}an arrow key or a mouse button on the wall, and you are in.`) : W.state === 'over' ? (W.rule === 'versus' && W.men.size > 1 ? [...W.men.values()].sort((p, q) => q.score - p.score).map(q => `${['Green', 'Amber', 'Blue', 'Pink'][q.slot % 4]} ${pts(q.score)}`).join(', ') + '. Press to play again.' : `${pts(m.score)} points. ${a.C.record ? 'Your best yet.' : `Your best is ${pts(a.best)}.`} Press to play again.`) : W.state === 'deal' ? 'Everything was alight, so the wall is dealt again.' : `${W.rule === 'versus' && W.men.size > 1 ? who + ', ball ' : 'Ball '}${Math.max(1, 4 - Math.min(3, m.left))}. ${W.list.filter(t => t.done).length} of ${W.list.length} things finished.`; };
const flySay = () => { const a = arcade; if (a.C) return caromSay(); const W = a.W, n = W.ships.length; return a.paused ? 'Paused. Click the wall, or press P, to go on.' : W.state === 'lobby' ? (n ? 'Fly into the ring on the wall to begin.' : touch ? 'Touch the wall, and you are in.' : `Press ${remote.count ? 'the phone, ' : ''}a key${pad.live ? ', a button on the controller,' : ''} or click the wall, and you are in.`) : W.state === 'gift' ? 'Pick a crystal: fly onto it and stay a moment.' : W.state === 'over' ? (W.mode === 'versus' ? 'That was five. Fire to fly again.' : `${W.score.toLocaleString()} points, wave ${W.wave}. ${a.record ? 'Your best yet.' : `Your best is ${a.best.toLocaleString()}.`} Fire to fly again.`) : W.mode === 'versus' ? `Round ${W.roundN || 1}. First to five.` : `Wave ${W.wave}, ${W.name}. ${W.score.toLocaleString()} points.`; };
const KINDS_ = { pad: 'Controller', desk: 'Mouse and keys', phone: 'Phone', bot: 'Wingman' }, SEATS = ['#59ffb7', '#ff8033', '#8c9eff', '#ff66d9'];
const gameCard = () => { const a = arcade; if (!a) return h('Pick a game', '<p>One moment.</p>'); if (a.C) return caromCard(); if (a.mode === 'menu') return h('Pick a game', `<p>${a.dealing ? 'Laying the table.' : S.pretend || S.kind === 'last' ? 'They hang on the wall, too. Point at one there.' : 'They hang on your wall. Point at one there, or choose here.'}</p>`, `<div class="games">${GAMES.map((g, i) => `<button data-game="${i}" ${i === a.focus ? 'aria-current="true"' : ''}><img src="${g.img}" alt="" width="320" height="200"><b>${g.name}</b><span>${g.line}</span></button>`).join('')}</div>`, phoneBox('Point with your phone'));
  const seats = [...a.players.seats.values()], bots = seats.filter(s => s.kind === 'bot').length; return h('Kessler', `<p id="flysay" role="status">${flySay()}</p>`,
    `<div class="seats">${SEATS.map((c, i) => { const s = seats.find(q => q.slot === i); return `<span style="--c:${c}" class="${s ? 'on' : ''}">${s ? KINDS_[s.kind] : 'Free'}</span>`; }).join('')}</div>`,
    phoneBox('Fly with a phone', true),
    `<div class="scenes"><button data-rule="together" aria-pressed="${a.rule === 'together'}">Together</button><button data-rule="versus" aria-pressed="${a.rule === 'versus'}">Against each other</button></div>`,
    `<div class="step"><span>Wingmen</span><button data-bots="-1" aria-label="One wingman fewer" ${bots ? '' : 'disabled'}>−</button><output>${bots}</output><button data-bots="1" aria-label="One wingman more" ${seats.length < 4 ? '' : 'disabled'}>+</button></div>`,
    `<label class="ck"><input type="checkbox" id="gentle" ${a.gentle ? 'checked' : ''}>Gentle: five shields, and slower stones</label>`,
    `<details class="mc" ${S.howFly ? 'open' : ''}><summary>How to fly</summary>${HOWFLY()}</details>`,
    `<h3>Music</h3><div class="scenes three">${[...SCORES, { id: 'none', name: 'None' }].map(q => `<button data-kscore="${q.id}" aria-pressed="${a.sound?.id === q.id}">${q.name}</button>`).join('')}</div>`,
    `<div class="row">${a.W.state === 'lobby' || a.W.state === 'over' ? '' : `<button class="go" data-a="pauseit">${a.paused ? 'Go on' : 'Pause'}</button>`}<button class="alt" data-a="mute">${a.sound?.on === false ? 'Sound on' : 'Mute'}</button><button class="alt" data-a="othergames">Other games</button></div>`); };
const caromCard = () => { const a = arcade, seats = [...a.players.seats.values()], bots = seats.filter(s => s.kind === 'bot').length, k = c => pad.sign(c), side = i => { const W = a.W, q = W.role(i); return W.men.size < 2 ? '' : q === 'left' ? ', left' : q === 'right' ? ', right' : ''; }; return h('Carom', `<p id="flysay" role="status">${flySay()}</p>`,
    `<div class="seats">${SEATS.map((c, i) => { const s = seats.find(q => q.slot === i); return `<span style="--c:${c}" class="${s ? 'on' : ''}">${s ? (s.kind === 'bot' ? 'Machine' : KINDS_[s.kind]) + side(i) : 'Free'}</span>`; }).join('')}</div>`, phoneBox('Play with a phone', true),
    `<div class="scenes"><button data-rule="together" aria-pressed="${a.rule === 'together'}">A flipper each</button><button data-rule="versus" aria-pressed="${a.rule === 'versus'}">Take turns</button></div>`,
    `<div class="step"><span>Machine players</span><button data-bots="-1" aria-label="One machine player fewer" ${bots ? '' : 'disabled'}>−</button><output>${bots}</output><button data-bots="1" aria-label="One machine player more" ${seats.length < 4 ? '' : 'disabled'}>+</button></div>`,
    `<label class="ck"><input type="checkbox" id="gentle" ${a.gentle ? 'checked' : ''}>Gentle: longer flippers, and a slower ball</label>`,
    `<details class="mc" ${S.howFly ? 'open' : ''}><summary>How to play</summary><p class="small">Every real thing on the wall wears a string of bulbs. Hit it, and the ones near the ball come on. When half of them burn, the next good hit takes the ball for a ride right round it, and that lights the rest. Finish a thing and its paint runs out over the wall. Finish two and you get a second ball. Finish them all and the wall is dealt again.</p><table class="how"><tr><th></th><th>Controller</th><th>Keys and mouse</th></tr>${[['Left flipper', `${k('l1')} or ${k('l2')}`, '←, A, or left button'], ['Right flipper', `${k('r1')}, ${k('r2')} or ${k('cross')}`, '→, D, or right button'], ['Shove', 'Flick the left stick', 'Space'], ['Pause', k('options'), 'P']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table><p class="small">Roll over C, A, R, O, M to raise what everything is worth. Where two walls meet, each time the ball crosses the corner it lights a rung, and a full ladder saves your next ball. Shove too often and the machine tilts. On a touch screen, touch the side of the flipper you want. On a phone each half of the glass is a flipper, and if you give the phone itself a push, the table feels it.</p></details>`,
    `<h3>Music</h3><div class="scenes three">${[...SCORES, { id: 'none', name: 'None' }].map(q => `<button data-kscore="${q.id}" aria-pressed="${a.sound?.id === q.id}">${q.name}</button>`).join('')}</div>`,
    `<div class="row">${a.lobby || a.over ? '' : `<button class="go" data-a="pauseit">${a.paused ? 'Go on' : 'Pause'}</button>`}<button class="alt" data-a="redeal">Another table</button><button class="alt" data-a="mute">${a.sound?.on === false ? 'Sound on' : 'Mute'}</button><button class="alt" data-a="othergames">Other games</button></div>`); };
const HOWFLY = () => { const k = c => pad.sign(c); return `<p class="small">Shoot stones until nothing is left. Shots bounce off whatever really stands on the wall. Stones that fall apart leave crystals: a full ring of them is a nova. Sit beside a friend who is down, and they come back.</p><table class="how"><tr><th></th><th>Controller</th><th>Mouse and keys</th></tr>${[['Fly', 'Left stick', 'W A S D'], ['Aim and fire', 'Right stick', 'Mouse, left button'], ['Dash, through anything', `${k('r1')} or ${k('circle')}`, 'Space'], ['Throw a line', `Hold ${k('l2')}`, 'Hold right button'], ['Nova', `${k('triangle')} or ${k('square')}`, 'E'], ['Pause', k('options'), 'P']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table><p class="small">A line to a ledge swings you round it. A line to a stone drags it, and it hits hard. With only a mouse or a finger, the ship flies where you point and shoots by itself: click to dash, hold for the nova. A phone does the same: aim it at the wall and your ship follows its light.</p>`; };
const h = (t, ...lines) => `<h1>${t}</h1>${lines.join('')}`;
const when = d => new Date(d).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });
// the set-up guide, open at the step you are on, in a window of its own so this one stays in front
const how = (t = 'Show me how') => `<button class="link" data-a="guide">${t}</button>`;
const cap = t => t[0].toUpperCase() + t.slice(1), corner = s => { const R = s.room || s.unfolded?.room; if (!R) return ''; const on = !!s.flatOf; return `<label class="ck fold"><input type="checkbox" id="fold" ${on ? 'checked' : ''}><span><b>${cap(describe(R))} meet here.</b> ${on ? 'They are laid flat below, like an opened box, so light runs round the corner instead of bending in it. The bright line is where they meet.' : 'Treated as one picture, as the camera sees it.'}</span></label>`; };
const VIEW = {
  hello: () => '', play: () => gameCard(),
  place: () => h(MODES[S.mode].where, `<div class="own"><button data-a="mine"><b>${S.mode === 'stars' ? 'My own ceiling or wall' : 'My own wall'}</b><span>${touch ? 'Needs a computer with Chrome, a camera and a projector' : 'With a projector, a camera and a dark room'}</span></button>${S.mode === 'play' && S.last ? `<button data-a="mylast"><b>The wall I scanned</b><span>${when(S.last.when)}. Plays on this screen</span></button>` : ''}${S.mode === 'stars' ? `<button data-a="bare"><b>This whole screen</b><span>No scan. Mirror it to a projector for a plain ceiling</span></button>` : ''}</div>${how('First time? Follow the set-up guide')}`,
    `<h3>Or try a room</h3><div class="spaces">${[...SPACES].filter(x => x.not !== S.mode).sort((a, b) => S.mode === 'stars' ? (b.up ? 1 : 0) - (a.up ? 1 : 0) : 0).map(x => `<button data-set="${x.id}"><img src="img/${x.id}.jpg" alt="" width="352" height="220" loading="lazy"><span>${x.name}</span></button>`).join('')}</div>`),
  light: () => h('Open the light', S.light ? `<div class="state ${S.light.full ? 'ok' : ''}">${S.light.full ? `Filling a ${S.light.w} × ${S.light.h} screen` : 'The window is open but not full screen'}</div>` : '',
    `<p>${S.light ? (S.light.full ? 'Leave that window alone from here on. If it moves, the scan no longer fits.' : 'Drag it onto the projector, then click it once.') : `Connect the projector with a cable, as a separate display rather than a ${WIN ? 'copy: press the Windows key and P together, and choose Extend' : 'mirror'}. Then open the light window.`}</p>`, S.light || !slowChip() ? '' : `<p class="state">${slowChip()}</p>`,
    S.light ? '' : `<p class="small">Turn off the projector’s automatic keystone and focus, since they shift the picture later.</p>`,
    `<div class="row">${S.light ? '<button class="go" data-a="eye">Next: camera</button>' : '<button class="go" data-a="open">Open the light window</button>'}${S.light && S.mode === 'stars' ? '<button class="alt" data-a="noscan">Plain ceiling: skip the scan</button>' : ''}</div>${how()}`),
  eye: () => h('Aim the camera', `<p>Point it so the whole glowing frame is in view, from about where people will stand, at eye height. Set it a little to one side of the projector: about 1 foot for every 8 to the wall. Depth is read from that step to the side.</p>`,
    S.cams.length > 1 ? `<select id="camsel" aria-label="Camera">${S.cams.map((c, i) => `<option value="${i}" ${c.deviceId === S.camId ? 'selected' : ''}></option>`).join('')}</select>` : '',
    `<p class="small" style="margin-top:12px">${WIN ? 'A USB webcam is easier to place than a laptop. A phone can be the camera, too: the guide says how.' : MAC ? 'An iPhone near this Mac can appear in the list as a camera, and is easier to place than a laptop.' : 'A USB webcam is easier to place than a laptop.'}</p>`,
    `<div class="row"><button class="go" data-a="scan" ${stream ? '' : 'disabled'}>Next: scan</button>${stream ? '' : '<button class="alt" data-a="cam">Try the camera again</button>'}</div>${how()}`),
  scan: () => h(S.pretend ? 'Read the stone' : 'Read the shape', `<p>${S.pretend ? 'This is how a real scan goes: a pretend projector throws stripes, and a pretend camera works out where each pixel landed.' : 'The projector shows stripes while the camera works out where every pixel lands. This screen goes black and a chime tells you it is done.'}</p>`,
    `<p class="small">A deep scan adds waves of light that place every point to a fraction of a pixel, then red, green and blue to learn the wall’s own colors. ${S.pretend ? 'It takes a little longer.' : 'It takes about 40 seconds, twice as long as a quick one.'} Both flash: look away, or skip this, if flashing patterns bother you.</p>`,
    `<div class="row"><button class="go" data-a="doscan" ${E ? '' : 'disabled'}>Deep scan</button><button class="alt" data-a="quick" ${E ? '' : 'disabled'}>Quick scan</button>${!S.pretend && S.last ? '<button class="alt" data-a="last">Use the last scan</button>' : ''}</div>${S.pretend ? '' : how()}`,
    !E ? '<p class="small" style="margin-top:12px">Open the light window first.</p>' : ''),
  shape: () => { const s = S.surface, deep = s.reliefPx > (s.deep ? 1.5 : 2.2 * s.cell); return h('Pick what glows', `<div class="state ${s.coverage > .1 ? 'ok' : ''}">${Math.round(s.coverage * 100)}% of the view mapped, ${deep ? 'with clear depth' : 'mostly flat'}${s.deep ? ', every point to a fraction of a pixel' : ''}</div>${corner(s)}`,
    `<p>${S.tool === 'tap' ? 'Tap an object to light only that. Tap more to add them.' : S.tool === 'halo' ? 'The bright part gets the halo in Vespers. Tap something else to move it there.' : S.tool === 'add' ? 'Paint where light should go.' : 'Rub out where light should not go.'}</p>`,
    `<div class="scenes" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[['tap', 'Tap'], ['add', 'Paint'], ['rub', 'Erase'], ['halo', 'Halo']].map(([k, n]) => `<button data-tool="${k}" aria-pressed="${S.tool === k}">${n}</button>`).join('')}</div>`,
    `<div class="row"><button class="go" data-a="next">${{ exhibit: 'Let it flow', play: 'Dance here', stars: 'Open the sky' }[S.mode]}</button><button class="alt" data-a="everything">Everything</button>${S.undo.length ? '<button class="alt" data-a="undo">Undo</button>' : ''}</div>`); },
  flow: () => { const L = lit(), one = L.length === 1; return h(!L.length ? 'Dark' : L.length < 3 ? L.map(nameOf).join(' + ') : `${L.length} layers of light`,
    `${dimmed()}<p>${!L.length ? 'Tap a scene to light it.' : one ? noteOf(L[0]) + ' Tap others to add them on top.' : 'They add up as light. Tap a scene again to take it away.'}</p>${L.length ? STIR() : ''}${phoneBox()}${has(SHOWS) ? `<div class="row burst"><button class="go" data-a="burst">Set it off</button></div><p class="small after">It also breaks loose by itself, and on the music’s big moments. Press and hold on the wall to set off one spot.${pad.live ? ` ${pad.sign('square')} does it too.` : ''}</p>` : ''}`,
    L.length > 1 ? `<div id="mix">${L.map(layerRow).join('')}</div>` : '',
    `<div class="sets" role="group" aria-label="Kind of scene">${SETS.map(([n, k], i) => `<button data-shelf="${i}" class="${has(k) ? 'lit' : ''}${!i && !store.get('spectacle', false) && shelf() ? ' fresh' : ''}" aria-pressed="${shelf() === i}">${n}</button>`).join('')}</div>${shelf() === SKYSHELF ? cloudShelf() : `<div class="scenes">${SETS[shelf()][1].map(sceneBtn).join('')}</div>`}`,
    `<div class="pals">${Object.entries(PALETTES).map(([n, c]) => `<button data-pal="${n}" aria-label="${n}" title="${n}" aria-pressed="${look.palette === n}" style="background:linear-gradient(100deg,${c.map((v, i) => `${v} ${i * 20}% ${i * 20 + 20}%`).join(',')})"></button>`).join('')}</div>`,
    slider('speed', 'Pace', .1, 3, .05), has([0, 1, 2, 3, 4, CLOUDS], FIGURES, BUILDS) ? slider('hush', 'Darkness', 0, 1, .05) : '', has(FRACTALS) ? slider('glow', 'Fractal glow', .2, 2, .05) : '', has(SHOWS) ? slider('every', 'Seconds between', 12, 120, 2) : '', has([RING]) ? `<label class="ck"><input type="checkbox" data-k="ring" data-src="look" ${look.ring !== false ? 'checked' : ''}>Marbles ring where they land</label>` : '', `<label class="ck"><input type="checkbox" data-k="drift" data-src="look" ${look.drift ? 'checked' : ''}>Drift: swap a layer now and then</label>`, `<div class="row"><button class="go" data-a="music">${ear.kind === 'off' ? 'Next: music' : 'Music: ' + EARS[ear.kind]}</button></div>`); },
  stars: () => { const d = new Date((E?.sky?.clock ?? Date.now()) - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16); return h(`The sky over ${sky.place}`, dimmed(), `<p id="skysay" aria-live="off">${skyLine()}</p>`, `<p class="small">Point at a star and it tells you its name. Press, flick and let go for a shooting star.</p>${phoneBox()}`,
    `<div class="pair"><button class="${sky.exact ? 'alt' : 'go'}" data-a="locate">Use my location</button><form id="where"><input id="city" list="cities" autocomplete="off" aria-label="City or coordinates" placeholder="City, or 42.37, -71.18"></form></div>`,
    `<h3>When</h3><div class="scenes four"><button data-when="now" aria-pressed="${sky.when === null && sky.rate === 1}">Now</button><button data-when="tonight" aria-pressed="${!!S.night && sky.when !== null}">Tonight</button><input type="datetime-local" id="moment" value="${d}" aria-label="Date and time" class="wide"></div><div class="scenes four">${RATES.map(([r, n]) => `<button data-rate="${r}" aria-pressed="${sky.rate === r}">${n}</button>`).join('')}</div>`,
    `<h3>Where the light lands</h3><div class="dialrow"><div id="dial" role="slider" tabindex="0" aria-label="${sky.up ? 'Direction the top of the picture points' : 'Direction the wall is in'}" aria-valuemin="0" aria-valuemax="359" aria-valuenow="${Math.round(turned())}" aria-valuetext="${bearing(turned())}"><div>${['N', 'E', 'S', 'W'].map(c => `<i><b>${c}</b></i>`).join('')}</div></div><div><div class="scenes"><button data-up="1" aria-pressed="${sky.up}">Ceiling</button><button data-up="0" aria-pressed="${!sky.up}">Wall</button></div><p class="small" id="facing">${facing()}</p>${touch ? '<button class="link" data-a="compass">Use this phone’s compass</button>' : ''}</div></div>`,
    `<h3>How much sky</h3><div class="scenes three"><button data-fov="life" aria-pressed="${sky.life}">Life size</button><button data-fov="wide" aria-pressed="${!sky.life && sky.fov <= 130}">Wide</button><button data-fov="all" aria-pressed="${!sky.life && sky.fov > 130}">All of it</button></div>`,
    `<div class="cks">${[['lines', 'Constellations'], ['names', 'Names'], ['trails', 'Star trails'], ['meteors', 'Shooting stars'], ['moon', 'Moon'], ['sats', 'Satellites']].map(([k, n]) => `<label class="ck"><input type="checkbox" data-sky="${k}" ${sky[k] ? 'checked' : ''}>${n}</label>`).join('')}</div>`,
    skySlide('limit', 'Darkness', 3.2, 7.4, .1), flat() ? '' : skySlide('stone', 'Stone', 0, 1, .02), sky.up || sky.life ? '' : skySlide('fov', 'Width', 30, 200, 1), sky.up ? '' : skySlide('tilt', 'Look up', 0, 85, 1),
    `<div class="row"><button class="go" data-a="music">${ear.kind === 'off' ? 'Next: music' : 'Music: ' + earName(ear.kind)}</button><button class="alt" data-a="bare_">Hide this</button></div>`); },
  music: () => { if (S.mode === 'stars') return skyMusic(); const k = ear.kind, sc = SCORES.find(q => q.id === k);
    return h('Give it something to hear', `<p>${S.tuning ? 'Tuning up.' : sc ? by(sc) : HEARD[k] || 'Beats make snakes swell, feet land and flowers open. In silence they move to a slow breath of their own.'}</p>`,
    k === 'ascent' && !S.tuning ? journey() : '',
    `<h3>Made as it plays</h3><div class="scenes three">${SCORES.map(q => earBtn(q.id, q.name)).join('')}</div><h3>Or listen to</h3>${rooms()}`, under()); },
};
const EARS = { mic: 'Room microphone', song: 'A song', tab: 'A Chrome tab', code: 'Code Red', off: 'Silence' }, earName = k => k === 'ambit' ? (mix.alone ? CREW[mix.alone].name : 'Ambit') : EARS[k] || SCORES.find(q => q.id === k)?.name || 'Silence';
const HEARD = { mic: 'Listening to the room. Nothing is recorded, and the microphone goes off when you leave this step.', song: 'Playing your file.', tab: 'Listening to the tab you shared.', code: 'Ambient music from risk signals. Best with the Code Red scene, but anything can dance to it.' };
const earBtn = (q, n) => `<button data-ear="${q}" aria-pressed="${ear.kind === q}">${n}</button>`, by = sc => sc.id === 'ascent' ? `${sc.wall} Made for FlowScape.` : `${sc.wall} From ${sc.from}.`, rooms = () => `<div class="scenes">${[['code', 'Code Red'], ['mic', 'Room microphone'], ['song', 'A song'], ...(!touch && navigator.mediaDevices?.getDisplayMedia ? [['tab', 'A Chrome tab']] : [])].map(q => earBtn(...q)).join('')}</div>`;
const under = () => { const k = ear.kind; return (k === 'off' ? '' : `<div id="meter" aria-hidden="true"><i></i><i></i><i></i><b></b></div>`) + (k === 'off' || k === 'mic' || k === 'tab' ? '' : `<label class="sl"><span>Volume</span><input type="range" id="loud" min="0" max="1" step=".01" value="${ear.loud}"><output>${percent(ear.loud)}</output></label>`) + (k === 'code' ? `<label class="sl"><span>Threat</span><input type="range" id="threat" min="0" max="1" step=".01" value="${ear.m.code.threat}"><output></output></label><p class="small" id="crs"></p>` : '') + `<div class="row">${k === 'off' ? '' : '<button class="alt" data-ear="off">Silence</button>'}${k === 'song' ? `<button class="alt" data-a="pause">${ear.audio.paused ? 'Play' : 'Pause'}</button>` : ''}<button class="alt" data-a="bare_">Hide this</button></div>`; };
// under the stars, the sky itself can play: Orbitakt from the satellites, and the rest of Sam's Ambit from the stars, the weather and the satellites' names
function skyMusic() {
  const k = ear.kind, amb = k === 'ambit', sc = SCORES.find(q => q.id === k), aw = (id, n) => `<button data-amb="${id}" aria-pressed="${amb && (mix.alone === 'orbit') === (id === 'orbit')}">${n}</button>`;
  return h('Let the sky play', `<p id="mixsay">${S.tuning ? 'Tuning up.' : amb ? mixLine() : k === 'frisky' ? 'Every bright star above you is a pin on the cylinder. A line crosses the sky, and each star rings as it passes: higher in the sky, higher note.' : sc ? by(sc) : HEARD[k] || 'Orbitakt drums the satellites passing over you. Ambit adds the stars, the weather and the satellites’ names. The music box is pinned with your stars.'}</p>`,
    `<h3>Played by the sky</h3><div class="scenes three">${aw('orbit', 'Orbitakt')}${aw('all', 'Ambit')}${earBtn('frisky', 'Music box')}</div>`, amb && !S.tuning ? `${mix.html()}<p class="small" id="mixnow">${mixNow()}</p>` : k === 'ascent' && !S.tuning ? journey() : '',
    `<h3>Made as it plays</h3><div class="scenes four">${SCORES.filter(q => q.id !== 'orbit' && q.id !== 'frisky').map(q => earBtn(q.id, q.name)).join('')}</div><h3>Or</h3>${rooms()}`, amb ? under().replace(/<div id="meter".*?<\/div>/, '') : under());
}
// Ascent: where it is on its way, a button to send it up, and whether it may lead the light
const WAY = { drift: 'Drifting', stir: 'Something stirs', climb: 'Climbing', hold: 'Holding its breath', arrive: 'Arrived', glow: 'Glowing' }, PART = { drift: [0, .22], stir: [.22, .32], climb: [.32, .62], hold: [.62, .68], arrive: [.68, .88], glow: [.88, 1] };
const hill = x => { const s = (a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; return 40 - 4 * s(.18, .32) - 16 * s(.32, .62) + 17 * s(.625, .665) - 33 * s(.68, .70) + 12 * s(.72, .88) + 24 * s(.88, 1); };
const journey = () => `<svg id="way" viewBox="0 0 300 46" preserveAspectRatio="none" aria-hidden="true"><path d="M${Array.from({ length: 101 }, (_, i) => `${i * 3},${hill(i / 100).toFixed(1)}`).join('L')}"/></svg><i id="here" aria-hidden="true"></i><p id="wayname" role="status"></p><div class="row"><button class="go" data-a="rise">Climb now</button></div><label class="ck"><input type="checkbox" id="lead" ${look.follow ? 'checked' : ''}>Let it lead the light</label>`;
function tellWay() { const e = $('#wayname'); if (!e || ear.kind !== 'ascent') return; const A = ear.m.arc; if (!A) return; const [a, b] = PART[A.name], x = a + (b - a) * A.k, h = $('#here'), w = $('#way'), t = WAY[A.name]; h.style.transform = `translate(${(x * w.clientWidth).toFixed(1)}px,${(hill(x) / 46 * w.clientHeight).toFixed(1)}px)`; if (e.textContent !== t) e.textContent = t; const go_ = $('[data-a=rise]'), no = ['stir', 'climb', 'hold'].includes(A.name); if (go_.disabled !== no) go_.disabled = no; }
// It brings a light of its own. Whatever was on the wall before comes back when it stops
function lead(on) { if (S.mode !== 'exhibit') return; const own = look.layers[ASCENT] > 0 && Object.keys(look.layers).length === 1; if (on && !own) { store.set('before', look.layers); set({ layers: { [ASCENT]: 1 } }); } else if (!on && own && store.get('before', null)) { set({ layers: store.get('before', null) }); store.set('before', null); } }
ear.onquit = () => lead(false);
const mixLine = () => { const s = ear.score?.say?.(), a = mix.alone; return a === 'orbit' ? (s?.starry ? 'No satellites are known for that night, so the stars drum instead, struck by the beam.' : 'A beam sweeps your sky, and the satellites high overhead drum as it strikes them.') : a === 'motif' ? (s?.starry ? 'No satellites are known for that night, so it sings the names of the stars.' : 'Satellites are named as they climb overhead, and each name has its own tune.') : a === 'bell' ? 'The weather outside sets the drone and the key. Seven constellations are its bells.' : a === 'aether' ? 'The brightest stars sing, each with a phrase of its own that keeps coming round.' : (s?.starry ? 'No satellites are known for that night, so the stars drum as well as sing, and theirs are the names in the tune.' : 'Satellites drum, stars sing, the weather hums and passing names carry the tune.') + ' Drag the puck to lean the mix, or tap one to hear it alone.'; };
const mixNow = () => { const s = ear.score?.say?.(); if (!s?.bpm) return ''; return `${s.weather[0].toUpperCase() + s.weather.slice(1)}${s.live ? '' : ', simulated'}: ${s.key}, ${s.bpm} beats a minute.${s.starry ? '' : ` ${s.up.toLocaleString()} satellites up${s.real ? '' : ', simulated until CelesTrak answers'}.`}`; };
function tellMix() { if (S.step !== 'music' || ear.kind !== 'ambit' || S.tuning) return; const put = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; }; put('#mixsay', mixLine()); put('#mixnow', mixNow()); document.querySelectorAll('[data-amb]').forEach(b => b.setAttribute('aria-pressed', (mix.alone === 'orbit') === (b.dataset.amb === 'orbit'))); }
const bearing = a => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(a / 45) % 8], facing = () => sky.up ? `The top of the picture points ${bearing(sky.faceUp)}. Turn it until the N on the ceiling points north.` : `You look ${bearing(sky.face)} when you face this wall.`;
const skySlide = (k, n, a, b, st) => `<label class="sl"><span>${n}</span><input type="range" id="sky-${k}" data-skyk="${k}" min="${a}" max="${b}" step="${st}" value="${sky[k]}"><output>${skyOut(k)}</output></label>`, skyOut = k => ({ limit: v => v < 4.4 ? 'City' : v < 5.8 ? 'Town' : v < 6.7 ? 'Country' : 'Desert', stone: v => v < .08 ? 'Clear' : v > .85 ? 'Gaps' : Math.round(v * 100) + '%', fov: v => Math.round(v) + '°', tilt: v => Math.round(v) + '°' })[k](sky[k]);
const layerRow = i => `<div class="lay"><label class="sl"><span>${nameOf(i)}</span><input type="range" id="lay-${i}" data-layer="${i}" min=".05" max="1" step=".05" value="${look.layers[i]}" aria-label="${nameOf(i)} level"></label><button data-only="${i}" aria-label="Only ${nameOf(i)}">Only</button></div>`;
// ---- Matt's clouds: a shelf of their own, filled from his page the first time it is opened
const clouds = new Clouds(), sky1 = () => clouds.find(look.cloud.id), nameOf = i => i === CLOUDS ? sky1()?.name || 'Mega-Clouds' : SCENES[i].name, noteOf = i => i === CLOUDS && sky1()?.desc || SCENES[i].note + '.';
const fetchClouds = () => clouds.state === 'off' || clouds.state === 'failed' ? clouds.open().then(() => { if (!sky1()) set({ cloud: { ...look.cloud, id: clouds.scenes[0].id, p: {} } }); if (S.step === 'flow') render(); }, e => { console.warn('Mega-Clouds:', e.message); if (S.step === 'flow') render(); }) : null;
clouds.onshot = id => { const c = card.querySelector(`[data-cloud="${CSS.escape(id)}"] canvas`), b = clouds.shots.get(id); if (c && b) c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); };
clouds.onfail = id => { S.msg = `${clouds.find(id)?.name || 'That cloud'} wouldn’t start here. Try another.`; if (S.step === 'flow') render(); };
const setCloud = id => { set({ cloud: { ...look.cloud, id, p: {} }, ...(look.layers[CLOUDS] > 0 ? {} : { layers: { ...look.layers, [CLOUDS]: 1 } }) }); };
// next one along, or any other from the same shelf
function cloudy(by, any) { const L = clouds.scenes.filter(q => !any || q.kind === sky1()?.kind), i = L.findIndex(q => q.id === look.cloud.id); if (L.length < 2) return; setCloud(L[any ? (i + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length : (i + by + L.length) % L.length].id); S.kindOf = sky1()?.kind; if (S.step === 'flow') render(); }
const cloudSlide = (k, n) => { const v = k === 'wrap' ? look.cloud.wrap : look.cloud.p[k] ?? sky1()?.p[k] ?? .5; return `<label class="sl"><span>${n}</span><input type="range" id="cloud-${k}" data-ck="${k}" min="0" max="1" step=".01" value="${v}"><output>${Math.round(v * 100)}</output></label>`; };
function cloudShelf() {
  if (clouds.state === 'off') setTimeout(fetchClouds);
  if (clouds.state === 'failed') return `<p>Matt’s clouds didn’t load. They come from his own page, so check the connection.</p><div class="row"><button class="alt" data-a="clouds">Try again</button></div>`;
  if (clouds.state !== 'ready') return '<p class="small" role="status">Fetching Matt’s clouds.</p>';
  const on = look.layers[CLOUDS] > 0, kinds = [...new Map(clouds.scenes.map(q => [q.kind, q.group]))], kind = kinds.some(([k]) => k === S.kindOf) ? S.kindOf : S.kindOf = sky1()?.kind || kinds[0][0], more = sky1()?.more || [];
  return `<div class="kinds" role="group" aria-label="Kind of cloud">${kinds.map(([k, n]) => `<button data-kindof="${k}" aria-pressed="${k === kind}">${n}</button>`).join('')}</div>
    <div class="scenes three shots">${clouds.scenes.filter(q => q.kind === kind).map(q => `<button data-cloud="${q.id}" aria-pressed="${on && look.cloud.id === q.id}"><canvas width="208" height="117"></canvas><span>${q.name}</span></button>`).join('')}</div>
    ${on ? cloudSlide('wrap', 'Follow the wall') + cloudSlide('coverage', 'Cloud cover') + cloudSlide('scale', 'Size') + cloudSlide('light', 'Time of day') + (more.length ? `<details class="mc" ${S.moreCloud ? 'open' : ''}><summary>More for this one</summary>${cloudSlide('wind', 'Wind')}${more.map(x => cloudSlide(x.id, x.label)).join('')}</details>` : cloudSlide('wind', 'Wind')) : ''}
    <p class="small">${clouds.scenes.length} skies from <a href="${CLOUDHOME}" target="_blank" rel="noopener">Mega-Clouds</a> by Matt Crump, live from his page.${on ? ' <button class="link" data-a="anycloud">Surprise me</button>' : ''}</p>`;
}
const SETS = [['Spectacle', SHOWS], ['Structures', BUILDS], ['Creatures', FIGURES], ['Fractals', FRACTALS], ['Washes', WASHES], ['Clouds', [CLOUDS]]], SKYSHELF = SETS.length - 1, shelf = () => S.shelf ??= Math.max(0, SETS.findIndex(([, k]) => has(k)));
const sceneBtn = i => `<button data-scene="${i}" aria-pressed="${look.layers[i] > 0}">${SCENES[i].name}</button>`;
async function hear(kind, file) {
  if (kind === 'song' && !file) return $('#song').click(); S.msg = '';
  const sc = isScore(kind); if (sc) { S.tuning = true; render(); }
  try { await ear.listen(kind, file, kind === 'ambit' ? { dome: () => E?.sky, over, puck: mix.at } : S.mode === 'stars' && kind === 'frisky' ? { sky: skyScore } : {}); } catch (e) { console.warn(e); S.msg = e.name === 'NotAllowedError' ? (kind === 'tab' ? 'Nothing was shared.' : 'The sound is blocked. Allow it from the icon in the address bar, then try again.') : e.message === 'noaudio' ? 'That share had no sound. Pick a Chrome tab and turn on “Also share tab audio”.' : 'That did not play. Try another source.'; }
  S.tuning = false; if (ear.kind === 'ascent' && look.follow) lead(true); render();
}
$('#song').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) hear('song', f); };
// phones: never leave the microphone on in the background
document.addEventListener('visibilitychange', () => { if (document.hidden && touch && ear.kind !== 'off') { const mic = ear.kind === 'mic'; ear.stop(); if (mic) S.msg = 'The microphone went off when you left.'; render(); } });
(function meter() { requestAnimationFrame(meter); if (S.step !== 'music') return; tellWay(); const el = $('#meter'), m = ear.m; if (el && ear.kind !== 'off') { ['bass', 'mid', 'high'].forEach((k, i) => { el.children[i].style.transform = `scaleX(${m[k].toFixed(3)})`; }); el.children[3].style.transform = `scale(${(.35 + .65 * m.kick).toFixed(3)})`; }
  const c = m.code, t = $('#crs'); if (c && t) { const T = `D ${MODE_NAMES[c.mode]}, ${c.dark > .6 ? 'dark' : c.dark > .4 ? 'dusky' : 'open'} harmony. Feeds are simulated, except the Doomsday Clock. ${!(look.layers[14] > 0) ? '' : c.cams?.list().length ? 'Cameras: ' + c.cams.list().slice(0, 3).map(q => q.name).join(', ') + '.' : c.camErr ? 'The cameras would not load.' : 'Finding live cameras.'}`; if (t.textContent !== T) t.textContent = T; const o = $('#threat').nextElementSibling, v = Math.round(c.threat * 100) + '%'; if (o.textContent !== v) o.textContent = v; } })();
const slider = (k, n, a, b, s, src = 'look') => { const v = (src === 'look' ? look : scanOpt)[k]; return `<label class="sl"><span>${n}</span><input type="range" id="${src}-${k}" data-k="${k}" data-src="${src}" min="${a}" max="${b}" step="${s}" value="${v}"><output>${+(+v).toFixed(3)}</output></label>`; };

// the button that had the focus gets it back after the card is redrawn, for keyboards and controllers
const mark = e => { if (!e || !card.contains(e)) return null; if (e.id) return '#' + CSS.escape(e.id); const d = Object.entries(e.dataset); return d.length ? e.tagName.toLowerCase() + d.map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${CSS.escape(v)}"]`).join('') : null; };
function render() {
  const st = S.step, home = st === 'hello'; body.dataset.step = st; body.dataset.mode = S.mode; body.dataset.kind = S.kind; body.classList.toggle('cam', !S.pretend && S.kind === 'real' && !!stream && ['eye', 'scan', 'flow', 'music'].includes(st)); body.classList.toggle('paint', st === 'shape'); body.classList.toggle('free', home || st === 'place');
  $('#menu').hidden = !home; card.hidden = home; $('#modes').hidden = home; document.querySelectorAll('#modes button').forEach(b => b.toggleAttribute('aria-current', b.dataset.mode === S.mode)); $('#shop').hidden = home || S.mode === 'play' || st === 'place';
  tellPair(); if (home) return; if ((st === 'flow' || st === 'music') && look.layers[CLOUDS] > 0) fetchClouds(); const y = card.scrollTop, act = mark(document.activeElement), list = steps(); if (!list.includes(st)) list.push(st);
  card.innerHTML = (list.length > 1 ? `<nav id="dots" aria-label="Steps">${list.map((id, i) => `<button data-step="${id}" ${id === st ? 'aria-current="step"' : ''} ${open(id) ? '' : 'disabled'} aria-label="Step ${i + 1}: ${NAMES[id]}">${NAMES[id]}</button>`).join('')}</nav>` : '') + VIEW[st]() + (S.msg ? `<p class="small say" role="status"></p>` : ''); if (S.msg) card.querySelector('.say').textContent = S.msg; card.scrollTop = y; if (act) card.querySelector(act)?.focus?.({ preventScroll: true });
  const sel = $('#camsel'); if (sel) { [...sel.options].forEach((o, i) => { o.textContent = S.cams[i].label || `Camera ${i + 1}`; }); sel.onchange = () => openCam(S.cams[sel.value].deviceId); }
  if (st === 'flow' && shelf() === SKYSHELF) { for (const b of card.querySelectorAll('[data-cloud]')) { const p = clouds.shot(b.dataset.cloud); if (p) clouds.onshot(b.dataset.cloud); } const k = card.querySelector('.kinds [aria-pressed=true]'); if (k) k.parentNode.scrollLeft = k.offsetLeft - k.parentNode.clientWidth / 2 + k.offsetWidth / 2; const q = card.querySelector('details'); if (q) q.ontoggle = () => { S.moreCloud = q.open; }; }
  drawCodes(); if (st === 'play' && arcade) { const d = card.querySelector('details'); if (d) d.ontoggle = () => { S.howFly = d.open; }; }
  if (st === 'stars') dial(); if (st === 'music') mix.mount($('#ambit')); if (st === 'shape') drawPaint(); if (!$('#work').hidden) workshop();
}
// turn the dial by dragging round it, or with the arrow keys
function dial() {
  // looking up, the compass is mirrored: with north at the top, east is on the left
  const d = $('#dial'); if (!d) return; const key = sky.up ? 'faceUp' : 'face', k = sky.up ? -1 : 1, draw = a => { d.querySelectorAll('i').forEach((e, i) => { const t = k * (i * 90 - a); e.style.transform = `rotate(${t}deg)`; e.firstChild.style.transform = `rotate(${-t}deg)`; }); d.setAttribute('aria-valuenow', Math.round(a)); d.setAttribute('aria-valuetext', bearing(a)); $('#facing').textContent = facing(); }, put = a => { a = ((a % 360) + 360) % 360; setSky({ [key]: Math.round(a) }, false); draw(a); };
  let last = null, at = 0; const ang = e => { const r = d.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; }; draw(sky[key]);
  d.onpointerdown = e => { last = ang(e); at = sky[key]; d.setPointerCapture(e.pointerId); e.preventDefault(); d.focus(); }; d.onpointermove = e => { if (last === null) return; const q = ang(e), t = ((q - last + 540) % 360) - 180; last = q; at -= k * t; put(at); }; d.onpointerup = d.onpointercancel = () => { last = null; };
  d.onkeydown = e => { const q = { ArrowLeft: 5, ArrowUp: 5, ArrowRight: -5, ArrowDown: -5 }[e.key]; if (q) { e.preventDefault(); e.stopPropagation(); put(sky[key] + q * k); } };
}
// the big scenes, let go now rather than when they are ready
function burst() { if (!E || !has(SHOWS) || E.mode !== 'play') return false; E.go(); ear.m.hits++; ear.m.kick = 1; try { ear.score?.accent?.('hint', { i: nth++ % 6, x: 0 }); } catch { /* not every score answers */ } return true; }
// ---- what a phone can change from the sofa. Whatever is listed here, every phone draws (js/board.js says how), and what it does there shows here, too
const echo = (id, v, say) => { const e = document.getElementById(id); if (!e || e === document.activeElement && e.matches(':active')) return; e.value = v; const o = e.parentElement.querySelector('output'); if (o) o.textContent = say; };
const knob = (k, name, a, b, st, say) => slide(k, name, a, b, st, look[k], v => { set({ [k]: v }); echo('look-' + k, v, String(+v.toFixed(3))); }, say), skyKnob = (k, name, a, b, st) => slide('sky-' + k, name, a, b, st, sky[k], v => { setSky({ [k]: v, ...(k === 'fov' ? { life: false } : {}) }, false); echo('sky-' + k, v, skyOut(k)); }, () => skyOut(k));
const times = v => v < .995 ? `${+v.toFixed(2)}×` : v > 1.005 ? `${+v.toFixed(2)}×` : 'As made', percent = v => Math.round(v * 100) + '%', knock = (k, name) => tick('sky-' + k, name, !!sky[k], on => { setSky({ [k]: k === 'lines' ? (on ? .45 : 0) : on }); });
// one scene by itself, or one more on top. From 500 on they are Matt's skies
function choose(i, more) {
  S.shelf = null; if (i >= 500) { const q = clouds.scenes[i - 500]; if (!q) return; S.kindOf = q.kind; if (more && look.layers[CLOUDS] > 0 && look.cloud.id === q.id) return layer(CLOUDS, 0); setCloud(q.id); if (!more) set({ layers: { [CLOUDS]: 1 } }); return render(); }
  if (more) layer(i, look.layers[i] > 0 ? 0 : 1); else { set({ layers: { [i]: 1 } }); render(); } if (i === 14 && look.layers[14] > 0 && ear.kind === 'off') hear('code');
}
const shelves = () => SETS.map(([name, k]) => [name, k[0] === CLOUDS && clouds.state === 'ready' ? [...new Map(clouds.scenes.map(q => [q.kind, q.group]))].flatMap(([kind, group]) => [[-1, group], ...clouds.scenes.flatMap((q, i) => q.kind === kind ? [[500 + i, q.name]] : [])]) : k.filter(i => i !== 6 || videoEl).map(i => [i, k[0] === CLOUDS ? 'Mega-Clouds' : SCENES[i].name])]);
const onShelf = () => lit().map(i => i === CLOUDS && clouds.state === 'ready' ? 500 + clouds.scenes.findIndex(q => q.id === look.cloud.id) : i), darken = () => ({ id: 'lights', name: lights ? 'Lights out' : 'Lights on', hot: !lights, do: () => { lamp(!lights); render(); } });
const HEAR = sk => [...SCORES.map((q, i) => [i, q.name]).filter(([i]) => !sk || SCORES[i].id !== 'orbit'), [90, 'Code Red'], [99, 'Silence']], heardAs = i => i === 90 ? 'code' : i === 99 ? 'off' : SCORES[i]?.id, volume = () => slide('volume', 'Volume', 0, 1, .01, ear.loud, v => { ear.vol(v); store.set('loud', v); echo('loud', v, percent(v)); }, percent);
const musicTab = () => {
  const k = ear.kind, sc = SCORES.find(q => q.id === k), sk = S.mode === 'stars', A = ear.m.arc, amb = k === 'ambit', now = amb ? [mix.alone === 'orbit' ? 80 : 81] : [k === 'code' ? 90 : k === 'off' ? 99 : SCORES.findIndex(q => q.id === k)], asleep = navigator.userActivation && !navigator.userActivation.hasBeenActive;
  return { id: 'music', name: 'Music', list: [{ kind: 'say', now: asleep ? 'Click once anywhere on the computer, so that it may play sound.' : S.tuning ? 'Tuning up.' : amb ? mixLine().replace(/ Drag the puck.*$/, '') : sc ? sc.wall : k === 'off' ? 'It is quiet. Choose something, and what is on the wall moves to it.' : HEARD[k] || '' },
    ...(sk ? [{ kind: 'head', name: 'Played by the sky' }, { kind: 'grid', id: 'amb', cols: 2, items: [[80, 'Orbitakt'], [81, 'Ambit']], now, do: i => ambit(i === 80 ? 'orbit' : 'all') }, { kind: 'head', name: 'Made as it plays' }] : []), { kind: 'grid', id: 'ear', cols: 2, items: HEAR(sk), now, do: i => { const id = heardAs(i); if (id) hear(id); } }, volume(),
    ...(k === 'ascent' && !S.tuning ? [{ kind: 'say', now: A ? WAY[A.name] : '' }, { kind: 'go', items: [{ id: 'rise', name: 'Climb now', do: () => ear.score?.rise?.() }] }, sk ? null : tick('lead', 'Let it lead the light', !!look.follow, on => { set({ follow: on }); lead(on); render(); })] : []),
    k === 'code' ? slide('threat', 'Threat', 0, 1, .01, ear.m.code?.threat ?? 0, v => { if (ear.m.code) ear.m.code.threat = v; echo('threat', v, percent(v)); }, percent) : null, { kind: 'note', name: 'A song of yours, the room’s microphone or a Chrome tab: start those on the computer.' }] };
};
function tabs() {
  const st = S.step, L = lit(); if (game) return null;
  if (st === 'play') return arcade?.mode === 'menu' ? [{ id: 'games', name: 'Games', list: [{ kind: 'say', now: arcade.note ? arcade.note + '.' : 'Tap one to start it on the wall. This phone is the controller.' }, { kind: 'cards', id: 'game', items: GAMES.map((g, i) => [i, g.name, g.line]), do: i => arcade?.pick(i) }, tick('gentle', 'Gentle: easier to stay alive', !!arcade.gentle, on => { store.set('gentle', on); arcade?.setGentle(on); render(); })] }] : null;
  if (!E || E.mode === 'pattern') return null;
  if (S.mode === 'exhibit' && (st === 'flow' || st === 'music')) return [
    { id: 'scenes', name: 'Scenes', list: [{ kind: 'say', now: !lights ? 'The lights are out.' : !L.length ? 'Dark. Tap a scene to light it.' : L.length > 1 ? `${L.length} layers. They add up as light.` : noteOf(L[0]) }, ...(L.length > 1 ? L.map(i => slide('lay-' + i, nameOf(i), .05, 1, .05, look.layers[i], v => { set({ layers: { ...look.layers, [i]: v } }); echo('lay-' + i, v, ''); }, percent)) : []), { kind: 'shelf', id: 'scene', items: shelves(), now: onShelf(), do: choose }], foot: [{ id: 'next', name: 'Next scene', do: () => { key('ArrowRight'); S.shelf = null; render(); } }, has(SHOWS) ? { id: 'burst', name: 'Set it off', hot: true, do: burst } : null] },
    { id: 'look', name: 'Look', list: [{ kind: 'pals', id: 'palette', items: Object.entries(PALETTES), now: Object.keys(PALETTES).indexOf(look.palette), do: i => { const n = Object.keys(PALETTES)[i]; if (n) set({ palette: n }); render(); } }, knob('brightness', 'Brightness', .1, 2, .05, percent), knob('speed', 'Pace', .1, 3, .05, times), has([0, 1, 2, 3, 4, CLOUDS], FIGURES, BUILDS) ? knob('hush', 'Darkness', 0, 1, .05, percent) : null, has(FRACTALS) ? knob('glow', 'Fractal glow', .2, 2, .05, percent) : null, has(SHOWS) ? knob('every', 'Goes off every', 12, 120, 2, v => `${Math.round(v)} seconds`) : null, has([RING]) ? tick('ring', 'Marbles ring where they land', look.ring !== false, on => { set({ ring: on }); render(); }) : null, tick('drift', 'Swap a layer now and then', !!look.drift, on => { set({ drift: on }); render(); })], foot: [darken()] },
    musicTab()];
  if (S.mode === 'stars' && (st === 'stars' || st === 'music') && E.sky) return [
    { id: 'sky', name: 'Sky', list: [{ kind: 'say', now: lights ? skyLine() : 'The lights are out.' }, { kind: 'grid', id: 'when', cols: 2, items: [[0, 'Now'], [1, 'Tonight']], now: [sky.when === null && sky.rate === 1 ? 0 : S.night && sky.when !== null ? 1 : -1], do: i => night(i === 1) }, { kind: 'head', name: 'How fast the night goes by' }, { kind: 'grid', id: 'rate', cols: 2, items: RATES.map(([, n], i) => [i, n]), now: [RATES.findIndex(q => q[0] === sky.rate)], do: i => RATES[i] && run(RATES[i][0]) }, knock('lines', 'Constellations'), knock('names', 'Names'), knock('trails', 'Star trails'), knock('meteors', 'Shooting stars'), knock('moon', 'Moon'), knock('sats', 'Satellites'), skyKnob('limit', 'Darkness', 3.2, 7.4, .1), flat() ? null : skyKnob('stone', 'Stone', 0, 1, .02)], foot: [darken()] },
    { id: 'where', name: 'Place', list: [{ kind: 'say', now: `The sky over ${sky.place}.` }, { kind: 'place', id: 'place', name: 'Use this phone’s location', do: (lat, lon) => setSky({ lat, lon, exact: true, place: near(lat, lon) || say(lat, lon) }) }, { kind: 'head', name: 'Where the light lands' }, { kind: 'grid', id: 'up', cols: 2, items: [[1, 'Ceiling'], [0, 'Wall']], now: [sky.up ? 1 : 0], do: i => setSky({ up: i === 1 }) }, { kind: 'faces', id: 'faces', name: sky.up ? 'Hold the phone flat, its top to the top of the picture, and tap' : 'Point the phone at the wall, and tap', do: a => setSky({ [sky.up ? 'faceUp' : 'face']: Math.round(a) % 360 }) }, slide('turn', sky.up ? 'Top of the picture' : 'The wall is', 0, 359, 1, turned(), a => { setSky({ [sky.up ? 'faceUp' : 'face']: a }); }, bearing), { kind: 'head', name: 'How much sky' }, { kind: 'grid', id: 'wide', cols: 3, items: [[0, 'Life size'], [1, 'Wide'], [2, 'All of it']], now: [sky.life ? 0 : sky.fov <= 130 ? 1 : 2], do: i => widen(['life', 'wide', 'all'][i]) }, sky.up || sky.life ? null : skyKnob('fov', 'Width', 30, 200, 1), sky.up ? null : skyKnob('tilt', 'Look up', 0, 85, 1)] },
    musicTab()];
  return null;
}
// the lights out, and on again: the picture itself fades, so whatever is showing goes on underneath
const dimmed = () => lights ? '' : '<p class="state">The lights are out. <button class="link" data-a="lightson">Turn them on</button></p>'; let lights = true; function lamp(on) { lights = on; const L = [S.pretend || bare || !E ? $('#stage') : E.canvas]; for (const c of L) { c.style.transition = 'opacity .9s'; c.style.opacity = on ? '' : 0; } if (!on) toast('Lights out. <button class="link" data-a="lightson">Turn them on</button>'); }
const ACT = {
  clouds: () => { fetchClouds(); render(); }, anycloud: () => { const L = clouds.scenes.filter(q => q.id !== look.cloud.id); setCloud(L[Math.floor(Math.random() * L.length)].id); S.kindOf = sky1()?.kind; render(); },
  guide: () => { const u = 'setup/#' + ({ light: 'light', eye: 'camera', scan: 'scan' }[S.step] || 'gear'); if (touch) location.href = u; else window.open(u, 'fs-guide', `popup,width=440,height=${Math.min(860, screen.availHeight - 40)},left=${screenX + outerWidth - 460},top=${screenY + 40}`); },
  pauseit: () => { arcade?.pause(); render(); }, mute: () => { arcade?.sound?.toggle(); render(); }, redeal: () => { arcade?.C?.redeal(); if (arcade?.paused) arcade.pause(false); document.activeElement?.blur?.(); render(); }, othergames: () => { body.classList.remove('bare'); arcade?.back(); render(); },
  burst: () => burst(), pair: pairing, newcode: () => { remote.renew(); pairAs = ''; tellPair(); }, lightson: () => { lamp(true); render(); }, rise: () => ear.score?.rise?.(), extras: () => pad.extras().catch(() => {}),
  mine: () => { S.kind = 'real'; go('light'); }, mylast: () => { S.kind = 'last'; S.surface = S.last; S.surface.halo ||= findHero(S.surface); openFlat(); go('play'); }, bare: openBare, noscan: () => { S.noscan = true; S.surface = null; whole(E); sky.camFov = 45; if (!store.get('sky', null)) sky.up = true; go('stars'); }, locate, compass, next: () => go(MODES[S.mode].step), light: () => go('light'), open: openLight, eye: () => go('eye'), cam: () => openCam(), scan: () => go('scan'), doscan: () => doScan(true), quick: () => doScan(false), flow: () => go('flow'), music: () => go('music'), bare_: () => { body.classList.add('bare'); refit(); }, pause: () => { const a = ear.audio; if (a) a.paused ? a.play() : a.pause(); render(); },
  last: () => { const s = S.last, z = E.size(); S.surface = s; E.setSurface(s); Object.assign(E.s, look); E.snap(); E.play(); go('shape'); S.msg = `From ${new Date(s.when).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}. It only fits if nothing has moved${s.projW !== z.width || s.projH !== z.height ? ', and the projector window is a different size now' : ''}.`; render(); },
  everything: () => { keep(); apply(all()); render(); }, undo: () => { const m = S.undo.pop(); if (m) apply(m); render(); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.closest('#game')) return; const d = b.dataset;
  if (d.a) ACT[d.a]?.(); else if (d.step) go(d.step); else if (d.mode) pick(d.mode); else if (d.set) demo(d.set);
  else if (d.when) night(d.when === 'tonight');
  else if (d.rate) run(+d.rate); else if (d.up) setSky({ up: d.up === '1' }); else if (d.fov) widen(d.fov); else if (d.tool) { S.tool = d.tool; render(); }
  else if (d.scene) { const i = +d.scene, on = look.layers[i] > 0; if (i === 6 && !on && !videoEl) $('#file').click(); else { layer(i, on ? 0 : 1); if (i === 14 && !on && ear.kind === 'off') hear('code'); } }
  else if (d.shelf) { S.shelf = +d.shelf; if (!S.shelf) store.set('spectacle', true); render(); }
  else if (d.kindof) { S.kindOf = d.kindof; render(); }
  else if (d.cloud) { const y = b.getBoundingClientRect().top; if (look.layers[CLOUDS] > 0 && look.cloud.id === d.cloud) { const L = { ...look.layers }; delete L[CLOUDS]; set({ layers: L }); } else setCloud(d.cloud); render(); card.scrollTop += (card.querySelector(`[data-cloud="${CSS.escape(d.cloud)}"]`)?.getBoundingClientRect().top ?? y) - y; }
  else if (d.only) { set({ layers: { [d.only]: look.layers[d.only] } }); render(); }
  else if (d.game) { arcade?.pick(+d.game); } else if (d.rule) { arcade?.setRule(d.rule); if (d.rule === 'versus' && arcade.players.seats.size < 2) arcade.players.bots(1); render(); } else if (d.bots) { const P = arcade?.players; if (P) P.bots([...P.seats.values()].filter(q => q.kind === 'bot').length + +d.bots); render(); } else if (d.kscore) { store.set('kscore', d.kscore); arcade?.sound?.choose(d.kscore); if (arcade?.sound) arcade.sound.id = d.kscore; render(); }
  else if (d.ear) hear(d.ear);
  else if (d.amb) ambit(d.amb);
  else if (d.pal) { set({ palette: d.pal }); render(); }
});
// marbles ring only once somebody has touched the page: a browser lets nothing sound before that. A phone may choose them later, so its coming is reason enough
document.addEventListener('click', () => { if (look.ring !== false && S.mode === 'exhibit' && (has([RING]) || remote.count) && ear.ac?.state !== 'running') ear.ctx().catch(() => {}); });
const refit = () => setTimeout(() => { if (bare) fitBare(); }, 60);
document.addEventListener('click', e => { if (e.target.id === 'stage' && ['flow', 'music', 'stars'].includes(S.step) && !stirred()) { body.classList.toggle('bare'); refit(); } });
document.addEventListener('pointerover', e => { const b = e.target.closest?.('#menu [data-mode]'); if (b) { clearInterval(cycle); preview(b.dataset.mode); } }); document.addEventListener('focusin', e => { const b = e.target.closest?.('#menu [data-mode]'); if (b && b.matches(':focus-visible')) { clearInterval(cycle); preview(b.dataset.mode); } });
document.addEventListener('submit', e => { if (e.target.id !== 'where') return; e.preventDefault(); const p = find($('#city').value); if (p) { S.msg = ''; setSky({ lat: p.lat, lon: p.lon, place: p.n, exact: false }); } else { S.msg = 'That place is not in the list. Try a bigger city nearby, or coordinates such as 42.37, -71.18.'; render(); } });
document.addEventListener('change', e => { const t = e.target; if (t.id === 'moment' && t.value) S.night = false, setSky({ when: new Date(t.value).getTime(), rate: sky.rate }); if (t.id === 'city' && find(t.value) && t.value.length > 3) $('#where').requestSubmit(); if (t.dataset.sky) { const k = t.dataset.sky; setSky({ [k]: k === 'lines' ? (t.checked ? .45 : 0) : t.checked }); } });
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'loud') { ear.vol(+t.value); store.set('loud', ear.loud); t.parentElement.querySelector('output').textContent = percent(ear.loud); return; } if (t.id === 'gentle') { store.set('gentle', t.checked); arcade?.setGentle(t.checked); if (arcade && arcade.W.gentle !== t.checked) { S.msg = 'From the next game on.'; render(); } return; } if (t.id === 'fold') { const s = S.surface, to = t.checked ? s.unfolded : { ...s.flatOf, unfolded: s, mask: refold(s).mask }; if (!to) return; S.surface = to; S.undo = []; S.haloed = false; to.halo ||= findHero(to); E?.setSurface(to); render(); return; } if (t.id === 'lead') { set({ follow: t.checked }); lead(t.checked); return; } if (t.dataset.ck) { const k = t.dataset.ck, v = +t.value; set({ cloud: k === 'wrap' ? { ...look.cloud, wrap: v } : { ...look.cloud, p: { ...look.cloud.p, [k]: v } } }); t.nextElementSibling.textContent = Math.round(v * 100); return; } if (t.dataset.skyk) { const k = t.dataset.skyk; setSky({ [k]: +t.value, ...(k === 'fov' ? { life: false } : {}) }, false); t.nextElementSibling.textContent = skyOut(k); return; } if (t.id === 'threat') { ear.m.code.threat = +t.value; return; } if (t.dataset.layer) { set({ layers: { ...look.layers, [t.dataset.layer]: +t.value } }); return; } const k = t.dataset.k; if (!k) return; const v = t.type === 'checkbox' ? t.checked : +t.value;
  if (t.dataset.src === 'scan') { scanOpt[k] = v; store.set('scan', scanOpt); } else set({ [k]: v });
  const o = t.parentElement.querySelector('output'); if (o) o.textContent = +(+v).toFixed(3);
});
function key(k) {
  if (game) return; if (S.step === 'stars' || (S.step === 'music' && S.mode === 'stars')) { if (k === 'Escape') body.classList.remove('bare'), refit(); if (k === 'h') body.classList.toggle('bare'), refit(); if (k === 'f' && S.kind === 'bare') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); if (k === 'l') setSky({ lines: sky.lines ? 0 : .45 }); if (k === 'n') setSky({ names: !sky.names }); if (k === 's') setSky({ sats: !sky.sats }); if (k === 'c') ear.score?.rise?.(); return; }
  if (S.step !== 'flow' && S.step !== 'music') return;
  if ((k === 'ArrowRight' || k === 'ArrowLeft') && E?.order.at(-1) === CLOUDS && shelf() === SKYSHELF) return cloudy(k === 'ArrowRight' ? 1 : -1);
  if (k === 'ArrowRight' || k === 'ArrowLeft') { const O = ORDER.filter(i => i !== 14 && i !== CLOUDS && (i !== 6 || videoEl)); const now = E?.order.at(-1), L = { ...look.layers }, v = L[now] || 1; let n = O.indexOf(now); do n = (n + (k === 'ArrowRight' ? 1 : O.length - 1) + O.length) % O.length; while (L[O[n]] > 0 && O[n] !== now); delete L[now]; L[O[n]] = v; set({ layers: L }); render(); }
  if (k === 'c') return void ear.score?.rise?.();
  if (k === 'Enter' || k === 'b') return void burst();
  if (k === ' ') { const P = Object.keys(PALETTES); set({ palette: P[(P.indexOf(look.palette) + 1) % P.length] }); render(); }
}
addEventListener('keydown', e => {
  if (arcade && S.step === 'play') { const t = e.target.tagName, on = /BUTTON|SUMMARY|A/.test(t) && e.target !== body; if (/INPUT|SELECT/.test(t) || e.metaKey || e.ctrlKey || e.altKey) return; if (on && (arcade.calm || arcade.paused || !arcade.fight) && (e.key === 'Enter' || e.key === ' ' || (arcade.calm && e.key.startsWith('Arrow')))) return; if (e.repeat ? !arcade.calm && !arcade.paused : arcade.key(e.key, true, e.code)) { e.preventDefault(); if (on && !arcade.calm) e.target.blur(); } return; }
  if (!/INPUT|SELECT|BUTTON/.test(e.target.tagName)) key(e.key);
});
addEventListener('keyup', e => { if (arcade && S.step === 'play') arcade.key(e.key, false, e.code); }); addEventListener('blur', () => arcade?.key(null, false));

// ---- a controller works the whole page. The cross moves, ✕ presses, ○ goes back, the shoulders change mode; sticks and triggers play whatever is on the wall
const pad = new Pad(), hand = { r: 0, l: 0 }; let toastT = 0, still_ = true;
function toast(t) { const e = $('#toast'); e.innerHTML = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 6500); }
const again_ = () => { if (S.step === 'flow') render(); };   // the card says what the controller can do
pad.onmeet = c => { toast(`Controller connected. ${c.sign('cross')} chooses, ${c.sign('circle')} goes back, ${c.sign('l1')} ${c.sign('r1')} change mode.${stirs() ? ` ${pad.feels ? c.sign('pad') : c.sign('look')} stirs the light.` : ''}`); again_(); }; pad.onleave = () => { toast('Controller disconnected.'); again_(); }; pad.onwire = again_;
{ const own = ear.step.bind(ear); ear.step = dt => { const m = own(dt); if (hand.r > .05) { m.bass = Math.max(m.bass, hand.r); m.level = Math.max(m.level, .3 + .7 * hand.r); } if (hand.l > .05) { m.high = Math.max(m.high, hand.l); m.mid = Math.max(m.mid, hand.l * .8); } return m; }; }
// In Exhibit a thumb is the hand in the light. The touchpad is the wall in small: where the thumb lies is where the hand is. Without it, the right stick carries the hand about. Pressed in, either of them holds; let go, and it blooms
const thumb = { id: null, x: .5, y: .5, t: 0, far: 0, down: false, hum: 0 }, clip = q => Math.max(0, Math.min(1, q));
const tintOf = h => { const P = PALETTES[look.palette], t = ((h % 1) + 1) % 1 * 5, i = Math.floor(t), f = t - i, k = f * f * (3 - 2 * f), c = q => [1, 3, 5].map(j => parseInt(P[q % 5].slice(j, j + 2), 16)), a = c(i), b = c(i + 1), v = a.map((x, j) => x + (b[j] - x) * k), m = Math.max(60, ...v); return v.map(x => x * 255 / m); };
function wand(c, dt) {
  const e = lightOf(), { lo, hi } = e.way, T = thumb, f = c.finger, W = Math.max(.1, hi[0] - lo[0]), Q = Math.max(.1, hi[1] - lo[1]), at = () => [(lo[0] + W * T.x) / e.asp + .5, lo[1] + Q * T.y + .5], thump = b => { if (b) c.rumble(.25 + .6 * b, .5, 80 + 170 * b); };
  if (f) { const x = clip((f.x - .05) / .90), y = clip((f.y - .07) / .86), fresh = f.id !== T.id; if (fresh) Object.assign(T, { id: f.id, t: 0, far: 0, hard: false }); else T.far += Math.hypot(x - T.x, y - T.y); T.t += dt; T.x = x; T.y = y; stir(fresh ? 'at' : 'move', ...at()); }
  else if (T.id !== null) { T.id = null; if (!T.down) { if (T.t < .24 && T.far < .06 && !T.hard) { stir('down', ...at()); thump(stir('up', ...at())); } stir('out'); } }   // a quick tap opens a small one
  else if (c.r.m) { const v = c.r.m ** 1.7 * 1.55 * dt; T.x = clip(T.x + c.r.x * v / W); T.y = clip(T.y - c.r.y * v / Q); stir((e.hand?.k ?? 0) < .05 ? 'at' : 'move', ...at()); }
  const hard = c.now.pad || c.now.r3; if (hard && !T.down) { T.down = T.hard = true; stir('down', ...at()); c.rumble(0, .3, 26); } else if (!hard && T.down) { T.down = false; thump(stir('up', ...at())); if (!f) stir('out'); }
  const H = e.hand; if (!H) return; if (H.k > .06) c.lamp = tintOf(H.hue).map(v => v * Math.min(1, .25 + .75 * H.k + H.flash)); if (T.id === null && !c.r.m && !T.down) { H.bump = 0; return; }   // only what this hand does is felt in it
  if (H.bump) { c.rumble(0, .14 + .38 * H.bump, 22); H.bump = 0; } if (T.down && H.grip > .08 && (T.hum -= dt) < 0) { T.hum = .07; c.rumble(.05 * H.grip, .05 + .26 * H.grip, 80); }
}
// in the menu the cross walks along the wall; in the air a controller only flies, until it asks to stop
function padGames(c, dt) {
  const a = arcade, seat = [...a.players.seats].find(([id]) => id === 'pad' + c.g?.index)?.[1], stop = a.mode === 'menu' || a.paused || a.over || (a.lobby && !seat); c.lamp = seat ? [1, 3, 5].map(j => parseInt(SEATS[seat.slot].slice(j, j + 2), 16)) : [190, 20, 50]; if (!a.calm && c.hit('options')) { if (a.fight || a.paused || a.W.state === 'gift') return a.pause(); body.classList.remove('bare'); return void walk([card], 'down'); } if (!stop && !card.contains(document.activeElement)) return;
  const w = c.step(dt, a.mode === 'menu'); if (a.mode === 'menu') { if (w === 'left' || w === 'up') a.select(a.focus - 1); else if (w) a.select(a.focus + 1); if (w) document.activeElement?.blur?.(); if (c.hit('cross')) { const e = document.activeElement; c.rumble(0, .2, 30); if (e && e !== body && card.contains(e)) e.click(); else a.pick(); } if (c.hit('circle')) return go('place'); if (c.hit('l1') || c.hit('r1')) { const M = Object.keys(MODES); pick(M[(M.indexOf(S.mode) + (c.hit('r1') ? 1 : 2)) % 3]); } return; }
  if (w) { body.classList.remove('bare'); walk([card], w); } const e = document.activeElement; if (c.hit('cross') && card.contains(e)) { e.click(); c.rumble(0, .2, 30); } if (c.hit('circle') && a.paused) { e?.blur?.(); a.pause(false); }
}
const LAMP = { exhibit: [30, 200, 110], play: [190, 20, 50], stars: [80, 110, 190] };
pad.on = (c, dt) => {
  if (game) return game.pad?.(c, dt); if (arcade && S.step === 'play') return padGames(c, dt); if (!$('#dark').hidden) { if (c.hit('circle')) cancel = true; return; }
  const st = S.step, home = st === 'hello', live = ['flow', 'music', 'stars'].includes(st), work = !$('#work').hidden, hid = body.classList.contains('bare'), sk = S.mode === 'stars' && live ? E?.sky : null; c.lamp = LAMP[home ? seen || S.mode : S.mode] || LAMP.exhibit;
  const show = on => { body.classList.toggle('bare', !on); refit(); }, w = c.step(dt, !live);
  const amb = sk && ear.kind === 'ambit'; if (amb && c.drag) mix.move([mix.at[0] + c.drag.x * 2.6, mix.at[1] + c.drag.y * 1.5]);
  if (w && hid && amb) mix.nudge(w); else if (w) { if (hid) show(true); const e = walk(home ? [$('#menu')] : work ? [$('#work')] : [card, $('#modes'), $('#shop')], w); const m = home && e?.dataset?.mode; if (m) { clearInterval(cycle); preview(m); } }
  if (c.hit('cross')) { const e = document.activeElement; if (hid || !e || e === body) { if (hid && st !== 'stars') { if (burst()) c.rumble(1, .7, 320); else key(' '); } else if (sk && hid) key('l'); else walk(home ? [$('#menu')] : [card], 'down'); } else if (!e.matches('input:not([type=checkbox])')) { e.click(); c.rumble(0, .2, 30); } }
  if (c.hit('circle')) { if (hid) show(true); else if (work) $('#workx').click(); else if (st === 'place') go('hello'); else if (st === 'music') go(S.mode === 'stars' ? 'stars' : 'flow'); else if (!home) { const L = steps(), i = L.indexOf(st); go(S.kind === 'real' && i > 0 ? L[i - 1] : 'place'); } }
  if (!home && (c.hit('l1') || c.hit('r1'))) { const M = Object.keys(MODES); pick(M[(M.indexOf(S.mode) + (c.hit('r1') ? 1 : 2)) % 3]); } if (live && c.hit('triangle') && ear.score?.rise?.()) c.rumble(.3, .1, 160); if (live && (c.hit('options') || (S.mode === 'stars' && c.hit('pad')))) show(hid);
  if (live && !sk && c.hit('square') && burst()) c.rumble(1, .7, 320);
  if (stirs()) wand(c, dt); else if (thumb.down || thumb.id !== null) { thumb.down = false; thumb.id = null; stir('cancel'); }
  if (sk) { // turn with the left stick, widen with the right, and run the night forward and back with the triggers
    const { l, r } = c, v = c.r2 ** 2 - c.l2 ** 2, move = l.m || r.m; if (move) { const k = sky.up ? 'faceUp' : 'face'; sky[k] = (sky[k] + (sky.up ? -1 : 1) * l.x * l.m ** 1.5 * dt * 70 + 360) % 360; if (!sky.up) sky.tilt = Math.max(0, Math.min(85, sky.tilt + l.y * l.m ** 1.5 * dt * 45)); if (Math.abs(r.y) > .5) { sky.fov = Math.max(30, Math.min(200, sky.fov * Math.exp(-r.y * r.m * dt * .9))); sky.life = false; } const { when, rate, ...a } = aim(); sk.set(a); }
    if (Math.abs(v) > .02) { sk.o.when = sk.clock; sk.o.rate = sky.rate = v * 7200; } else if (hand.time) { sk.o.rate = sky.rate = 1; sky.when = sk.o.when = sk.clock; S.night = false; } if ((!move && !still_) || (Math.abs(v) <= .02 && hand.time)) { const { when, rate, ...keep } = sky; store.set('sky', keep); ear.score?.own?.(); render(); } hand.time = Math.abs(v) > .02; still_ = !move; hand.r = hand.l = 0;
  } else { // pull a trigger and the light feels it like a drum
    const beat = (k, v) => { if (v > .85 && !hand['h' + k]) { hand['h' + k] = true; if (k === 'r') { ear.m.hits++; ear.m.kick = 1; c.rumble(.5, .2, 70); } else { ear.m.snaps++; c.rumble(0, .3, 40); } } else if (v < .5) hand['h' + k] = false; hand[k] = v; }; beat('r', live ? c.r2 : 0); beat('l', live ? c.l2 : 0); if (live && c.l.m > .7 && !hand.turn) { hand.turn = true; if (Math.abs(c.l.x) > .7) key(c.l.x > 0 ? 'ArrowRight' : 'ArrowLeft'); } else if (c.l.m < .3) hand.turn = false;
  }
};

// ---- workshop: every control, for people who want it
function workshop() {
  const ck = (k, n) => `<label class="ck"><input type="checkbox" data-k="${k}" data-src="look" ${look[k] ? 'checked' : ''}>${n}</label>`, s = S.surface;
  $('#knobs').innerHTML = `<h3>Movement</h3>${slider('speed', 'Pace', .1, 3, .05)}${slider('scale', 'Pattern size', .3, 3, .05)}${slider('edges', 'Edge glow', 0, 1, .05)}${slider('hush', 'Darkness', 0, 1, .05)}${slider('build', 'Building speed', .2, 3, .05)}${slider('trail', 'Trails', 0, 3, .05)}${slider('stir', 'Mouse on the wall', 0, 1.5, .05)}${slider('reveal', 'Light on edges', 0, 2, .05)}${slider('stars', 'Stars', 0, 2, .05)}${slider('glow', 'Fractal glow', .2, 2, .05)}${slider('react', 'Music pull', 0, 1.5, .05)}${slider('driftEvery', 'Drift, seconds', 15, 300, 5)}
  <h3>Relief</h3>${slider('relief', 'Depth', 0, 2.5, .05)}${ck('flip', 'Swap near and far')}
  <h3>Light</h3>${slider('brightness', 'Brightness', .1, 2, .05)}${slider('gamma', 'Gamma', .5, 1.8, .05)}${slider('comp', 'Cancel color', 0, 1, .05)}${slider('outside', 'Spill outside', 0, 1, .05)}${slider('feather', 'Soft edge', 0, 1, .05)}
  <h3>Line it up</h3>${slider('nudgeX', 'Left, right', -.1, .1, .001)}${slider('nudgeY', 'Up, down', -.1, .1, .001)}${slider('zoom', 'Stretch', .8, 1.2, .002)}
  <h3>Next scan</h3>${slider('cell', 'Finest stripe', 2, 16, 2, 'scan')}${slider('frames', 'Frames each', 1, 8, 1, 'scan')}${slider('settle', 'Lag, ms', 0, 700, 10, 'scan')}${slider('threshold', 'Reject below', .02, .5, .01, 'scan')}
  <p class="small">Lag 0 measures it for you. A wider stripe helps a blurry camera; more frames help a dark room.</p>
  ${s ? `<h3>Last scan</h3><p class="small">${s.projW} × ${s.projH} projector pixels, waves to about ${(s.exact ?? s.cell).toFixed(2)} px, ${s.deep ? `held still to ${(s.drift || 0).toFixed(1)} px, ` : ''}${s.lag ? s.lag + ' ms wait, ' : ''}${s.care?.again ? s.care.again + ' pictures taken again, ' : ''}${s.mended > .0005 ? (s.mended * 100).toFixed(1) + '% put right, ' : ''}stripe contrast ${Math.round(s.peak)} of 255, parallax ${Math.round(s.reliefPx)} px.</p>` : ''}
  <div class="row"><button class="alt" id="reset">Reset the look</button></div>`;
  $('#reset').onclick = () => { const { layers, ...r } = DEFAULTS; set(r); render(); workshop(); };
}
$('#shop').onclick = () => { const w = $('#work'); w.hidden = !w.hidden; if (!w.hidden) workshop(); };
$('#workx').onclick = () => { $('#work').hidden = true; if (S.step !== 'hello') render(); };
$('#home').onclick = () => go('hello');
addEventListener('pagehide', closeLight);

setInterval(() => { if (arcade && S.step === 'play') tellGame(); }, 250);
window.__gf = { remote, get arcade() { return arcade; }, S, look, sky, ear, pad, mix, over, clouds, set, go, demo, pick, preview, get E() { return E; }, get room() { return room; }, get game() { return game; } };
document.body.insertAdjacentHTML('beforeend', '<datalist id="cities"></datalist>'); import('./places.js').then(m => { $('#cities').innerHTML = m.CITIES.map(c => `<option value="${c.n}">`).join(''); });
// flowscape/#stars, #play or #exhibit go straight there; #play=mantel also picks the room
const jump = () => { const [m, q] = location.hash.slice(1).split('='); if (!MODES[m]) return false; S.mode = m; if (q && SPACES.some(x => x.id === q && x.not !== m)) { demo(q); return true; } go('place'); return true; };
try { if (!jump()) { background(); render(); } } catch (e) { card.innerHTML = '<h1>No WebGL here</h1><p>FlowScape needs a browser with WebGL 2, such as a recent Chrome or Safari.</p>'; console.error(e); }
