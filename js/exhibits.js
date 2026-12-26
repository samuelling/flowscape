// Whole exhibits: music and light that belong together.
// The pieces written for FlowScape start with one tap, each with the light that was made for it. And anybody can put one together: some music, a few effects, how strong each of them is and when it is there, and the colors.
// One is kept as { id, name, music, lay: [{ s, v, w }], tint, palette, own, bright, pace, roof, ground }. s: a scene, v: how strong, w: the parts of the music it is there in (none means all of them). js/pairing.js hangs it.
import { SCENES } from './engine.js';
import { SCORES } from './scores/index.js';
import { PALETTES } from './palettes.js';
import { lightOf } from './pairing.js';
import { slide } from './board.js';
import { rightly } from './above.js';

export const PHASES = [['quiet', 'Quiet'], ['climb', 'Climb'], ['drop', 'Drop']];
const AT = Object.fromEntries(SCENES.map((q, i) => [q.id, i])), NOT = ['video', 'codered', 'none'], MOST = 8, IDS = PHASES.map(q => q[0]), num = (v, a, b, d) => Number.isFinite(+v) && v !== null ? Math.max(a, Math.min(b, +v)) : d;
const ONE = ['Quiet', 'Blue', 'Late', 'Slow', 'Second', 'Paper', 'Open', 'Low', 'Wild', 'Small', 'Last', 'Hidden', 'Velvet', 'Northern', 'Seven', 'Borrowed'], TWO = ['Hours', 'Water', 'Rooms', 'Weather', 'Orchard', 'Signals', 'Harbor', 'Parade', 'Stairs', 'Season', 'Garden', 'Engine', 'Lanterns', 'Tide', 'Avenue', 'Letters'], any = L => L[Math.floor(Math.random() * L.length)], namely = () => `${any(ONE)} ${any(TWO)}`;
const OWN = SCORES.filter(q => q.own), REST = SCORES.filter(q => !q.own), sound = k => k === 'off' ? 'Silence' : k === 'mic' ? 'The room’s microphone' : SCORES.find(q => q.id === k)?.name || 'Silence';

// Whatever comes out of storage or in with a link: only what this app knows, and nothing out of bounds
export function clean(o) {
  if (!o || typeof o !== 'object') return null; const seen = new Set(), hex = c => /^#[0-9a-f]{6}$/i.test(c);
  const lay = (Array.isArray(o.lay) ? o.lay : []).filter(l => l && typeof l.s === 'string' && l.s in AT && !NOT.includes(l.s) && !seen.has(l.s) && seen.add(l.s)).slice(0, MOST).map(l => { const w = IDS.filter(p => Array.isArray(l.w) && l.w.includes(p)); return { s: l.s, v: num(l.v, .05, 1, 1), w: w.length === 3 ? [] : w }; });
  const own = Array.isArray(o.own) && o.own.length === 5 && o.own.every(hex) ? [...o.own] : null, pal = typeof o.palette === 'string' && Object.hasOwn(PALETTES, o.palette) ? o.palette : 'Night chapel';
  return { id: String(o.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 16), name: String(o.name || '').replace(/\s+/g, ' ').trim().slice(0, 40) || namely(), music: ['off', 'mic'].includes(o.music) || SCORES.some(q => q.id === o.music) ? o.music : 'off', lay, tint: o.tint === 'style' ? 'style' : o.tint !== false, palette: pal, ...(own ? { own } : {}), bright: num(o.bright, .1, 2, 1), pace: num(o.pace, .1, 3, 1), ...(rightly('roof', o.roof) !== 'auto' ? { roof: o.roof } : {}), ...(rightly('ground', o.ground) !== 'auto' ? { ground: o.ground } : {}) };
}
const pack = x => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(x)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unpack = t => { try { return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(t).slice(0, 6000).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))); } catch { return null; } };

