import { Engine, SCENES, ORDER, BUILDS, FIGURES, FRACTALS, WASHES, PALETTES, DEFAULTS } from './engine.js';
import { Room } from './sim.js';
import { scan, CameraEye } from './scan.js';
import { growRegion } from './decode.js';
import { Ear } from './ear.js';
import { MODE_NAMES } from './codered.js';

const $ = s => document.querySelector(s), body = document.body, card = $('#card'), stage = $('#stage'), cam = $('#cam'), paint = $('#paint');
const phone = matchMedia('(max-width:640px)').matches, touch = matchMedia('(pointer:coarse)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('gf-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('gf-' + k, JSON.stringify(v)); } catch { /* private window */ } } };

const S = { step: 'hello', pretend: false, light: null, surface: null, cams: [], camId: '', tool: 'tap', last: null, msg: '', undo: [] };
const look = { ...DEFAULTS, ...store.get('look2', {}), hush: DEFAULTS.hush, ...store.get('look3', {}) };
if (!store.get('look3', {}).layers) look.layers = { [look.scene ?? 18]: 1 }; delete look.scene; look.layers = { ...look.layers }; delete look.layers[6]; if (!PALETTES[look.palette]) look.palette = DEFAULTS.palette;
const lit = () => ORDER.filter(i => look.layers[i] > 0), has = (...k) => lit().some(i => k.some(s => s.includes(i)));
const scanOpt = { cell: 4, frames: 2, settle: 0, threshold: .12, ...store.get('scan', {}) };
const ear = new Ear(); ear.onend = () => { S.msg = 'The sound stopped.'; render(); };
let set0 = 0, room = null, E = null, win = null, stream = null, cancel = false, videoEl = null;

// ---- the opening screen is the same engine, on an imaginary wall
function fit(c, max = 1280) { const w = c.clientWidth, h = c.clientHeight, k = Math.min(devicePixelRatio, max / Math.max(w, h)); const W = Math.round(w * k), H = Math.round(h * k); if (W && H && (c.width !== W || c.height !== H)) { c.width = W; c.height = H; } }
const fresh = () => { const c = $('#stage').cloneNode(); $('#stage').replaceWith(c); return c; };
function dropRoom() { if (!room) return; room.e.stop(); for (const x of [room.gl, room.e.gl]) x.g.getExtension('WEBGL_lose_context')?.loseContext(); room = null; if (S.pretend) E = null; fresh(); }
function makeRoom() {
  dropRoom(); const c = fresh(); fit(c, phone ? 1000 : 1500); const p = document.createElement('canvas'); p.width = 1280; p.height = 720;
  const asp = Math.max(.8, Math.min(2, c.clientWidth / c.clientHeight)), w = asp > 1.2 ? 960 : 720, h = Math.round(w / asp);
  const e = new Engine(p, { simW: phone ? 360 : 480, state: { ...look } }); room = new Room(c, e, { w, h, set: set0 }); e.after = () => room?.show(); return e;
}
// the opening screen is the pretend chapel, already lit
function background() { S.pretend = false; set0 = 0; const e = makeRoom(); e.set({ layers: { 18: 1 }, palette: 'Night chapel', drift: false }); e.order = []; e.snap(); e.ear = ear; e.setSurface(room.known()); e.cycle = 9; e.play(); e.start(touch ? 40 : 60); }
addEventListener('resize', () => { if (room) fit($('#stage'), 1500); });

function pretend() { closeLight(); S.pretend = true; S.surface = null; E = makeRoom(); E.start(touch ? 40 : 60); wire(E); go('scan'); }
function wire(e) { e.ear = ear; e.onscene = L => { look.layers = { ...L }; store.set('look3', look); if (S.step === 'flow') render(); }; if (videoEl) e.setVideo(videoEl); }

// ---- the real projector window
window.gfAttach = (engine, w) => { win = w; E = engine; S.pretend = false; Object.assign(E.s, look); E.snap(); wire(E); if (S.surface) { E.setSurface(S.surface); if (['flow', 'shape', 'music'].includes(S.step)) E.play(); } };
window.gfLight = l => {
  const was = S.light; S.light = l; if (!l) { E = S.pretend ? E : null; win = null; }
  if (l && S.surface && was && (was.w !== l.w || was.h !== l.h) && !S.pretend) S.msg = 'The projector window changed size, so the old scan may be off. Scan again if the light looks shifted.';
  if (['light', 'flow', 'music', 'scan'].includes(S.step)) render();
};
window.gfKey = k => key(k);
async function openLight() {
  dropRoom();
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
  } catch (e) { stream = null; S.msg = e.name === 'NotAllowedError' ? 'The camera is blocked. Allow it from the icon in the address bar, then try again.' : 'No camera answered. Check that nothing else is using it, then try again.'; }
  render();
}

