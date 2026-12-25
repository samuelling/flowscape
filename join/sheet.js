// The remote in the hand. The wall sends a list of what can be changed (js/board.js) and how it all stands; this draws it as things to tap and to slide, without knowing what any of them is for.
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), press = (e, on) => e.setAttribute('aria-pressed', on ? 'true' : 'false');

export class Sheet {
  // list, foot: where things go. o: { set(key, v, w, sure), feel(), north(): which way the phone points, or null, changed(): there are other tabs now }
  constructor(list, foot, o) { Object.assign(this, { list, foot, o }); this.follow = true; this.held = 0; this.forget(); }
  forget() { this.s = this.v = -1; this.tabs = []; this.now = []; this.ctx = 0; this.at = this.seen = ''; this.puts = []; }
  // news from the wall: t, what there is; m, how it stands
  take(b) { if (b.t) { this.s = b.s; this.tabs = b.t; this.ctx = b.c; } else if (b.s !== this.s) return; this.v = b.v; this.now = b.m; if (b.t) this.o.changed(); if (this.at) this.open(this.at); }
  // shows one tab. What is under a finger stays there until the finger lifts
  open(id) {
    const i = this.tabs.findIndex(t => t.id === id); if (i < 0) return false; const t = this.tabs[i], as = id + JSON.stringify([t.list, t.foot]);
    if (as !== this.seen) { if (this.held && this.at === id) return true; const y = this.at === id ? this.list.scrollTop : 0; this.puts = []; this.list.replaceChildren(...t.list.map(q => { const [e, put] = this[q.kind]?.(q) || [make('i')]; this.puts.push(put); return e; })); this.foot.replaceChildren(...t.foot.map(b => this.button(b, true))); this.foot.hidden = !t.foot.length; this.seen = as; this.list.scrollTop = y; }
    this.at = id; const m = this.now[i] || []; this.puts.forEach((f, k) => f?.(m[k])); return true;
  }
  hold(on) { this.held += on ? 1 : -1; if (!this.held && this.at) this.open(this.at); }
  tap(e, f) { e.addEventListener('click', () => { this.o.feel(); f(); }); return e; }
  button(b, foot) { return this.tap(make('button', b.hot ? 'b hot' : 'b', b.name), () => { if (foot) this.follow = true; this.o.set(b.key, 1); }); }

  say() { const e = make('p', 'say'); return [e, v => { if (e.textContent !== (v || '')) e.textContent = v || ''; e.hidden = !v; }]; }
  head(q) { return [make('h3', '', q.name)]; }
  note(q) { return [make('p', 'note', q.name)]; }
  go(q) { const e = make('div', 'grid'); e.style.setProperty('--n', q.items.length); e.append(...q.items.map(b => this.button(b))); return [e]; }
  grid(q) { const e = make('div', 'grid'), B = q.items.map(([n, name]) => [n, this.tap(make('button', 'b', name), () => this.o.set(q.key, n / 1000))]); e.style.setProperty('--n', q.cols || 2); e.classList.toggle('tight', q.cols > 4); e.append(...B.map(b => b[1])); return [e, v => B.forEach(([n, b]) => press(b, v?.includes(n)))]; }
  chips(q) { const e = make('div', 'chips'), B = q.items.map(([n, name]) => [n, this.tap(make('button', '', name), () => this.o.set(q.key, n / 1000))]); let at = null; e.append(...B.map(b => b[1])); return [e, v => { B.forEach(([n, b]) => press(b, v?.includes(n))); const on = B.find(([n]) => v?.includes(n))?.[1]; if (on && on !== at) { at = on; const r = on.getBoundingClientRect(), c = e.getBoundingClientRect(); e.scrollLeft += r.left + r.width / 2 - c.left - c.width / 2; } }]; }
  cards(q) { const e = make('div', 'cards'); e.append(...q.items.map(([n, name, line]) => { const b = make('button'); b.append(make('b', '', name), make('span', '', line)); return this.tap(b, () => this.o.set(q.key, n / 1000)); })); return [e]; }
  pals(q) { const e = make('div', 'pals'), B = q.items.map(([name, C], i) => { const b = make('button'), bar = make('i'); bar.style.background = `linear-gradient(100deg,${C.map((c, j) => `${c} ${j * 20}% ${j * 20 + 20}%`).join(',')})`; b.append(bar, make('span', '', name)); return this.tap(b, () => this.o.set(q.key, i / 1000)); }); e.append(...B); return [e, v => B.forEach((b, i) => press(b, i === v))]; }
  tick(q) { const e = make('button', 'tick'); let on = false; e.setAttribute('role', 'switch'); e.append(make('span', '', q.name), make('i')); this.tap(e, () => { on = !on; e.setAttribute('aria-checked', on); this.o.set(q.key, on ? 1 : 0); }); return [e, v => { on = !!v; e.setAttribute('aria-checked', on); }]; }