// a: what the app lends: S, store, look, duet, ear, lit(), leads(), hear(kind), wear(look), lead(on), render(), part(id), toast(html), esc, back, h, dimmed, shot(i), dyeRow, palettes, worn, sets (shelves), mix(colors)
export class Exhibits {
  constructor(a) { this.a = a; const L = a.store.get('exhibits', []); this.L = (Array.isArray(L) ? L : []).map(clean).filter(x => x?.id); this.at = ''; this.draft = null; this.adding = false; this.shelf = 0; this.gift = ''; this.gone = this.rest = null; }
  keep() { this.a.store.set('exhibits', this.L); }
  // the one of somebody's own that is on the wall
  get now() { return this.draft || this.L.find(x => x.id === this.at) || null; }
  // what is on, as a whole: one of somebody's own, or a piece with its own light
  title() { const a = this.a; return this.now?.name || (a.leads() && OWN.some(q => q.id === a.ear.kind) ? sound(a.ear.kind) : ''); }
  picture() { const x = this.now, i = x ? AT[x.lay[0]?.s] : AT[lightOf(this.a.ear.kind)]; return this.title() && i !== undefined ? this.a.shot(i) : STAR; }

  // ---- what it does
  hang() { const x = this.now; this.a.duet.mine = x ? x.lay.map(l => ({ id: l.s, v: l.v, w: l.w })) : null; this.a.duet.done = ''; }
  begin(id) { const a = this.a; this.leave(); a.wear({ lead: true, tint: a.look.tint || true, roof: 'auto', ground: 'auto' }); if (a.ear.kind === id) a.lead(true); else a.hear(id); }
  play(x) { const a = this.a; this.draft = null; a.duet.peek = ''; this.at = x.id; this.gift = this.gift === x.id ? '' : this.gift; if (x.own) a.mix(x.own); a.wear({ lead: true, tint: x.tint, palette: x.palette, brightness: x.bright, speed: x.pace, roof: x.roof || 'auto', ground: x.ground || 'auto' }); this.hang(); a.hear(x.music, true); }
  // somebody chose a scene by hand, or gave the light back to the music
  leave() { const d = this.a.duet; this.at = ''; if (this.draft?.lay.length) this.rest = this.draft; this.draft = null; d.peek = ''; if (d.mine) { d.mine = null; d.done = ''; if (d.kind === 'silence') d.stop(); } }
  make(x) {
    const a = this.a, L = a.look, by = !a.duet.on || L.lead === false; this.was = this.at; this.rest = null; this.draft = x ? clean(x) : clean({ name: namely(), music: a.ear.kind, lay: by ? a.lit().map(i => ({ s: SCENES[i].id, v: L.layers[i], w: [] })) : [] }); this.adding = !this.draft.lay.length; this.at = this.draft.id; if (!x) for (const k of ['roof', 'ground']) if (rightly(k, L[k]) !== 'auto') this.draft[k] = L[k];
    a.wear({ lead: true, roof: this.draft.roof || 'auto', ground: this.draft.ground || 'auto' }); this.hang(); if (!a.duet.on) a.hear(this.draft.music, true); a.part('make');
  }
  save() {
    const a = this.a, L = a.look, x = clean({ ...this.draft, tint: L.tint, palette: L.palette, own: PALETTES[L.palette] && L.palette === 'Your own' ? PALETTES[L.palette] : null, bright: L.brightness, pace: L.speed }); if (!x.lay.length) { a.toast('Add an effect first.'); return; } x.id ||= 'x' + Date.now().toString(36);
    const i = this.L.findIndex(q => q.id === x.id); if (i < 0) this.L.push(x); else this.L[i] = x; this.keep(); this.draft = null; a.duet.peek = ''; this.at = x.id; this.hang(); a.part('shows'); a.toast(`${a.esc(x.name)} is saved. It is under Exhibits, here and on a paired phone.`);
  }
  cancel() { const x = this.L.find(q => q.id === this.was), a = this.a, y = this.draft; if (y?.lay.length) { this.rest = y; a.toast(`Left as it was. <button class="link" data-ex="rest">Go on with ${a.esc(y.name)}</button>`); } this.draft = null; a.duet.peek = ''; a.part('shows'); if (x) this.play(x); else { this.leave(); a.lead(a.ear.kind !== 'off'); } }
  drop(id) { const i = this.L.findIndex(q => q.id === id); if (i < 0) return; [this.gone] = this.L.splice(i, 1); this.keep(); if (this.at === id) { this.leave(); this.a.lead(this.a.ear.kind !== 'off'); } this.a.render(); this.a.toast(`${this.a.esc(this.gone.name)} is gone. <button class="link" data-ex="bring">Bring it back</button>`); }
  bring() { if (!this.gone) return; this.L.push(this.gone); this.gone = null; this.keep(); this.a.render(); this.a.toast('It is back.'); }
  // a link that carries the whole recipe. Nothing is stored anywhere else
  link(x) { return `${location.origin}${location.pathname}#have=${pack({ ...x })}`; }
  async share(x) { const u = this.link(x), a = this.a; try { if (matchMedia('(pointer:coarse)').matches && navigator.share) await navigator.share({ title: x.name, url: u }); else { await navigator.clipboard.writeText(u); a.toast('The link is copied. Whoever opens it has this exhibit, and it fits itself to their wall.'); } } catch (e) { if (e?.name !== 'AbortError') a.toast('Copying did not work here.'); } }
  take(t) { const x = unpack(t); if (!x || !x.lay.length) return null; const same = this.L.find(q => JSON.stringify({ ...q, id: '' }) === JSON.stringify({ ...x, id: '' })); if (same) { this.gift = same.id; return same; } x.id = 'x' + Date.now().toString(36); this.L.push(x); this.keep(); this.gift = x.id; return x; }