// ---- scan
function chime(ok) { try { const a = new AudioContext(), t = a.currentTime; (ok ? [392, 494, 587, 880] : [294, 247]).forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .16); g.gain.linearRampToValueAtTime(.09, t + i * .16 + .03); g.gain.exponentialRampToValueAtTime(.0004, t + i * .16 + 1.6); o.connect(g).connect(a.destination); o.start(t + i * .16); o.stop(t + i * .16 + 1.7); }); setTimeout(() => a.close(), 3000); } catch { /* silent */ } }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function doScan() {
  cancel = false; S.msg = ''; const d = $('#dark'), m = $('#darkmsg'), i = $('#dark i'); d.hidden = false; d.classList.toggle('pretend', S.pretend); body.classList.add('scanning'); i.style.width = 0;
  try {
    if (!S.pretend) { E.pattern({ kind: 'black' }); for (let k = 5; k > 0 && !cancel; k--) { m.textContent = `Hands off in ${k}`; await sleep(1000); } }
    if (cancel) throw new Error('cancelled');
    const eye = S.pretend ? room.eye : new CameraEye(cam);
    const { surface } = await scan(E, eye, { ...scanOpt, cancelled: () => cancel, onProgress: (f, t) => { i.style.width = f * 100 + '%'; m.textContent = t; } });
    S.surface = surface; S.haloed = false; S.undo = []; E.setSurface(surface); Object.assign(E.s, look); E.snap(); E.play(); if (!S.pretend) { chime(true); save(surface); }
    done(); go('shape');
  } catch (e) {
    done(); if (!S.pretend) chime(false); E?.pattern({ kind: 'aim' });
    S.msg = e.message === 'cancelled' ? '' : e.message === 'dark' ? 'The camera could not see the stripes. Darken the room, check that the camera sees the lit area, or bring the projector closer.' : 'The scan stopped: ' + e.message;
    render();
  }
  function done() { d.hidden = true; body.classList.remove('scanning'); }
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
  x.putImageData(im, 0, 0);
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
  if (S.tool === 'halo') { S.undo.pop(); const s = S.surface, m = growRegion(s, p[0], p[1], 1); const had = s.halo[p[1] * s.mw + p[0]]; if (!S.haloed) { S.haloed = true; s.halo = new Uint8Array(m.length); } for (let j = 0; j < m.length; j++) if (m[j]) s.halo[j] = had ? 0 : 255; E.setHalo(s.halo); drawPaint(); }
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
const STEPS = [['light', 'Light'], ['eye', 'Camera'], ['scan', 'Scan'], ['shape', 'Shape'], ['flow', 'Flow'], ['music', 'Music']];
const open = id => id === 'shape' || id === 'flow' || id === 'music' ? !!S.surface && !!E : id === 'scan' ? !!E : !S.pretend;
function go(step) {
  S.step = step; S.msg = step === 'flow' ? S.msg : ''; body.classList.remove('bare'); if (step !== 'flow' && step !== 'music') ear.stop();
  if (step === 'hello') { closeLight(); stream?.getTracks().forEach(t => t.stop()); stream = null; dropRoom(); E = null; S.surface = null; background(); }
  if (step === 'eye') { E?.pattern({ kind: 'aim' }); if (!stream) openCam(); }
  if (step === 'scan') { E?.pattern({ kind: 'aim' }); if (!S.pretend && !stream) return openCam(); }
  if (['shape', 'flow', 'music'].includes(step)) E?.play(); if (step === 'flow' || step === 'music') awake();
  render();
}
const h = (t, ...lines) => `<h1>${t}</h1>${lines.join('')}`;
const VIEW = {
  hello: () => h('Light that knows the stone', `<p>FlowScape learns the shape of a wall, a shelf or a sculpture, then lets slow light move over it like something alive.</p>`,
    touch ? `<p class="small">The real thing needs a Mac with Chrome, a camera and a projector. The pretend room works right here.</p>` : `<p class="small">You need a projector connected as a second display, a camera and a darkish room.</p>`,
    `<div class="row">${touch ? '<button class="go" data-a="pretend">Try the pretend room</button><button class="alt" data-a="light">Set up for real</button>' : '<button class="go" data-a="light">Start flowing</button><button class="alt" data-a="pretend">Try the pretend room</button>'}</div>`),
  light: () => h('Open the light', S.light ? `<div class="state ${S.light.full ? 'ok' : ''}">${S.light.full ? `Filling a ${S.light.w} × ${S.light.h} screen` : 'The window is open but not full screen'}</div>` : '',
    `<p>${S.light ? (S.light.full ? 'Leave that window alone from here on. If it moves, the scan no longer fits.' : 'Drag it onto the projector, then click it once.') : 'Connect the projector with a cable, as a separate display rather than a mirror. Then open the light window.'}</p>`,
    S.light ? '' : `<p class="small">Turn off the projector’s automatic keystone and focus, since they shift the picture later.</p>`,
    `<div class="row">${S.light ? '<button class="go" data-a="eye">Next: camera</button>' : '<button class="go" data-a="open">Open the light window</button>'}</div>`),
  eye: () => h('Aim the camera', `<p>Point it so the whole glowing frame is in view, from about where people will stand. A step to one side of the projector gives the strongest sense of depth.</p>`,
    S.cams.length > 1 ? `<select id="camsel" aria-label="Camera">${S.cams.map((c, i) => `<option value="${i}" ${c.deviceId === S.camId ? 'selected' : ''}></option>`).join('')}</select>` : '',
    `<p class="small" style="margin-top:12px">An iPhone near this Mac can appear in the list as a camera, and is easier to place than a laptop.</p>`,
    `<div class="row"><button class="go" data-a="scan" ${stream ? '' : 'disabled'}>Next: scan</button>${stream ? '' : '<button class="alt" data-a="cam">Try the camera again</button>'}</div>`),
  scan: () => h(S.pretend ? 'Read the stone' : 'Read the shape', `<p>${S.pretend ? `A pretend projector throws stripes at a pretend ${set0 ? 'shelf' : 'chapel'}. A pretend camera works out where each pixel landed.` : 'The projector shows stripes while the camera works out where every pixel lands. This screen goes black and a chime tells you it is done.'}</p>`,
    `<p class="small">The stripes flash. Look away, or skip this, if flashing patterns bother you.</p>`,
    `<div class="row"><button class="go" data-a="doscan" ${E ? '' : 'disabled'}>Scan</button>${!S.pretend && S.last ? '<button class="alt" data-a="last">Use the last scan</button>' : ''}${S.pretend ? `<button class="alt" data-a="swap">${set0 ? 'Use the chapel' : 'Use a shelf'}</button>` : ''}</div>`,
    !E ? '<p class="small" style="margin-top:12px">Open the light window first (step 1).</p>' : ''),
  shape: () => { const s = S.surface, deep = s.reliefPx > 2.2 * s.cell; return h('Pick what glows', `<div class="state ${s.coverage > .1 ? 'ok' : ''}">${Math.round(s.coverage * 100)}% of the view mapped, ${deep ? 'with clear depth' : 'mostly flat'}</div>`,
    `<p>${S.tool === 'tap' ? 'Tap an object to light only that. Tap more to add them.' : S.tool === 'halo' ? 'The bright part gets the halo in Vespers. Tap something else to move it there.' : S.tool === 'add' ? 'Paint where light should go.' : 'Rub out where light should not go.'}</p>`,
    `<div class="scenes" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[['tap', 'Tap'], ['add', 'Paint'], ['rub', 'Erase'], ['halo', 'Halo']].map(([k, n]) => `<button data-tool="${k}" aria-pressed="${S.tool === k}">${n}</button>`).join('')}</div>`,
    `<div class="row"><button class="go" data-a="flow">Let it flow</button><button class="alt" data-a="everything">Everything</button>${S.undo.length ? '<button class="alt" data-a="undo">Undo</button>' : ''}</div>`); },
  flow: () => { const L = lit(), one = L.length === 1; return h(!L.length ? 'Dark' : L.length < 3 ? L.map(i => SCENES[i].name).join(' + ') : `${L.length} layers of light`,
    `<p>${!L.length ? 'Tap a scene to light it.' : one ? SCENES[L[0]].note + '. Tap others to add them on top.' : 'They add up as light. Tap a scene again to take it away.'}</p>`,
    L.length > 1 ? `<div id="mix">${L.map(layerRow).join('')}</div>` : '',
    `<div class="sets" role="group" aria-label="Kind of scene">${SETS.map(([n, k], i) => `<button data-set="${i}" class="${has(k) ? 'lit' : ''}" aria-pressed="${shelf() === i}">${n}</button>`).join('')}</div><div class="scenes">${SETS[shelf()][1].map(sceneBtn).join('')}</div>`,
    `<div class="pals">${Object.entries(PALETTES).map(([n, c]) => `<button data-pal="${n}" aria-label="${n}" title="${n}" aria-pressed="${look.palette === n}" style="background:linear-gradient(100deg,${c.map((v, i) => `${v} ${i * 20}% ${i * 20 + 20}%`).join(',')})"></button>`).join('')}</div>`,
    slider('speed', 'Pace', .1, 3, .05), has([0, 1, 2, 3, 4], FIGURES, BUILDS) ? slider('hush', 'Darkness', 0, 1, .05) : '', has(FRACTALS) ? slider('glow', 'Fractal glow', .2, 2, .05) : '', `<label class="ck"><input type="checkbox" data-k="drift" data-src="look" ${look.drift ? 'checked' : ''}>Drift: swap a layer now and then</label>`, `<div class="row"><button class="go" data-a="music">${ear.kind === 'off' ? 'Next: music' : 'Music: ' + EARS[ear.kind]}</button></div>`); },
  music: () => h('Give it something to hear', `<p>${{ off: 'Beats make snakes swell, feet land and flowers open. In silence they move to a slow breath of their own.', mic: 'Listening to the room. Nothing is recorded, and the microphone goes off when you leave this step and Flow.', song: 'Playing your file.', tab: 'Listening to the tab you shared.', code: 'Ambient music from risk signals. Best with the Code Red scene, but anything can dance to it.' }[ear.kind]}</p>`,
    `<div class="scenes">${Object.entries(EARS).filter(([k]) => k !== 'tab' || (!touch && navigator.mediaDevices?.getDisplayMedia)).map(([k, n]) => `<button data-ear="${k}" aria-pressed="${ear.kind === k}">${n}</button>`).join('')}</div>`,
    ear.kind === 'off' ? '' : '<div id="meter" aria-hidden="true"><i></i><i></i><i></i><b></b></div>',
    ear.kind === 'code' ? `<label class="sl"><span>Threat</span><input type="range" id="threat" min="0" max="1" step=".01" value="${ear.m.code.threat}"><output></output></label><p class="small" id="crs"></p>` : '',
    `<div class="row">${ear.kind === 'song' ? `<button class="alt" data-a="pause">${ear.audio.paused ? 'Play' : 'Pause'}</button>` : ''}<button class="alt" data-a="flow">Back to scenes</button><button class="alt" data-a="bare">Hide this</button></div>`),
};
const EARS = { mic: 'Room microphone', song: 'A song', tab: 'A Chrome tab', code: 'Code Red', off: 'Silence' };
const layerRow = i => `<div class="lay"><label class="sl"><span>${SCENES[i].name}</span><input type="range" id="lay-${i}" data-layer="${i}" min=".05" max="1" step=".05" value="${look.layers[i]}" aria-label="${SCENES[i].name} level"></label><button data-only="${i}" aria-label="Only ${SCENES[i].name}">Only</button></div>`;
const SETS = [['Structures', BUILDS], ['Creatures', FIGURES], ['Fractals', FRACTALS], ['Washes', WASHES]], shelf = () => S.set ??= Math.max(0, SETS.findIndex(([, k]) => has(k)));
const sceneBtn = i => `<button data-scene="${i}" aria-pressed="${look.layers[i] > 0}">${SCENES[i].name}</button>`;
async function hear(kind, file) {
  if (kind === 'song' && !file) return $('#song').click(); S.msg = '';
  try { await ear.listen(kind, file); } catch (e) { S.msg = e.name === 'NotAllowedError' ? (kind === 'tab' ? 'Nothing was shared.' : 'The sound is blocked. Allow it from the icon in the address bar, then try again.') : e.message === 'noaudio' ? 'That share had no sound. Pick a Chrome tab and turn on “Also share tab audio”.' : 'That did not play. Try another source.'; }
  render();
}
$('#song').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) hear('song', f); };
// phones: never leave the microphone on in the background
document.addEventListener('visibilitychange', () => { if (document.hidden && touch && ear.kind !== 'off') { const mic = ear.kind === 'mic'; ear.stop(); if (mic) S.msg = 'The microphone went off when you left.'; render(); } });
(function meter() { requestAnimationFrame(meter); if (S.step !== 'music') return; const el = $('#meter'), m = ear.m; if (el) { ['bass', 'mid', 'high'].forEach((k, i) => { el.children[i].style.transform = `scaleX(${m[k].toFixed(3)})`; }); el.children[3].style.transform = `scale(${(.35 + .65 * m.kick).toFixed(3)})`; }
  const c = m.code, t = $('#crs'); if (c && t) { const T = `D ${MODE_NAMES[c.mode]}, ${c.dark > .6 ? 'dark' : c.dark > .4 ? 'dusky' : 'open'} harmony. Feeds are simulated, except the Doomsday Clock. ${!(look.layers[14] > 0) ? '' : c.cams?.list().length ? 'Cameras: ' + c.cams.list().slice(0, 3).map(q => q.name).join(', ') + '.' : c.camErr ? 'The cameras would not load.' : 'Finding live cameras.'}`; if (t.textContent !== T) t.textContent = T; const o = $('#threat').nextElementSibling, v = Math.round(c.threat * 100) + '%'; if (o.textContent !== v) o.textContent = v; } })();
