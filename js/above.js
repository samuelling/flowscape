// The ceiling and the floor, as something to choose. Only where the scan has them: on a plain wall none of this is there.
// The choice is kept with the look as roof and ground: auto goes with the exhibit, same leaves them to whatever is on the walls, dark keeps them dark, and anything else is one of the kinds in js/show/beyonds.js
import { ROOFS, GROUNDS } from './show/beyonds.js';
import { sides } from './show/beyond.js';
export const FAR = { roof: { name: 'Ceiling', the: 'the ceiling', K: ROOFS }, ground: { name: 'Floor', the: 'the floor', K: GROUNDS } };
const PLAIN = [['auto', 'With the exhibit'], ['same', 'Like the walls'], ['dark', 'Dark']], OFF = { same: 'Like the walls', dark: 'Dark' }, both = ['roof', 'ground'], low = s => s[0].toLowerCase() + s.slice(1);
// whatever comes out of storage or in with a link
export const rightly = (side, v) => typeof v === 'string' && v !== 'auto' && (v in OFF || Object.hasOwn(FAR[side].K, v)) ? v : 'auto';

// a: what the app lends: engine(), surface(), look, set(o), render(), draft() (the exhibit that is being made), back, h, dimmed
export class Above {
  constructor(a) { this.a = a; }
  get sides() { const s = this.a.surface(), H = s ? sides(s) : null; return H ? both.filter(k => H[k].length) : []; }
  get any() { return this.sides.length > 0; }
  // what somebody chose, and what is there because of it
  want(side) { return rightly(side, this.a.look[side]); }
  now(side) { const w = this.want(side); return w !== 'auto' ? w : this.a.engine()?.far?.[side] || 'same'; }
  name(side, v = this.now(side)) { return OFF[v] || FAR[side].K[v]?.name || ''; }
  shot(side, v = this.now(side)) { return FAR[side].K[v] ? `<img src="img/far/${side}-${v}.jpg" alt="" width="264" height="165">` : ROOM; }
  // on the hub: one line for both
  get title() { const L = this.sides; return L.length > 1 ? 'Ceiling and floor' : FAR[L[0] || 'roof'].name; }
  say() { const L = this.sides.map(k => this.name(k)); return L.length < 2 ? L[0] || '' : L[0] === L[1] ? L[0] : `${L[0]}, ${low(L[1])}`; }
  picture() { const k = this.sides.find(k => FAR[k].K[this.now(k)]) || this.sides[0]; return k ? this.shot(k) : ROOM; }
  pick(side, v) { v = rightly(side, v); const x = this.a.draft?.(); if (x) { if (v === 'auto') delete x[side]; else x[side] = v; } this.a.set({ [side]: v }); this.a.render(); }

  // ---- the card on the computer
  card() {
    const a = this.a, L = this.sides; if (!L.length) return a.back('Your show') + a.h('Ceiling and floor', '<p>This scan has only walls. Say what is ceiling and what is floor in the Walls step.</p>');
    return a.back('Your show') + a.h(this.title, a.dimmed(), `<p>The walls keep the exhibit. ${L.length > 1 ? 'What is overhead and underfoot can be something else.' : L[0] === 'roof' ? 'What is overhead can be something else.' : 'What is underfoot can be something else.'}</p>`, ...L.map(k => this.choice(k)));
  }
  choice(side) {
    const w = this.want(side), n = this.now(side), q = FAR[side], K = q.K[n]; return `<h3>${q.name}</h3><div class="sets three" role="group" aria-label="${q.name}">${PLAIN.map(([v, t]) => `<button data-far="${side}:${v}" aria-pressed="${w === v}">${t}</button>`).join('')}</div>
      <p class="small say_" role="status">${K ? `<b>${K.name}.</b> ${K.note}.` : n === 'dark' ? 'No light there at all.' : `The exhibit goes on over ${q.the}.`}</p>
      <div class="tiles three">${Object.entries(q.K).map(([v, k]) => `<button class="tile ${n === v ? 'lit' : ''}" data-far="${side}:${v}" aria-pressed="${w === v}">${this.shot(side, v)}<b>${k.name}</b></button>`).join('')}</div>`;
  }
  // ---- for somebody who puts an exhibit together
  rows() { return this.sides.map(k => { const w = this.want(k); return `<label class="fld"><span>${FAR[k].name}</span><select data-exfar="${k}" aria-label="${FAR[k].name}">${PLAIN.map(([v, t]) => `<option value="${v}" ${w === v ? 'selected' : ''}>${v === 'auto' ? 'Whatever goes with it' : t}</option>`).join('')}<optgroup label="Something of its own">${Object.entries(FAR[k].K).map(([v, q]) => `<option value="${v}" ${w === v ? 'selected' : ''}>${q.name}</option>`).join('')}</optgroup></select></label>`; }).join(''); }
  // ---- the same on a phone (js/board.js)
  board() { return this.sides.flatMap(k => { const L = [...PLAIN, ...Object.entries(FAR[k].K).map(([v, q]) => [v, q.name])], w = this.want(k), n = this.now(k); return [{ kind: 'head', name: FAR[k].name }, ...(w === 'auto' && FAR[k].K[n] ? [{ kind: 'say', now: `${FAR[k].K[n].name}. ${FAR[k].K[n].note}.` }] : []), { kind: 'chips', id: k, items: L.map(([, t], i) => [i, t]), now: [L.findIndex(q => q[0] === w)], do: i => L[i] && this.pick(k, L[i][0]) }]; }); }
}
const ROOM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4l5 4h8l5-4M3 20l5-4h8l5 4M8 8v8M16 8v8"/></svg>';
