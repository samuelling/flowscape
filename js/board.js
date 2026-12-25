// What a phone can change from the sofa, in tabs. The wall says what there is, what it is called and how it stands. A phone draws that without knowing what any of it is for (join/sheet.js), and says back which thing was touched and what it should be.
// So a new setting is added in one place, in js/app.js, and it is on every phone at once. There are two lists: what there is, which seldom changes, and how it stands, which changes all the time and is short.
//
// tabs() gives [{ id, name, list, foot }, …], or null while there is nothing to change. Every item is { kind, now, … }: now is how it stands, and do(…) what happens when it is touched. The kinds:
//   say: a line of text (now) · head, note: words that stay (name) · go: a row of buttons (items: [{ id, name, hot, do }])
//   shelf: scenes on shelves (items: [[shelf, [[n, name], …]], …], now: [n, …], do(n, on top of the rest); plain: a tap only ever lays one on or takes it off) · grid: buttons (cols, items: [[n, name], …], now: [n, …], do(n)) · chips: the same in one row that slides sideways · cards: big ones (items: [[n, name, line], …], do(n))
//   pals: palettes (items: [[name, colours], …], now: n, do(n)) · slide: (name, now: [0…1, what it says], do(0…1)) · tick: (name, now, do(on))
//   place: where the phone is (name, do(lat, lon)) · faces: which way it points (name, do(degrees))
const whole = v => Math.round(v * 1000), HOW = { shelf: f => (v, w) => f(whole(v), w > .5), grid: f => v => f(whole(v)), chips: f => v => f(whole(v)), cards: f => v => f(whole(v)), pals: f => v => f(whole(v)), tick: f => v => f(v > .5), place: f => (v, w) => f(v * 180 - 90, w * 360 - 180), faces: f => v => f(v * 360) };

export class Board {
  constructor(tabs) { this.tabs = tabs; this.ids = []; this.does = new Map(); this.s = Math.floor(Math.random() * 16); this.v = Math.floor(Math.random() * 16); this.what = this.how = '[]'; }
  // everything that can be touched has a number, the same for as long as this page is open
  key(id) { const n = this.ids.indexOf(id); return n < 0 ? this.ids.push(id) - 1 : n; }
  // Is anything different? 2: there are other things now; 1: they stand differently; 0: no
  look() {
    const does = new Map(), now = [], put = ({ now: n, do: f, id, ...q }, L) => { if (f) { q.key = this.key(id); does.set(q.key, (HOW[q.kind] || (g => g))(f)); } if (q.kind === 'go') q.items = q.items.filter(Boolean).map(b => put(b)); L?.push(n ?? null); return q; };
    const what = JSON.stringify((this.tabs() || []).map(({ id, name, list, foot }) => { const L = []; now.push(L); return { id, name, list: list.filter(Boolean).map(i => put(i, L)), foot: (foot || []).filter(Boolean).map(i => put(i)) }; })), how = JSON.stringify(now); this.does = does;
    const n = what !== this.what ? 2 : how !== this.how ? 1 : 0; if (n > 1) { this.what = what; this.s = (this.s + 1) % 16; } if (n) { this.how = how; this.v = (this.v + 1) % 16; } return n;
  }
  // for a phone: all of it, or only how it stands
  tell(all) { return { s: this.s, v: this.v, m: JSON.parse(this.how), ...(all ? { t: JSON.parse(this.what) } : {}) }; }
  set(key, v, w) { const f = this.does.get(key); if (f) f(v, w); return !!f; }
}

// a thing that slides. a, b, st: from, to, and in steps of; put(v): what to do with it
export const slide = (id, name, a, b, st, v, put, say = q => String(+q.toFixed(2))) => ({ kind: 'slide', id, name, now: [Math.round(Math.max(0, Math.min(1, (v - a) / (b - a))) * 1000) / 1000, say(v)], do: k => put(+Math.max(a, Math.min(b, Math.round((a + k * (b - a)) / st) * st)).toFixed(3)) });
export const tick = (id, name, on, put) => ({ kind: 'tick', id, name, now: on ? 1 : 0, do: put });