  // ---- changing the one that is being made
  touch(quiet) { this.hang(); if (!quiet) this.a.render(); }
  music(k) { const x = this.draft; if (!x) return; x.music = k; this.a.hear(k, true); this.a.render(); }
  add(id) { const x = this.draft; if (!x || !(id in AT)) return; const i = x.lay.findIndex(l => l.s === id); if (i >= 0) x.lay.splice(i, 1); else if (x.lay.length >= MOST) return this.a.toast(`${MOST} effects are as many as one exhibit holds.`); else x.lay.push({ s: id, v: x.lay.length ? .8 : 1, w: this.a.duet.peek ? [this.a.duet.peek] : [] }); this.touch(); }
  when(i, p) { const l = this.draft?.lay[i]; if (!l) return; if (!p) l.w = []; else { const w = new Set(l.w); if (w.has(p)) w.delete(p); else w.add(p); l.w = w.size === 3 ? [] : IDS.filter(q => w.has(q)); } this.touch(); }
  level(i, v) { const l = this.draft?.lay[i]; if (l) { l.v = num(v, .05, 1, 1); this.touch(true); } }
  out(i) { this.draft?.lay.splice(i, 1); this.touch(); }
  peek(p) { const d = this.a.duet; d.peek = d.peek === p ? '' : p; this.a.render(); }
  // what nobody may have thought of: a part with nothing in it, or one with too much
  hint() { const L = this.draft.lay, n = IDS.map(p => L.filter(l => !l.w.length || l.w.includes(p)).length), dark = PHASES.filter((_, i) => !n[i]).map(q => ({ quiet: 'the quiet parts', climb: 'the climb', drop: 'the drop' }[q[0]])); return !L.length ? '' : dark.length ? `Nothing is on in ${dark.join(' and ')}, so the wall goes dark there.` : Math.max(...n) > 4 ? 'More than four at once can be a lot for a small computer.' : ''; }