const slider = (k, n, a, b, s, src = 'look') => { const v = (src === 'look' ? look : scanOpt)[k]; return `<label class="sl"><span>${n}</span><input type="range" id="${src}-${k}" data-k="${k}" data-src="${src}" min="${a}" max="${b}" step="${s}" value="${v}"><output>${+(+v).toFixed(3)}</output></label>`; };

function render() {
  const st = S.step; body.dataset.step = st; body.classList.toggle('cam', !S.pretend && !!stream && ['eye', 'scan', 'flow', 'music'].includes(st)); body.classList.toggle('paint', st === 'shape'); body.classList.toggle('free', st === 'hello');
  const y = card.scrollTop; card.innerHTML = VIEW[st]() + (S.msg ? `<p class="small" role="status" style="color:var(--sun);margin-top:14px"></p>` : ''); if (S.msg) card.lastElementChild.textContent = S.msg; card.scrollTop = y;
  const sel = $('#camsel'); if (sel) { [...sel.options].forEach((o, i) => { o.textContent = S.cams[i].label || `Camera ${i + 1}`; }); sel.onchange = () => openCam(S.cams[sel.value].deviceId); }
  $('#dots').innerHTML = st === 'hello' ? '' : STEPS.map(([id, n], i) => `<button data-step="${id}" ${id === st ? 'aria-current="step"' : ''} ${open(id) ? '' : 'disabled'} aria-label="Step ${i + 1}: ${n}">${i + 1}<span>${n}</span></button>`).join('');
  if (st === 'shape') drawPaint(); if (!$('#work').hidden) workshop();
}
const ACT = {
  pretend, light: () => go('light'), open: openLight, eye: () => go('eye'), cam: () => openCam(), scan: () => go('scan'), doscan: doScan, flow: () => go('flow'), music: () => go('music'), bare: () => body.classList.add('bare'), pause: () => { const a = ear.audio; if (a) a.paused ? a.play() : a.pause(); render(); },
  last: () => { const s = S.last, z = E.size(); S.surface = s; E.setSurface(s); Object.assign(E.s, look); E.snap(); E.play(); go('shape'); S.msg = `From ${new Date(s.when).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}. It only fits if nothing has moved${s.projW !== z.width || s.projH !== z.height ? ', and the projector window is a different size now' : ''}.`; render(); },
  everything: () => { keep(); apply(all()); render(); }, undo: () => { const m = S.undo.pop(); if (m) apply(m); render(); }, swap: () => { set0 = 1 - set0; pretend(); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.a) ACT[d.a](); else if (d.step) go(d.step); else if (d.tool) { S.tool = d.tool; render(); }
  else if (d.scene) { const i = +d.scene, on = look.layers[i] > 0; if (i === 6 && !on && !videoEl) $('#file').click(); else { layer(i, on ? 0 : 1); if (i === 14 && !on && ear.kind === 'off') hear('code'); } }
  else if (d.set) { S.set = +d.set; render(); }
  else if (d.only) { set({ layers: { [d.only]: look.layers[d.only] } }); render(); }
  else if (d.ear) hear(d.ear);
  else if (d.pal) { set({ palette: d.pal }); render(); }
});
document.addEventListener('click', e => { if (e.target.id === 'stage' && (S.step === 'flow' || S.step === 'music')) body.classList.toggle('bare'); });
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'threat') { ear.m.code.threat = +t.value; return; } if (t.dataset.layer) { set({ layers: { ...look.layers, [t.dataset.layer]: +t.value } }); return; } const k = t.dataset.k; if (!k) return; const v = t.type === 'checkbox' ? t.checked : +t.value;
  if (t.dataset.src === 'scan') { scanOpt[k] = v; store.set('scan', scanOpt); } else set({ [k]: v });
  const o = t.parentElement.querySelector('output'); if (o) o.textContent = +(+v).toFixed(3);
});
function key(k) {
  if (S.step !== 'flow' && S.step !== 'music') return;
  if (k === 'ArrowRight' || k === 'ArrowLeft') { const O = ORDER.filter(i => i !== 14 && (i !== 6 || videoEl)); const now = E?.order.at(-1), L = { ...look.layers }, v = L[now] || 1; let n = O.indexOf(now); do n = (n + (k === 'ArrowRight' ? 1 : O.length - 1) + O.length) % O.length; while (L[O[n]] > 0 && O[n] !== now); delete L[now]; L[O[n]] = v; set({ layers: L }); render(); }
  if (k === ' ') { const P = Object.keys(PALETTES); set({ palette: P[(P.indexOf(look.palette) + 1) % P.length] }); render(); }
}
addEventListener('keydown', e => { if (!/INPUT|SELECT|BUTTON/.test(e.target.tagName)) key(e.key); });

