// One step at a time, with a room beside it that shows the same thing.
import { Room, Picture, THROW } from './scene.js';
import * as T from '../game/vendor/three.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// shown inside the app, beside its own words: only the room, no steps
const see = new URLSearchParams(location.search).has('see'); document.body.classList.toggle('see', see);
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('fs.setup.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('fs.setup.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const steps = $$('.step'), ids = steps.map(s => s.id);
steps.forEach(s => { s.dataset.id = s.id; s.removeAttribute('id'); });   // or the browser scrolls to the step by itself and hides the top
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, narrow = () => innerWidth <= 640;
const feet = /^en-(US|LR)$|^my\b/.test(navigator.language || ''), far = m => feet ? (f => `${f % 1 ? f.toFixed(1) : f} ft`)(Math.round(m / .3048 * 2) / 2) : `${m.toFixed(1)} m`;
const near = (m, rough) => { if (rough) m = feet ? Math.round(m / .0762) * .0762 : Math.round(m * 10) / 10; if (m < .02) return 'none'; if (!feet) return `${Math.round(m * 20) * 5} cm`; const i = Math.round(m / .0254), f = Math.floor(i / 12), r = i % 12; return !f ? `${i} inches` : r < 2 ? `${f} ${f === 1 ? 'foot' : 'feet'}` : r > 10 ? `${f + 1} feet` : `${f} ft ${r} in`; };
let at = 0, room = null, pic = null, ticks = store.get('ticks', {}), D = store.get('far', 2.75), side = store.get('aside', .125);

// ---- words
for (const s of steps) s.querySelectorAll('.do li').forEach((li, i) => { const id = `${s.dataset.id}.${i}`, l = document.createElement('label'), c = Object.assign(document.createElement('input'), { type: 'checkbox', checked: !!ticks[id] }), t = document.createElement('span'); t.append(...li.childNodes); l.append(c, t); li.append(l); c.onchange = () => { ticks[id] = c.checked; store.set('ticks', ticks); dots(); }; });
// the steps for a Mac or for Windows. On a phone nobody can tell which computer it stands beside, so the link says so, or a tap does
const asks = new URLSearchParams(location.search).get('on'); let os = asks ? (/^w/i.test(asks) ? 'win' : 'mac') : store.get('os', /win/i.test(navigator.userAgentData?.platform || navigator.platform || '') ? 'win' : 'mac');
function use(v) { os = v; store.set('os', v); document.body.dataset.os = v; $$('#os button').forEach(b => b.setAttribute('aria-pressed', b.dataset.os === v)); dots(); code(); if (room) { room.pc = v === 'win'; show(ids[at]); } }
$('#os').onclick = e => { const v = e.target.dataset?.os; if (v && v !== os) use(v); };
const dots = () => { $('#dots').querySelectorAll('button').forEach((b, i) => { const boxes = [...steps[i].querySelectorAll('.do input')].filter(c => !c.closest(os === 'win' ? '.mac' : '.win')); b.classList.toggle('done', boxes.length > 0 && boxes.every(c => c.checked)); b.toggleAttribute('aria-current', i === at); if (i === at) b.setAttribute('aria-current', 'step'); }); };
$('#dots').innerHTML = steps.map((s, i) => `<button data-go="${i}">${s.dataset.name}</button>`).join('');
function go(i, { quiet = false } = {}) {
  at = clamp(i, 0, ids.length - 1); steps.forEach((s, k) => s.classList.toggle('on', k === at)); const id = ids[at]; document.body.dataset.at = id; document.body.classList.toggle('pickable', id === 'pick');
  $('#back').disabled = !at; $('#next').hidden = at === ids.length - 1; $('#where').textContent = `${at + 1} of ${ids.length}`; $('#next').textContent = at === ids.length - 1 ? 'Done' : 'Next'; dots();
  const b = $('#dots').children[at], d = $('#dots'); d.scrollTo({ left: b.offsetLeft - d.clientWidth / 2 + b.offsetWidth / 2, behavior: still || quiet ? 'auto' : 'smooth' }); $('#card').scrollTop = 0; if (!quiet && !see) { history.replaceState(null, '', '#' + id); $('#card').focus({ preventScroll: true }); } show(id);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
$('#next').onclick = () => go(at + 1); $('#back').onclick = () => go(at - 1); $('#again').onclick = () => { ticks = {}; store.set('ticks', ticks); $$('.do input').forEach(c => { c.checked = false; }); go(0); };
addEventListener('keydown', e => { if (/INPUT|SUMMARY/.test(e.target.tagName) && e.target.type !== 'checkbox') return; if (e.key === 'ArrowRight') go(at + 1); if (e.key === 'ArrowLeft') go(at - 1); });
addEventListener('hashchange', () => { const i = ids.indexOf(location.hash.slice(1)); if (i >= 0 && i !== at) go(i, { quiet: true }); });
{ // swipe the words sideways to turn the page
  let x = 0, y = 0, on = false; const c = $('#card'); c.addEventListener('touchstart', e => { on = e.touches.length === 1 && !e.target.closest('input[type=range],#dots'); x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true }); c.addEventListener('touchend', e => { if (!on) return; const q = e.changedTouches[0], dx = q.clientX - x, dy = q.clientY - y; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) go(at + (dx < 0 ? 1 : -1)); }, { passive: true }); }

// ---- the two sliders
function said() {
  $('#far').value = D; $('#farv').textContent = far(D); $('#farsay').textContent = `The picture is about ${far(D / THROW)} wide with a typical portable projector. Short-throw ones stand much closer.`;
  $('#aside').value = side; $('#asidev').textContent = near(side * D); $('#asidehow').textContent = side < .045 ? 'Too close. From here the wall would read as flat.' : side < .2 ? 'Good. Clear depth, and hardly any dark gaps.' : 'It works, but with wide dark gaps beside things.';
  const w = near(D * .125, true); $('#asidesay').textContent = `about ${w} to one side`; }
$('#far').oninput = e => { D = +e.target.value; store.set('far', D); said(); if (room) { room.D = D; room.side = side; room.place(); tagsFor(); } };
$('#aside').oninput = e => { side = +e.target.value; store.set('aside', side); said(); if (room) { room.side = side; room.stand(); tagsFor(); room.R.shadowMap.needsUpdate = true; } };

// ---- the room. Each step: what is thrown on the wall, how much light is on, and where you look from
const front = d => d / THROW, LOOK = {
  gear: { p: 'off', lamp: 1.9, hemi: 1.15, rim: .8, at: d => [-.26, .95, d * .62], az: 17, el: 15, w: 3.3, h: 2.3 },
  projector: { p: 'desk', lamp: .75, hemi: .62, rim: .6, beam: 2.4, cone: .075, at: d => [.12, 1.0, d * .52], az: 58, el: 25, w: d => d + 1.5, h: 2.5, gone: true },
  cable: { p: 'desk', lamp: 1.2, hemi: .8, rim: .9, beam: 2.6, cone: .03, at: d => [-.40, .90, d + .1], az: 14, el: 17, w: 1.75, h: 1.35, gone: true },
  light: { p: 'aim', lamp: .16, hemi: .30, rim: .25, beam: 4.4, at: () => [0, 1.24, .3], az: 13, el: 3, fov: 56, w: d => front(d) * 1.10, h: d => front(d) * .72, gone: true },
  camera: { p: 'aim', lamp: .45, hemi: .55, rim: .5, beam: 3, cone: .05, see: .5, at: d => [.10, .80, d * .66], az: 15, el: 37, w: 2.5, h: d => d * .92 + 1.0, eye: true },
  scan: { p: 'scan', lamp: .02, hemi: .12, rim: .10, beam: 4.6, at: () => [0, 1.24, .3], az: 8, el: 2, fov: 56, w: d => front(d) * 1.10, h: d => front(d) * .72 },
  walls: { p: 'grid', lamp: .02, hemi: .18, rim: .14, beam: 4.2, at: () => [0, 1.24, .3], az: 7, el: 2, fov: 56, w: d => front(d) * 1.08, h: d => front(d) * .70 },
  pick: { p: 'pick', lamp: .02, hemi: .20, rim: .16, beam: 3.4, at: () => [0, 1.25, .3], az: 6, el: 2, fov: 56, w: d => front(d) * 1.04, h: d => front(d) * .66 },
  flow: { p: 'flow', lamp: .01, hemi: .10, rim: .12, beam: 7, at: () => [0, 1.25, .3], az: 5, el: 2, fov: 56, w: d => front(d) * 1.06, h: d => front(d) * .68, gone: true },
  keep: { p: 'fit', lamp: .03, hemi: .20, rim: .16, beam: 4.4, at: () => [0, 1.24, .3], az: -6, el: 3, fov: 56, w: d => front(d) * 1.10, h: d => front(d) * .72, gone: true },
  key: { p: 'flow', lamp: .03, hemi: .20, rim: .2, beam: 6, at: () => [0, 1.25, .3], az: -9, el: 4, fov: 56, w: d => front(d) * 1.12, h: d => front(d) * .74, gone: true },
  more: { p: 'night', lamp: .05, hemi: .42, rim: .4, beam: 5.5, cone: .05, at: () => [0, 1.95, .5], az: 7, el: -14, fov: 66, dist: 4.3, w: 1, h: 1, gone: true },
};
const now = {}; let V = null, last = 0, shown = '', busy = 0;
function region() { if (see) return { W: innerWidth, H: innerHeight, cx: innerWidth / 2, cy: innerHeight / 2 + 20, w: innerWidth - 40, h: innerHeight - 90 }; const W = innerWidth, H = narrow() ? Math.round(innerHeight * .40) : innerHeight; if (narrow()) return { W, H, cx: W / 2, cy: H / 2 - 4, w: W, h: H - 44, top: 0 }; const l = $('#card').getBoundingClientRect().right + 18; return { W, H, cx: (l + W) / 2, cy: H / 2 + 14, w: Math.max(200, W - l), h: H - 60 }; }
function show(id) {
  if (!room) return; const s = LOOK[id], up = (room.step === 'more') !== (id === 'more'); room.step = id; room.D = D; room.side = side; if (up) room.place(); else room.stand(); room.R.shadowMap.needsUpdate = true; pic.set(s.p); if (id === 'pick') pic.on = new Set(room.names);
  room.phone.visible = room.tripod.visible = !s.gone; room.ceil.visible = id === 'more'; document.body.classList.toggle('ph', id === 'scan'); screen(id); tagsFor(); if (still) V = null;
}
function tagsFor() { const box = $('#tags'); box.innerHTML = ''; for (const t of room.tags) { const b = document.createElement('b'); if (!t.t) b.dataset.k = t.k; if (t.t) { b.className = 'name'; b.textContent = t.t; } t.el = b; box.append(b); } }
function screen(id) { // what the computer shows, just enough to recognize
  const c = room.shotC, x = c.getContext('2d'), W = c.width, H = c.height; x.fillStyle = '#0c0922'; x.fillRect(0, 0, W, H); const g = x.createRadialGradient(W * .66, H * .45, 10, W * .66, H * .45, W * .5); g.addColorStop(0, '#3b2aa8'); g.addColorStop(1, '#0c0922'); x.fillStyle = g; x.fillRect(0, 0, W, H); const r = (a, b, w, h, q, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, w, h, q); x.fill(); };
  if (id === 'cable' && os === 'win') { r(W - 262, 0, 262, H, 0, '#23232c'); x.font = '600 20px Figtree,system-ui'; ['PC screen only', 'Duplicate', 'Extend', 'Second screen only'].forEach((t, i) => { const y = 74 + i * 76; if (i === 2) r(W - 250, y - 34, 238, 62, 10, '#2c6fd6'); r(W - 236, y - 16, 34, 24, 4, i === 2 ? '#fff' : '#8f95b8'); x.fillStyle = '#fff'; x.fillText(t, W - 188, y + 4); }); }
  else if (id === 'cable') { x.fillStyle = '#eceaf4'; x.fillRect(0, 0, W, H); r(190, 90, 120, 76, 8, '#8f95b8'); r(330, 78, 150, 94, 8, '#2c6fd6'); r(150, 220, 380, 44, 12, '#fff'); x.fillStyle = '#1c1722'; x.font = '600 21px Figtree,system-ui'; x.fillText('Use as', 170, 249); x.textAlign = 'right'; x.fillText('Extended display', 512, 249); x.textAlign = 'left'; }
  else { r(22, 150, 270, 228, 34, '#0c0922'); x.fillStyle = '#dbeaff'; x.font = "34px 'Bagel Fat One',system-ui"; x.fillText(({ gear: 'FlowScape', projector: 'FlowScape', light: 'Open the light', camera: 'Aim camera', scan: 'Read shape', walls: 'Fits?', pick: 'Objects', flow: 'Opus', keep: 'Den', more: 'The sky' })[id], 42, 208); for (let i = 0; i < 3; i++) r(42, 228 + i * 16, 210 - i * 34, 7, 4, '#57528f'); r(42, 308, 150, 46, 23, '#6ff0b0'); }
  room.shotT.needsUpdate = true; }