  // what a button in one of the cards below does. d: its data
  press(d) {
    const x = d.exid ? this.L.find(q => q.id === d.exid) : this.now; if (d.exhibit) return this.begin(d.exhibit); if (d.mine) { const y = this.L.find(q => q.id === d.mine); return y && this.play(y); }
    if (d.exadd) return this.add(d.exadd); if (d.exout) return this.out(+d.exout); if (d.exwhen) { const [i, p] = d.exwhen.split(':'); return this.when(+i, p); } if ('peek' in d) return this.peek(d.peek); if (d.exshelf) { this.shelf = +d.exshelf; return this.a.render(); }
    ({ new: () => this.make(), edit: () => x && this.make(x), save: () => this.save(), cancel: () => this.cancel(), drop: () => x && this.drop(x.id), bring: () => this.bring(), rest: () => this.rest && this.make(this.rest), share: () => x && this.share(x), adding: () => { this.adding = !this.adding; this.a.render(); } })[d.ex]?.();
  }
  // a field in them changed. True if it was one of these
  field(t) { if (t.id === 'exname') { if (this.draft) this.draft.name = t.value.slice(0, 40); return true; } if (t.id === 'exmusic') return true; if (t.dataset?.exfar) { this.a.above.pick(t.dataset.exfar, t.value); return true; } if (t.dataset?.exlay) { this.level(+t.dataset.exlay, +t.value); return true; } return false; }

