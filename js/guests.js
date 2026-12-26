// People in the light: the card that lets them in, and what they leave behind. The seeing itself is js/company.js, the trails are js/show/trails.js
import { Company } from './company.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const LEAVE = [['', 'No trail', 'The light only parts and swirls where they move.'], ['echoes', 'Echoes', 'Their outline stays behind, again and again, and opens outward like a ring on water.'], ['exposure', 'Long exposure', 'They draw threads of light behind them, as if a shutter stayed open.'], ['steps', 'In your steps', 'Flowers of light open wherever they have passed.']];
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="5.500" r="2.600"/><path d="M10 9v6M10 15l-3 6M10 15l3 6M5.500 12.500L10 10l4 2.500"/><path d="M16.500 5c2 3.500 2 10.500 0 15M19.800 7c1.300 3 1.300 8 0 11"/></svg>';

export class Guests {
  // a: what the app lends: S, E(), room(), look, set, render, toast, h, back, esc, eyes(), cam, open(), seeing(), byPhone(), afar, stop(), overlay(on, say, frac)
  constructor(a) { setInterval(() => this.peek(), 160); this.a = a; this.busy = false; this.off_ = false; this.stopped = ''; }
  get C() { const C = this.a.E()?.company; return C?.ready ? C : null; }
  get on() { return !!this.C && !this.off_; }
  picture() { return ICON; }
  say() { const q = LEAVE.find(l => l[0] === this.a.leave()); return this.on ? (q[0] ? q[1] : 'They stir the light') : 'Nobody yet'; }

  eye() {
    const { a } = this, r = a.room(); if (a.S.pretend && r) return r.watcher(); const c = a.cam; let last = -1;
    if (a.byPhone()) return { size: () => [a.afar.picture.width, a.afar.picture.height], fresh: () => { const p = a.afar.picture; if (!p || p === last) return false; last = p; return true; }, draw: () => [a.afar.picture] };
    // a stream's clock runs on between two pictures, so the pictures are counted; where a browser doesn't say, thirty a second is a fair guess
    let n = 0, seen = 0, t = 0, own = c.srcObject; const count = () => { n++; if (c.srcObject === own) c.requestVideoFrameCallback(count); }; if (c.requestVideoFrameCallback) c.requestVideoFrameCallback(count);
    return { size: () => [c.videoWidth, c.videoHeight], fresh: () => { const q = performance.now(); if (c.readyState < 2 || n === seen && (q - t < (n ? 150 : 33) || c.currentTime === last)) return false; seen = n; t = q; last = c.currentTime; return true; }, draw: () => [c] };
  }
  // the empty wall first, and then whoever comes
  async start() {
    const { a } = this, { S } = a, E = a.E(); if (this.busy || !E || !S.surface) return; S.msg = ''; this.stopped = '';
    if (!S.pretend && !a.seeing()) { await a.open(); if (!a.seeing()) { S.msg ||= a.byPhone() ? 'Scan the code with the phone and turn its camera on there. Then try again.' : 'The camera did not answer.'; return a.render(); } for (let i = 0; i < 60 && !a.byPhone() && !a.cam.videoWidth; i++) await sleep(50); }
    this.busy = true; let quit = false; const C = new Company(E, this.eye(), { settled: () => { this.ready = true; if (S.pretend) room?.visit(true); a.toast(S.pretend ? 'Somebody is about to walk through the light.' : 'Now walk through the light.'); if (S.part === 'who') a.render(); }, lost: () => { this.stop(); a.S.msg = 'Everything in front of the camera changed at once: it was moved, or the lights came on. Let it look at the empty wall again.'; a.render(); } }), room = a.room(); if (a.byPhone() && !S.pretend) a.afar.send({ lively: 1 });
    try {
      E.company?.free(); E.company = null; room?.visit(false); a.overlay(true, () => { quit = true; }); if (!S.pretend) { E.pattern({ kind: 'soft' }); for (let k = 5; k > 0 && !quit; k--) { a.tell(`Step out of the light, please: ${k}`, 0); await sleep(1000); } } if (quit) throw new Error('cancelled');
      await C.learn((f, t) => a.tell(t, f), () => quit || a.E() !== E); E.company = C; C.on = true; this.off_ = false; this.ready = false; if (a.look.leave === undefined) a.set({ leave: 'echoes' }); a.overlay(false); E.play(); if (!S.pretend) a.toast('Almost there. Stay aside three more seconds.');
    } catch (e) { C.free(); a.overlay(false); E.play(); if (a.byPhone() && !S.pretend) a.afar.send({ lively: 0 }); S.msg = e.message === 'cancelled' ? '' : e.message === 'blind' ? 'The camera can’t see the light. Point it so that it sees nearly all of the picture. A camera with a filter that lets only infrared through has to be without it here.' : 'That did not work: ' + e.message; if (e.message !== 'cancelled' && e.message !== 'blind') console.warn(e); }
    this.busy = false; a.render();
  }
  stop() { const { a } = this, C = this.C; if (!C) return; this.off_ = true; C.on = false; a.room()?.visit(false); const E = a.E(); setTimeout(() => { if (E.company === C && !C.on) { C.free(); E.company = null; } }, 1500); if (!a.S.pretend) { if (a.byPhone()) a.afar.send({ lively: 0 }); else a.stop(); } }
  // only while an exhibit is on the wall
  follow(step) { const C = this.C; if (!C || this.busy) return; if (['light', 'eye', 'scan', 'hello', 'place', 'play'].includes(step) || this.a.S.mode !== 'exhibit') { this.stop(); C.k = 0; return; } C.on = !this.off_ && ['flow', 'music'].includes(step); }
  leave(id) { this.a.set({ leave: id }); this.a.render(); }

