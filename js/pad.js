// A game controller. Any standard one works through the browser's Gamepad API. In desktop Chrome a PS5 DualSense can also lend its touchpad, its light and its triggers, once the person allows it (WebHID).
// Report layouts follow the Linux kernel's hid-playstation driver.
const NAMES = ['cross', 'circle', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2', 'create', 'options', 'l3', 'r3', 'up', 'down', 'left', 'right', 'ps', 'pad'];
const RAW = [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, -1, -1, -1, 12, 13];   // a DualSense in a browser that does not remap it
const SONY = 0x054c, MODELS = [0x0ce6, 0x0df2], clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const SHAPES = { cross: '<path d="M6 6l12 12M18 6L6 18"/>', circle: '<circle cx="12" cy="12" r="7"/>', square: '<path d="M6 6h12v12H6z"/>', triangle: '<path d="M12 5l8 14H4z"/>' }, LETTERS = { cross: 'A', circle: 'B', square: 'X', triangle: 'Y', l1: 'LB', r1: 'RB', l2: 'LT', r2: 'RT', options: 'Menu' }, WORDS = { l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', options: 'Options', stick: 'Left stick', look: 'Right stick', pad: 'Touchpad' };

export class Pad {
  constructor() {
    this.now = {}; this.was = {}; this.held = {}; this.l = { x: 0, y: 0, m: 0 }; this.r = { x: 0, y: 0, m: 0 }; this.l2 = this.r2 = 0; this.drag = null; this.hid = null; this.live = false; this.sony = true; this.used = 0; this.on = null; this.onmeet = null; this.onleave = null; this.buzz = { s: 0, w: 0, until: 0 }; this.lamp = [40, 60, 130]; this.R2 = this.L2 = null; this.finger = null;
    if (!navigator.getGamepads) return; addEventListener('gamepadconnected', e => this.meet(e.gamepad)); addEventListener('gamepaddisconnected', () => { if (![...navigator.getGamepads()].some(Boolean)) this.leave(); });
    if ([...navigator.getGamepads()].some(Boolean)) this.meet([...navigator.getGamepads()].find(Boolean));
  }
  meet(g) {
    this.sony = /054c|dualsense|dualshock|playstation|wireless controller/i.test(g.id) || !/xbox|045e|xinput|nintendo|057e/i.test(g.id); this.edge = /0df2/i.test(g.id); if (this.live) return; this.live = true; this.g = g; this.last = performance.now(); document.body.classList.add('padded'); this.onmeet?.(this);
    if (this.sony) navigator.hid?.getDevices?.().then(d => { const q = d.find(x => x.vendorId === SONY && MODELS.includes(x.productId)); if (q && !this.hid) this.wire(q); }).catch(() => {});
    const f = t => { if (!this.live) return; requestAnimationFrame(f); this.poll(Math.min(.05, (t - this.last) / 1000), t); this.last = t; }; requestAnimationFrame(f);
  }
  leave() { this.live = false; this.hid = null; document.body.classList.remove('padded'); this.onleave?.(); }

  poll(dt, t) {
    const g = [...navigator.getGamepads()].filter(Boolean).sort((a, b) => b.timestamp - a.timestamp)[0]; if (!g) return; const std = g.mapping === 'standard', B = i => { const b = g.buttons[std ? i : RAW[i]]; return b ? (typeof b === 'number' ? b : Math.max(b.value, b.pressed ? 1 : 0)) : 0; };
    this.was = this.now; const n = this.now = {}; NAMES.forEach((k, i) => { n[k] = B(i) > (k === 'l2' || k === 'r2' ? .45 : .5); }); this.l2 = B(6); this.r2 = B(7);
    if (!std && g.axes.length > 9) { const h = Math.round((g.axes[9] + 1) * 3.5); if (h >= 0 && h < 8) { n.up = h === 7 || h < 2; n.right = h > 0 && h < 4; n.down = h > 2 && h < 6; n.left = h > 4 && h < 8; } }
    const stick = (x, y) => { x = x || 0; y = y || 0; const m = Math.hypot(x, y), q = clamp((m - .14) / .80); return m > .14 ? { x: x / m, y: -y / m, m: q } : { x: 0, y: 0, m: 0 }; }; this.l = stick(g.axes[0], g.axes[1]); this.r = stick(g.axes[2], g.axes[std ? 3 : 5]);
    // a finger on the touchpad moves the pen by as much as it moves, wherever it was put down
    if (!this.hid && g.touches?.length) { const q = g.touches[0]; this.slide(q.touchId, (q.position[0] + 1) / 2, (q.position[1] + 1) / 2); } else if (!this.hid) this.finger = null;
    if (NAMES.some(k => n[k]) || this.l.m || this.r.m || this.drag) this.used = t; this.g = g; this.on?.(this, dt); this.drag = null; if (this.hid) this.send(t);
  }
  slide(id, x, y) { const f = this.finger; if (f && f.id === id) { this.drag ||= { x: 0, y: 0 }; this.drag.x += x - f.x; this.drag.y += y - f.y; } this.finger = { id, x, y }; }
  hit(k) { return !!this.now[k] && !this.was[k]; }
  // pressed, then again and again while it is held: for walking through menus
  again(k, dt) { if (!this.now[k]) { this.held[k] = 0; return false; } const a = this.held[k] || 0, b = this.held[k] = a + dt; return a === 0 || (b > .38 && Math.floor((b - .38) / .11) !== Math.floor((a - .38) / .11)); }
  // one step in a direction, from the cross or a pushed stick
  step(dt, stick = true) { const s = this.l, way = stick && s.m > .55 ? (Math.abs(s.x) > Math.abs(s.y) ? (s.x > 0 ? 'right' : 'left') : s.y > 0 ? 'up' : 'down') : null; for (const k of ['up', 'down', 'left', 'right']) { const v = this.now[k]; this.now[k] = v || way === k; const go = this.again(k, dt); this.now[k] = v; if (go) return k; } return null; }

  // ---- what it gives back: two motors, and for a DualSense a light and two triggers
  rumble(strong, weak = strong, ms = 90) {
    if (!this.live || document.hidden) return; const t = performance.now(), b = this.buzz; if (t < b.until && strong + weak < (b.s + b.w) * .9) return; Object.assign(b, { s: strong, w: weak, until: t + ms }); if (this.hid) return; const v = this.g?.vibrationActuator; try { if (v?.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strong), weakMagnitude: clamp(weak) })?.catch?.(() => {}); else this.g?.hapticActuators?.[0]?.pulse?.(clamp((strong + weak) / 2), ms); } catch { /* not every one can */ }
  }
  // whether a finger on its touchpad can be felt at all
  get feels() { return this.live && (!!this.hid || !!this.g?.touches); }
  get more() { return this.live && this.sony && !this.hid && 'hid' in navigator; }
  // must be called from a click: the browser asks which controller
  async extras() { const d = await navigator.hid.requestDevice({ filters: MODELS.map(productId => ({ vendorId: SONY, productId })) }); if (!d.length) return false; await this.wire(d.find(x => x.collections.some(c => c.usagePage === 1 && c.usage === 5)) || d[0]); return !!this.hid; }
  async wire(d) {
    try {
      if (!d.opened) await d.open(); this.far = d.collections.some(c => (c.outputReports || []).some(r => r.reportId === 0x31)); if (this.far) await d.receiveFeatureReport(0x05).catch(() => {});   // asking for this wakes the full reports over Bluetooth
      this.hid = d; this.seq = 0; this.sent = ''; this.woke = false; d.oninputreport = e => { const o = e.reportId === 0x31 ? 1 : 0, v = e.data; if ((e.reportId !== 0x31 && e.reportId !== 0x01) || v.byteLength < o + 40) return; const c = v.getUint8(o + 32); if (c & 0x80) { this.finger = null; return; } const b = v.getUint8(o + 34); this.slide(c & 0x7f, (v.getUint8(o + 33) | (b & 15) << 8) / 1920, (b >> 4 | v.getUint8(o + 35) << 4) / 1080); };
      navigator.hid.addEventListener('disconnect', e => { if (e.device === d) { this.hid = null; this.onwire?.(); } }); this.onwire?.();
    } catch (e) { console.warn('controller', e); this.hid = null; }
  }
  // the light, the motors and both triggers go out together, and only when something changed
  send(t) {
    const b = this.buzz, on = t < b.until, c = new Uint8Array(47), key = [on ? Math.round(b.s * 255) : 0, on ? Math.round(b.w * 255) : 0, ...this.lamp.map(v => clamp(Math.round(v / 4) * 4, 0, 255)), ...(this.R2 || [5]), 'l', ...(this.L2 || [5])].join(); if (key === this.sent || this.busy || t - (this.at || 0) < 24) return; this.sent = key; this.at = t;
    c[0] = 0x0f; c[1] = 0x04; c[2] = on ? clamp(b.w) * 255 : 0; c[3] = on ? clamp(b.s) * 255 : 0; c.set(this.R2 || [5], 10); c.set(this.L2 || [5], 21); if (!this.woke) { c[38] = 0x02; c[41] = 0x02; this.woke = true; this.sent = ''; }   /* the first message ends its own blue glow */ c[44] = clamp(this.lamp[0], 0, 255); c[45] = clamp(this.lamp[1], 0, 255); c[46] = clamp(this.lamp[2], 0, 255);
    let id = 0x02, out = c; if (this.far) { id = 0x31; out = new Uint8Array(77); out[0] = (this.seq++ & 15) << 4; out[1] = 0x10; out.set(c, 2); new DataView(out.buffer).setUint32(73, crc([0xa2, 0x31, ...out.subarray(0, 73)]), true); }
    this.busy = true; this.hid.sendReport(id, out).catch(() => { this.hid = null; }).finally(() => { this.busy = false; });
  }
  // how a button is written: shapes for PlayStation, letters for the rest
  sign(k) { return this.sony && SHAPES[k] ? `<svg class="key" viewBox="0 0 24 24" role="img" aria-label="${k}">${SHAPES[k]}</svg>` : `<b class="key">${(!this.sony && LETTERS[k]) || WORDS[k] || k}</b>`; }
}
let table; export const crc = a => { table ||= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; }); let c = -1; for (const v of a) c = table[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
// trigger feels. A wall that gives way with a snap, a steady drag from some point on, or nothing
const zones = (from, v) => { let on = 0, f = 0; for (let i = Math.round(from * 9); i < 10; i++) { on |= 1 << i; f += v * 2 ** (3 * i); } return [on & 255, on >> 8, f % 256 | 0, Math.floor(f / 256) % 256, Math.floor(f / 65536) % 256, Math.floor(f / 16777216) % 256]; };
export const FEEL = { snap: (a, b, s) => { const i = clamp(Math.round(a * 9), 2, 7), j = clamp(Math.round(b * 9), i + 1, 8), z = 1 << i | 1 << j; return [0x25, z & 255, z >> 8, clamp(Math.round(s * 8), 1, 8) - 1]; }, drag: (from, s) => [0x21, ...zones(from, clamp(Math.round(s * 8), 1, 8) - 1)] };

// ---- moving through a page of buttons
const reach = 'button:not(:disabled),input:not([hidden]):not(:disabled),select,summary,a[href],[role=slider]';
export const spots = scopes => scopes.flatMap(s => s ? [...s.querySelectorAll(reach)] : []).filter(e => e.offsetParent !== null || e.getClientRects().length);
export function walk(scopes, way) {
  const all = spots(scopes); if (!all.length) return null; const cur = document.activeElement, i = all.indexOf(cur); if (i < 0) { const near = spots(scopes.slice(0, 1)).filter(q => !q.closest('nav')), e = near.find(q => q.matches('.go,.sg-go')) || near.find(q => q.matches('[aria-current],[aria-pressed=true]')) || near[0] || all[0]; e.focus({ preventScroll: true }); return e; }
  // a slider under the cursor takes left and right for itself
  if ((way === 'left' || way === 'right') && nudge(cur, way === 'right' ? 1 : -1)) return cur;
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, side = way === 'left' || way === 'right', sg = way === 'right' || way === 'down' ? 1 : -1; let best = null;
  for (const e of all) { if (e === cur) continue; const b = e.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay, fwd = (side ? dx : dy) * sg, off = side ? Math.max(0, Math.abs(dy) - (a.height + b.height) / 2) : Math.max(0, Math.abs(dx) - (a.width + b.width) / 2); if (fwd < 6 || (side && off > 4)) continue; const s = fwd + off * 2.5 + (side ? Math.abs(dy) : Math.abs(dx)) * .12; if (!best || s < best.s) best = { s, e }; }
  if (best) { best.e.focus({ preventScroll: true }); best.e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } return best?.e || cur;
}
function nudge(e, d) {
  if (e.matches('input[type=range]')) { const st = +e.step || .01, k = Math.max(st, (e.max - e.min) / 40); e.value = +e.value + d * Math.round(k / st) * st; e.dispatchEvent(new Event('input', { bubbles: true })); return true; }
  if (e.matches('select')) { e.selectedIndex = clamp(e.selectedIndex + d, 0, e.options.length - 1); e.dispatchEvent(new Event('change', { bubbles: true })); return true; }
  if (e.matches('[role=slider]')) { e.dispatchEvent(new KeyboardEvent('keydown', { key: d > 0 ? 'ArrowRight' : 'ArrowLeft', bubbles: true })); return true; } return false;
}