const tween = (k, to, f) => { now[k] = now[k] === undefined || still ? to : now[k] + (to - now[k]) * f; return now[k]; };
function frame(t) {
  requestAnimationFrame(frame); if (!room || document.hidden) return; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; const s = LOOK[ids[at]], R = room.R, G = region(), d = D, val = v => typeof v === 'function' ? v(d) : v, f = 1 - Math.exp(-dt * 3.4);
  const pr = Math.min(devicePixelRatio || 1, narrow() ? 2 : 1.75) * quality; if (R.domElement.width !== Math.round(G.W * pr) || R.domElement.height !== Math.round(G.H * pr)) { R.setPixelRatio(pr); R.setSize(G.W, G.H, false); }
  // stand far enough back that what matters fits beside the words
  const cam = room.cam; cam.fov = tween('fov', s.fov || 34, f); const tn = Math.tan((s.fov || 34) * Math.PI / 360), hh = val(s.h), ww = val(s.w), dist = s.dist || Math.max(hh / (2 * tn * G.h / G.H), ww / (2 * tn * G.w / G.H)), a = s.az * Math.PI / 180, e = s.el * Math.PI / 180, c = s.at(d), sway = still ? 0 : Math.sin(t / 5200) * .035, to = new T.Vector3(...c), pos = to.clone().add(new T.Vector3(Math.sin(a + sway) * Math.cos(e), Math.sin(e), Math.cos(a + sway) * Math.cos(e)).multiplyScalar(dist));
  if (!V) V = { pos: pos.clone(), to: to.clone(), dx: 0, dy: 0 }; else { V.pos.lerp(pos, still ? 1 : f); V.to.lerp(to, still ? 1 : f); } V.pos.y = Math.max(.25, V.pos.y); cam.aspect = G.W / G.H; cam.position.copy(V.pos); cam.lookAt(V.to); cam.setViewOffset(G.W, G.H, G.W / 2 - G.cx, G.H / 2 - G.cy, G.W, G.H); cam.updateMatrixWorld();
  room.S.fog.near = dist + 1.5; room.S.fog.far = dist + 7;
  room.lamp.intensity = tween('lamp', s.lamp, f); room.hemi.intensity = tween('hemi', s.hemi, f); room.rim.intensity = tween('rim', s.rim, f); room.beam.intensity = tween('beam', s.beam || 0, f); room.coneM.opacity = tween('cone', s.cone || 0, f); room.seeM.opacity = tween('see', s.see || 0, f); room.dims.visible = s.p === 'desk' || ids[at] === 'camera'; room.lens.material.color.set(s.p === 'off' ? '#1b2440' : '#b9c6ff');
  if (still ? pic.mix < 1 || pic.show !== shown : (busy ^= 1) || pic.mix < 1) { pic.draw(still ? .5 : dt * 2); shown = pic.show; }
  const k = (t / 2600) % 1; room.pulse.visible = ids[at] === 'cable'; if (room.pulse.visible) room.pulse.position.copy(room.path[Math.floor(k * (room.path.length - 1))]);
  // the camera's own view goes in the card, next to the slider that moves it
  if (s.eye && !see) { const w = Math.min(G.W, 400), h = Math.round(w * 9 / 16), c = $('#eye'), keep = [room.help, room.phone, room.tripod]; keep.forEach(o => { o.visible = false; }); R.setScissorTest(true); R.setScissor(0, 0, w, h); R.setViewport(0, 0, w, h); R.render(room.S, room.lookcam); c.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - h * pr, w * pr, h * pr, 0, 0, c.width, c.height); R.setScissorTest(false); keep.forEach(o => { o.visible = true; }); }
  R.setViewport(0, 0, G.W, G.H); R.render(room.S, cam);
  if (ids[at] === 'scan' && pic.phase !== said_) { said_ = pic.phase; $$('#phases span').forEach(e => e.classList.toggle('on', e.dataset.ph === said_ || said_ === 'photo')); }
  const W = d / THROW; for (const g of room.tags) { if (!g.el) continue; if (!g.t) { const w = g.k === 'far' ? far(d) : g.k === 'wide' ? `${far(W)} wide` : near(side * d); if (g.el.textContent !== w) g.el.textContent = w; } const v = g.p.clone().project(cam), X = (v.x * .5 + .5) * G.W, Y = (.5 - v.y * .5) * G.H, w = g.el.offsetWidth / 2 + 6, on = v.z < 1 && Y > -40 && Y < G.H + 60; g.el.style.opacity = on && g.el.textContent !== 'none' ? 1 : 0; g.el.style.transform = `translate(${clamp(X, w, G.W - w).toFixed(1)}px,${clamp(Y, narrow() ? 24 : 78, G.H - (narrow() ? 46 : 24)).toFixed(1)}px) translate(-50%,-50%)`; }
  slow = slow * .95 + (dt > .034 ? 1 : 0) * .05; if (slow > .8 && quality > .55 && t - tuned > 1500) { quality *= .8; tuned = t; slow = 0; }
}
let quality = 1, slow = 0, tuned = 0, said_ = '';
$('#view').addEventListener('click', e => { if (ids[at] !== 'pick' || !room) return; const G = region(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(e.clientX / G.W * 2 - 1, 1 - e.clientY / G.H * 2), room.cam); const hit = ray.intersectObjects(Object.values(room.w).flat(), false)[0]; if (hit) { pic.tap(hit.object.userData.name); $('.hint').textContent = pic.on.size === room.names.length ? 'Everything is lit again.' : pic.on.has(hit.object.userData.name) ? 'Lit again. Tap it once more to put it out.' : 'That one is out. Tap it again to light it.'; } });