  sees() { return { still: 'The camera has stopped sending pictures. Press Learn the empty wall again.', somebody: 'It sees somebody. Green is what it takes for a person or their shadow.', dark: 'This scene is so dark that it can hardly see anybody. A brighter scene helps, or a lamp in the room.', empty: 'It sees the empty wall. Whoever steps in front of it turns green here.' }[this.C.state]; }
  peek() { const cv = document.getElementById('whosee'); if (!cv || !this.on || document.hidden) return; this.C.show(cv); const e = document.getElementById('whosay'), s = this.ready ? this.sees() : ''; if (e && e.textContent !== s) e.textContent = s; }
  card() {
    const { a } = this, on = this.on, id = a.leave(), p = a.S.pretend; return a.back('Your show') + a.h('People in the light', a.dimmed(), on ? `<p class="state ok">${!this.ready ? 'Watching the show on the empty wall for three more seconds.' : p ? 'A pretend visitor walks through every now and then.' : 'Walk through the light.'}</p>` : `<p>${p ? 'A pretend visitor walks through the light of this practice room, and the exhibit builds on them.' : 'Whoever walks through the light, or puts a hand in it, becomes a part of the exhibit. It parts round them and builds on the way they move.'}</p>`,
      on && !p ? '<canvas id="whosee" width="160" height="90" role="img" aria-label="What the camera sees"></canvas><p class="small" id="whosay" role="status"></p>' : '',
      `<h3>What they leave behind</h3><div class="tiles two">${LEAVE.map(([v, n]) => `<button class="tile ${id === v ? 'lit' : ''}" data-leave="${v}" aria-pressed="${id === v}">${v ? `<img src="img/scene/${v}.jpg" alt="" loading="lazy">` : `<span class="noleave">${ICON}</span>`}<b>${n}</b></button>`).join('')}</div><p class="small" role="status">${LEAVE.find(l => l[0] === id)[2]}</p>`,
      on ? '' : p ? '' : `<h3>Which camera</h3>${a.eyes()}<p class="small">It has to see nearly all of the light. First it looks at the empty wall for about ten seconds, so step aside.</p>`,
      `<div class="row">${on ? '<button class="alt" data-a="noguests">Stop</button><button class="alt" data-a="guests">Learn the empty wall again</button>' : `<button class="go" data-a="guests">${p ? 'Send somebody in' : 'Let them in'}</button>`}</div>`,
      p ? '' : '<p class="small">The camera’s picture stays on this computer. Nothing is recorded: it keeps some twenty seconds of outlines, to let the last visitor walk by once more, and forgets them with the page.</p>');
  }
  board() { const id = this.a.leave(), on = this.on; return [{ kind: 'head', name: 'People in the light' }, { kind: 'say', now: this.busy ? 'Looking at the empty wall. Please step aside.' : on ? this.a.S.pretend || !this.ready ? 'Walk through the light.' : this.sees() : 'The camera watches, and the exhibit builds on whoever moves. Step aside while it learns the empty wall.' }, { kind: 'go', items: [on ? { id: 'noguests', name: 'Stop', do: () => { this.stop(); this.a.render(); } } : { id: 'guests', name: 'Let them in', do: () => this.start() }] }, { kind: 'grid', id: 'leave', cols: 2, items: LEAVE.map(([, n], i) => [i, n]), now: [LEAVE.findIndex(l => l[0] === id)], do: i => LEAVE[i] && this.leave(LEAVE[i][0]) }]; }
}