  // shelves of scenes. Either a tap swaps what is on the wall for that one, or it lays it on top (and takes it off again)
  shelf(q) {
    const e = make('div', 'shelf'), way = make('div', 'seg'), chips = make('div', 'chips'), grid = make('div', 'grid'); let on = [], B = []; grid.style.setProperty('--n', 2); e.append(way, chips, grid); const many = () => q.plain || (this.many ?? on.length > 1), at = () => Math.min(q.items.length - 1, this.shelfAt ?? 0);
    const W = ['One at a time', 'Layer them'].map((n, i) => this.tap(make('button', '', n), () => { this.many = i === 1; mark(); })), C = q.items.map(([name], i) => this.tap(make('button', '', name), () => { this.shelfAt = i; this.follow = false; fill(); C[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); })); way.append(...W); chips.append(...C); way.hidden = !!q.plain;
    const mark = () => { W.forEach((b, i) => press(b, (i === 1) === many())); C.forEach((b, i) => { press(b, i === at()); b.classList.toggle('lit', q.items[i][1].some(([n]) => on.includes(n))); }); B.forEach(([n, b]) => press(b, on.includes(n))); };
    const fill = () => { B = []; grid.replaceChildren(...q.items[at()][1].map(([n, name]) => { if (n < 0) return make('h3', '', name); const b = this.tap(make('button', 'b', name), () => this.o.set(q.key, n / 1000, many() ? 1 : 0)); B.push([n, b]); return b; })); mark(); };
    fill(); return [e, v => { on = v || []; const i = this.follow && on.length ? q.items.findIndex(([, L]) => L.some(([n]) => n === on.at(-1))) : -1; if (i >= 0 && i !== at()) { this.shelfAt = i; fill(); requestAnimationFrame(() => C[i].scrollIntoView({ block: 'nearest', inline: 'center' })); } else mark(); }];
  }

  // the whole bar is the handle: it moves by as much as the thumb does, wherever the thumb was put down
  slide(q) {
    const e = make('div', 'slide'), fill = make('i'), say = make('span'); let v = 0, from = null, free = 0; e.append(fill, make('b', '', q.name), say); e.tabIndex = 0; for (const [k, x] of [['role', 'slider'], ['aria-label', q.name], ['aria-valuemin', 0], ['aria-valuemax', 100]]) e.setAttribute(k, x);
    const put = w => { v = w; fill.style.transform = `scaleX(${w})`; e.setAttribute('aria-valuenow', Math.round(w * 100)); }, tell = t => { say.textContent = t; e.setAttribute('aria-valuetext', t); };
    e.addEventListener('pointerdown', p => { from = { x: p.clientX, v, on: false }; });
    e.addEventListener('pointermove', p => { if (!from) return; if (!from.on) { if (Math.abs(p.clientX - from.x) < 7) return; from.on = true; from.x = p.clientX; e.classList.add('on'); this.hold(true); try { e.setPointerCapture(p.pointerId); } catch { /* fine */ } } const w = from.v + (p.clientX - from.x) / e.clientWidth; if (w < 0 || w > 1) { from.v = clamp(w); from.x = p.clientX; } put(clamp(w)); this.o.set(q.key, v, 0, false); });
    const end = p => { if (p.type === 'lostpointercapture' && p.target !== e) return; const was = from; from = null; if (!was?.on) return; free = performance.now() + 450; e.classList.remove('on'); this.o.set(q.key, v); this.hold(false); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, end);
    e.addEventListener('keydown', k => { const d = { ArrowRight: .02, ArrowUp: .02, ArrowLeft: -.02, ArrowDown: -.02 }[k.key]; if (!d) return; k.preventDefault(); put(clamp(v + d)); free = performance.now() + 450; this.o.set(q.key, v); });
    return [e, n => { if (!n) return; if (n[1] !== undefined) tell(n[1]); if (!from?.on && performance.now() > free) put(n[0]); }];
  }

  // two things only the phone knows
  place(q) { const b = make('button', 'b wide', q.name), no = t => { b.textContent = t; }; return [this.tap(b, () => { if (!navigator.geolocation) return no('This phone won’t say where it is'); no('Asking this phone'); navigator.geolocation.getCurrentPosition(p => { no(q.name); this.o.set(q.key, (p.coords.latitude + 90) / 180, (p.coords.longitude + 180) / 360); }, x => no(x.code === 1 ? 'The phone said no. Type a city on the computer' : 'No position came. Tap to try again'), { enableHighAccuracy: true, timeout: 15000, maximumAge: 600000 }); })]; }
  faces(q) { const b = make('button', 'b wide', q.name); return [this.tap(b, () => { const a = this.o.north(); if (a === null) b.textContent = 'No compass here. Slide it below instead'; else this.o.set(q.key, ((a % 360) + 360) % 360 / 360); })]; }
}