// ---- the code that opens this page on a phone, drawn from its rows
const QR = 'M0 0h7v1h-7zM9 0h2v1h-2zM12 0h1v1h-1zM14 0h1v1h-1zM16 0h4v1h-4zM22 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM10 1h3v1h-3zM15 1h1v1h-1zM18 1h1v1h-1zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM9 2h4v1h-4zM15 2h1v1h-1zM17 2h1v1h-1zM20 2h1v1h-1zM22 2h1v1h-1zM24 2h3v1h-3zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM9 3h1v1h-1zM11 3h3v1h-3zM18 3h1v1h-1zM22 3h1v1h-1zM24 3h3v1h-3zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM10 4h2v1h-2zM14 4h2v1h-2zM22 4h1v1h-1zM24 4h3v1h-3zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM12 5h1v1h-1zM15 5h1v1h-1zM17 5h4v1h-4zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h7v1h-7zM10 7h4v1h-4zM15 7h6v1h-6zM0 8h1v1h-1zM3 8h1v1h-1zM5 8h2v1h-2zM8 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM14 8h1v1h-1zM21 8h1v1h-1zM23 8h1v1h-1zM0 9h1v1h-1zM2 9h1v1h-1zM4 9h2v1h-2zM10 9h1v1h-1zM13 9h1v1h-1zM16 9h3v1h-3zM20 9h3v1h-3zM25 9h1v1h-1zM28 9h1v1h-1zM1 10h1v1h-1zM6 10h1v1h-1zM8 10h2v1h-2zM11 10h1v1h-1zM13 10h2v1h-2zM16 10h4v1h-4zM21 10h3v1h-3zM25 10h3v1h-3zM1 11h1v1h-1zM3 11h3v1h-3zM10 11h4v1h-4zM15 11h2v1h-2zM18 11h1v1h-1zM21 11h1v1h-1zM23 11h1v1h-1zM26 11h2v1h-2zM0 12h5v1h-5zM6 12h2v1h-2zM9 12h2v1h-2zM12 12h1v1h-1zM14 12h1v1h-1zM17 12h1v1h-1zM19 12h4v1h-4zM25 12h1v1h-1zM27 12h2v1h-2zM8 13h7v1h-7zM17 13h1v1h-1zM19 13h1v1h-1zM21 13h1v1h-1zM0 14h1v1h-1zM2 14h1v1h-1zM4 14h3v1h-3zM8 14h4v1h-4zM13 14h2v1h-2zM16 14h1v1h-1zM18 14h1v1h-1zM20 14h1v1h-1zM22 14h2v1h-2zM25 14h4v1h-4zM1 15h1v1h-1zM3 15h1v1h-1zM5 15h1v1h-1zM10 15h1v1h-1zM12 15h1v1h-1zM15 15h4v1h-4zM20 15h1v1h-1zM24 15h2v1h-2zM27 15h1v1h-1zM0 16h1v1h-1zM2 16h1v1h-1zM5 16h2v1h-2zM10 16h4v1h-4zM16 16h2v1h-2zM19 16h3v1h-3zM27 16h1v1h-1zM2 17h3v1h-3zM7 17h1v1h-1zM9 17h1v1h-1zM12 17h3v1h-3zM16 17h1v1h-1zM21 17h3v1h-3zM25 17h1v1h-1zM28 17h1v1h-1zM0 18h1v1h-1zM3 18h1v1h-1zM6 18h4v1h-4zM11 18h2v1h-2zM14 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM22 18h3v1h-3zM27 18h2v1h-2zM2 19h1v1h-1zM8 19h1v1h-1zM14 19h2v1h-2zM17 19h3v1h-3zM21 19h1v1h-1zM23 19h2v1h-2zM27 19h2v1h-2zM0 20h1v1h-1zM5 20h2v1h-2zM16 20h1v1h-1zM20 20h5v1h-5zM26 20h1v1h-1zM8 21h2v1h-2zM11 21h1v1h-1zM14 21h1v1h-1zM16 21h3v1h-3zM20 21h1v1h-1zM24 21h1v1h-1zM26 21h3v1h-3zM0 22h7v1h-7zM12 22h1v1h-1zM16 22h1v1h-1zM18 22h1v1h-1zM20 22h1v1h-1zM22 22h1v1h-1zM24 22h1v1h-1zM27 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM8 23h3v1h-3zM12 23h1v1h-1zM14 23h1v1h-1zM20 23h1v1h-1zM24 23h4v1h-4zM0 24h1v1h-1zM2 24h3v1h-3zM6 24h1v1h-1zM9 24h2v1h-2zM12 24h1v1h-1zM17 24h1v1h-1zM20 24h5v1h-5zM27 24h2v1h-2zM0 25h1v1h-1zM2 25h3v1h-3zM6 25h1v1h-1zM8 25h1v1h-1zM10 25h2v1h-2zM17 25h1v1h-1zM19 25h9v1h-9zM0 26h1v1h-1zM2 26h3v1h-3zM6 26h1v1h-1zM11 26h4v1h-4zM17 26h1v1h-1zM19 26h2v1h-2zM24 26h3v1h-3zM28 26h1v1h-1zM0 27h1v1h-1zM6 27h1v1h-1zM11 27h3v1h-3zM16 27h5v1h-5zM22 27h2v1h-2zM27 27h1v1h-1zM0 28h7v1h-7zM8 28h1v1h-1zM10 28h1v1h-1zM13 28h1v1h-1zM15 28h1v1h-1zM17 28h2v1h-2zM20 28h1v1h-1zM22 28h2v1h-2zM25 28h1v1h-1zM27 28h1v1h-1z';
// the square code that takes these steps along on a phone, and tells it which computer they are for
async function code() {
  const q = $('#qr'); if (os !== 'win') { q.setAttribute('viewBox', '0 0 29 29'); q.innerHTML = QR ? `<path fill="#0c0922" d="${QR}"/>` : ''; return; }
  try { const { default: make } = await import('../kessler/vendor/qrcode.js'), c = make(0, 'M'); c.addData('https://linglab.org/flowscape/setup/?on=windows'); c.make(); const n = c.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (c.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; if (os !== 'win') return; q.setAttribute('viewBox', `0 0 ${n} ${n}`); q.innerHTML = `<path fill="#0c0922" d="${d}"/>`; } catch { /* the other one still opens the page */ }
}

said(); use(os); go(Math.max(0, ids.indexOf(location.hash.slice(1))), { quiet: true });
try { room = new Room($('#view'), { small: narrow(), still }); room.pc = os === 'win'; pic = new Picture(room); room.D = D; room.side = side; room.place(); show(ids[at]); document.fonts?.ready.then(() => screen(ids[at])); requestAnimationFrame(frame); } catch (x) { console.warn(x); $('#view').hidden = true; $$('.try.view figure,.hint').forEach(e => e.remove()); $$('.try.view').forEach(e => e.classList.remove('view')); }
if (window.opener) $('#toapp').hidden = true;   // opened beside the app, which is still there
window.__setup = { go, get room() { return room; }, get pic() { return pic; }, ids };