// ---- workshop: every control, for people who want it
function workshop() {
  const ck = (k, n) => `<label class="ck"><input type="checkbox" data-k="${k}" data-src="look" ${look[k] ? 'checked' : ''}>${n}</label>`, s = S.surface;
  $('#knobs').innerHTML = `<h3>Movement</h3>${slider('speed', 'Pace', .1, 3, .05)}${slider('scale', 'Pattern size', .3, 3, .05)}${slider('edges', 'Edge glow', 0, 1, .05)}${slider('hush', 'Darkness', 0, 1, .05)}${slider('build', 'Building speed', .2, 3, .05)}${slider('trail', 'Trails', 0, 3, .05)}${slider('reveal', 'Light on edges', 0, 2, .05)}${slider('stars', 'Stars', 0, 2, .05)}${slider('glow', 'Fractal glow', .2, 2, .05)}${slider('react', 'Music pull', 0, 1.5, .05)}${slider('driftEvery', 'Drift, seconds', 15, 300, 5)}
  <h3>Relief</h3>${slider('relief', 'Depth', 0, 2.5, .05)}${ck('flip', 'Swap near and far')}
  <h3>Light</h3>${slider('brightness', 'Brightness', .1, 2, .05)}${slider('gamma', 'Gamma', .5, 1.8, .05)}${slider('comp', 'Cancel colour', 0, 1, .05)}${slider('outside', 'Spill outside', 0, 1, .05)}${slider('feather', 'Soft edge', 0, 1, .05)}
  <h3>Line it up</h3>${slider('nudgeX', 'Left, right', -.1, .1, .001)}${slider('nudgeY', 'Up, down', -.1, .1, .001)}${slider('zoom', 'Stretch', .8, 1.2, .002)}
  <h3>Next scan</h3>${slider('cell', 'Finest stripe', 2, 16, 2, 'scan')}${slider('frames', 'Frames each', 1, 8, 1, 'scan')}${slider('settle', 'Lag, ms', 0, 700, 10, 'scan')}${slider('threshold', 'Reject below', .02, .5, .01, 'scan')}
  <p class="small">Lag 0 measures it for you. A wider stripe helps a blurry camera; more frames help a dark room.</p>
  ${s ? `<h3>Last scan</h3><p class="small">${s.projW} × ${s.projH} projector pixels, stripes read down to ${s.cell} px, ${s.lag ? s.lag + ' ms wait, ' : ''}stripe contrast ${Math.round(s.peak)} of 255, parallax ${Math.round(s.reliefPx)} px.</p>` : ''}
  <div class="row"><button class="alt" id="reset">Reset the look</button></div>`;
  $('#reset').onclick = () => { const { layers, ...r } = DEFAULTS; set(r); render(); workshop(); };
}
$('#shop').onclick = () => { const w = $('#work'); w.hidden = !w.hidden; if (!w.hidden) workshop(); };
$('#workx').onclick = () => { $('#work').hidden = true; if (S.step !== 'hello') render(); };
$('#home').onclick = () => go('hello');
addEventListener('pagehide', closeLight);

window.__gf = { S, look, get E() { return E; }, get room() { return room; } };
try { background(); render(); } catch (e) { card.innerHTML = '<h1>No WebGL here</h1><p>FlowScape needs a browser with WebGL 2, such as a recent Chrome or Safari.</p>'; console.error(e); }