  // ---- the cards on the computer
  tile(x) { const i = AT[x.lay[0]?.s], on = this.at === x.id && !this.draft; return `<button class="tile" data-mine="${x.id}" aria-pressed="${on}">${i === undefined ? '<span class="own_">Dark</span>' : this.a.shot(i)}<b>${this.a.esc(x.name)}</b></button>`; }
  card() {
    const a = this.a, { S, ear } = a, x = !this.draft && this.now, on = q => S.tuning ? S.tuning === q.id && !x : !x && a.leads() && ear.kind === q.id, playing = OWN.find(on);
    return a.back('Your show') + a.h('Exhibits', a.dimmed(), '<p>One tap starts the music and the light that belongs to it.</p>', this.rest ? `<div class="state"><span>${a.esc(this.rest.name)} is not saved yet. <button class="link" data-ex="rest">Go on with it</button></span></div>` : '', `<div class="tiles three">${OWN.map(q => `<button class="tile" data-exhibit="${q.id}" aria-pressed="${on(q)}">${a.shot(AT[lightOf(q.id)])}<b>${q.name}</b></button>`).join('')}</div>`,
      playing ? `<p class="small say_"><b>${playing.name}.</b> ${S.tuning ? 'Tuning up.' : playing.wall}</p>` : '', '<h3>Yours</h3>', `<div class="tiles three">${this.L.map(q => this.tile(q)).join('')}<button class="tile" data-ex="new"><span class="own_ plus" aria-hidden="true">+</span><b>Make your own</b></button></div>`,
      x ? `<p class="small say_"><b>${a.esc(x.name)}.</b> ${x.lay.map(l => SCENES[AT[l.s]].name).join(', ')}, to ${x.music === 'off' ? 'silence' : sound(x.music)}.</p><div class="row tight"><button class="alt" data-ex="edit">Change it</button><button class="alt" data-ex="share">Share a link</button><button class="alt" data-ex="drop">Throw it away</button></div>` : '');
  }
  maker() {
    const a = this.a, x = this.draft; if (!x) return this.card(); const p = a.duet.ph, peek = a.duet.peek || '', opt = q => `<option value="${q.id}" ${x.music === q.id ? 'selected' : ''}>${q.name}</option>`, hint = this.hint();
    const row = (l, i) => { const n = SCENES[AT[l.s]].name, off = l.w.length && p && !l.w.includes(p); return `<div class="cue ${off ? 'off' : ''}">${a.shot(AT[l.s])}<div><div class="cuetop"><b>${n}</b><button data-exout="${i}" aria-label="Take ${n} out" title="Take it out">×</button></div><input type="range" id="exlay-${i}" data-exlay="${i}" min=".05" max="1" step=".05" value="${l.v}" aria-label="How strong ${n} is"><div class="sets when" role="group" aria-label="When ${n} is there">${[['', 'Always'], ...PHASES].map(([k, t]) => `<button data-exwhen="${i}:${k}" aria-pressed="${k ? l.w.includes(k) : !l.w.length}">${t}</button>`).join('')}</div></div></div>`; };
    return `<button class="link back" data-ex="cancel">‹ Leave it</button>` + a.h(x.id ? 'Change your exhibit' : 'Your own exhibit', a.dimmed(), '<h3>The music</h3>', `<select id="exmusic" aria-label="The music"><option value="off" ${x.music === 'off' ? 'selected' : ''}>Silence</option><optgroup label="Written for the wall">${OWN.map(opt).join('')}</optgroup><optgroup label="Other instruments">${REST.map(opt).join('')}</optgroup><optgroup label="Yours"><option value="mic" ${x.music === 'mic' ? 'selected' : ''}>The room’s microphone</option></optgroup></select>`,
      '<h3>The light</h3>', x.lay.length ? `<div class="cues">${x.lay.map(row).join('')}</div>` : '<p class="small">Add an effect or two. Then say when each of them is there: all the time, while the music is quiet, on its way up, or when it drops.</p>', hint ? `<p class="small">${hint}</p>` : '',
      this.adding && !x.lay.length ? '' : `<div class="row tight"><button class="${x.lay.length ? 'alt' : 'go'}" data-ex="adding" aria-expanded="${this.adding}">${this.adding ? 'That’s all' : 'Add an effect'}</button></div>`, this.adding ? this.shelves() : '',
      x.lay.length && a.above.any ? `<h3>${a.above.sides.length > 1 ? 'The ceiling and the floor' : a.above.sides[0] === 'roof' ? 'The ceiling' : 'The floor'}</h3>${a.above.rows()}` : '',
      x.lay.length ? `<h3>See it in</h3><div class="sets" role="group" aria-label="Which part to look at">${[['', 'As it comes'], ...PHASES].map(([k, t]) => `<button data-peek="${k}" aria-pressed="${peek === k}">${t}</button>`).join('')}</div><p class="small">${peek ? 'Only the light stays there. The music goes on.' : p ? `The music is in ${{ quiet: 'a quiet part', climb: 'a climb', drop: 'a drop' }[p]} now.` : ''}</p>` : '',
      `<details class="exd" data-d="exlook" ${a.S.det?.exlook ? 'open' : ''}><summary>The colors: ${a.colors()}</summary>${a.dyeRow()}${a.palettes()}${a.dials()}</details>`,
      `<h3>Its name</h3><div class="pair name"><input id="exname" maxlength="40" autocomplete="off" aria-label="The name of your exhibit" value="${a.esc(x.name)}"><button class="go" data-ex="save" ${x.lay.length ? '' : 'disabled'}>Save it</button></div>`);
  }
  shelves() { const S = this.a.sets, k = this.shelf, has = new Set(this.draft.lay.map(l => l.s)), use = L => L.filter(i => !NOT.includes(SCENES[i].id)); return `<div class="sets rows" role="group" aria-label="Kind of effect">${S.map(([n, L], i) => `<button data-exshelf="${i}" class="${L.some(j => has.has(SCENES[j].id)) ? 'lit' : ''}" aria-pressed="${k === i}">${n}</button>`).join('')}</div><p class="small shelf">${S[k][2]}</p><div class="tiles three">${use(S[k][1]).map(i => `<button class="tile" data-exadd="${SCENES[i].id}" aria-pressed="${has.has(SCENES[i].id)}">${this.a.shot(i)}<b>${SCENES[i].name}</b></button>`).join('')}</div>`; }
  // on the hub: what came with a link
  welcome() { const x = this.L.find(q => q.id === this.gift); return x ? `<div class="state ok"><span><b>${this.a.esc(x.name)}</b> came with your link. <button class="link" data-mine="${x.id}">Start it</button></span></div>` : ''; }

  // ---- the same on a phone (js/board.js)
  tab() {
    const a = this.a, x = this.draft, ids = SCORES.map(q => q.id), all = [...ids, 'mic', 'off'];
    if (x) return { id: 'shows', name: 'Exhibits', list: [{ kind: 'say', now: `${x.name}. ${this.hint() || (x.lay.length ? 'Say when each effect is there.' : 'Add an effect or two.')}` }, { kind: 'head', name: 'The music' }, { kind: 'chips', id: 'exmusic', items: all.map((k, i) => [i, k === 'mic' ? 'The room' : sound(k)]), now: [all.indexOf(x.music)], do: i => all[i] && this.music(all[i]) },
      ...x.lay.flatMap((l, i) => { const n = SCENES[AT[l.s]].name; return [slide('exlay-' + i + l.s, n, .05, 1, .05, l.v, v => { this.level(i, v); const e = document.getElementById('exlay-' + i); if (e) e.value = v; }, v => Math.round(v * 100) + '%'), { kind: 'grid', id: 'exwhen-' + i + l.s, cols: 5, items: [[0, 'Always'], [1, 'Quiet'], [2, 'Climb'], [3, 'Drop'], [9, '×']], now: l.w.length ? l.w.map(p => IDS.indexOf(p) + 1) : [0], do: k => k === 9 ? this.out(i) : this.when(i, k ? IDS[k - 1] : '') }]; }),
      ...(x.lay.length ? [{ kind: 'head', name: 'See it in' }, { kind: 'grid', id: 'expeek', cols: 4, items: [[0, 'As it comes'], ...PHASES.map((q, i) => [i + 1, q[1]])], now: [IDS.indexOf(a.duet.peek) + 1], do: k => { a.duet.peek = k ? IDS[k - 1] : ''; a.render(); } }] : []),
      ...(x.lay.length ? a.above.board() : []), { kind: 'head', name: 'Add an effect' }, { kind: 'shelf', id: 'exadd', plain: true, items: a.sets.map(([n, L]) => [n, L.filter(i => !NOT.includes(SCENES[i].id)).map(i => [i, SCENES[i].name])]), now: x.lay.map(l => AT[l.s]), do: i => SCENES[i] && this.add(SCENES[i].id) }, { kind: 'note', name: 'Its colors are under Look. The name can be changed on the computer.' }], foot: [{ id: 'exleave', name: 'Leave it', do: () => this.cancel() }, { id: 'exsave', name: 'Save it', hot: true, do: () => this.save() }] };
    const y = this.now, now = y ? 100 + this.L.indexOf(y) : a.leads() ? OWN.findIndex(q => q.id === a.ear.kind) : -1;
    return { id: 'shows', name: 'Exhibits', list: [{ kind: 'say', now: a.S.tuning ? 'Tuning up.' : this.title() ? `${this.title()} is on.` : 'One tap starts the music and the light that belongs to it.' }, { kind: 'grid', id: 'exhibit', cols: 2, items: OWN.map((q, i) => [i, q.name]), now: [now], do: i => OWN[i] && this.begin(OWN[i].id) }, ...(this.L.length ? [{ kind: 'head', name: 'Yours' }, { kind: 'grid', id: 'exmine', cols: 2, items: this.L.map((q, i) => [100 + i, q.name]), now: [now], do: i => this.L[i - 100] && this.play(this.L[i - 100]) }] : []), { kind: 'go', items: [{ id: 'exnew', name: 'Make your own', do: () => this.make() }, y ? { id: 'exedit', name: 'Change it', do: () => this.make(y) } : null] }], foot: [a.dark()] };
  }
}
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H4zM8 20h8M12 16v4"/><path d="M12 7.500l1 2.200 2.300.3-1.700 1.600.4 2.300-2-1.100-2 1.100.4-2.300L8.700 10l2.300-.3z"/></svg>';
