// The first time through, one thing at a time: from an empty room to a show of your own. It notices what has been done, ticks it off, and goes on by itself where nothing is left to decide.
// Afterwards the menu is the show at a glance, and one thing worth trying is mentioned at a time, until there is none left.
//
// a: what the app lends it. S (the app's state), store, look, ear, remote, editor, go, demo, render, and pieces of its cards.
const PICKS = [26, 37, 27, 38, 10, 2];   // six scenes that have little in common
const SOUNDS = { exhibit: ['ascent', 'slow', 'ground', 'day', 'stoop'], stars: ['orbit', 'frisky', 'ascent', 'slow'] };
const NEED = { gear: 'place', stand: 'light', light: 'light', camera: 'eye', eye: 'eye', scan: 'scan', walls: 'room', glow: 'shape', scene: 'flow', sound: 'music', look: 'flow', touch: 'flow', here: 'stars', up: 'stars', night: 'stars', done: 'flow' };
const SEE = { gear: 'gear', stand: 'projector', light: 'cable', camera: 'camera' };   // which picture of the set-up guide stands beside the words

export class Walk {
  constructor(a) { this.a = a; this.at = ''; this.did = new Set(); this.short = false; }
  get on() { return !!this.at; }
  // the steps, in order, for what there is to work with
  get setup() { const { S } = this.a; return this.short ? [] : S.kind === 'demo' ? ['gear', 'scan', 'walls', 'glow'] : S.noscan ? ['gear', 'stand', 'light'] : ['gear', 'stand', 'light', 'camera', 'eye', 'scan', 'walls', 'glow']; }
  get show() { const { S, phone } = this.a, P = phone ? [] : ['phone']; return S.mode === 'play' ? P : S.mode === 'stars' ? ['here', 'up', 'night', 'sound', ...P, 'done'] : ['scene', 'sound', 'look', 'touch', ...P, 'done']; }
  get route() { return [...this.setup, ...this.show]; }
  step(id) { const { S } = this.a; return id === 'done' || id === 'phone' ? S.mode === 'stars' ? 'stars' : S.mode === 'play' ? 'shape' : 'flow' : NEED[id]; }

  start(id = 'gear', short = false) { this.short = short; this.did = new Set(); this.to(id); }
  to(id) { this.at = id; this.told = false; clearTimeout(this.soon); this.a.go(this.step(id)); }
  next() { const R = this.route, i = R.indexOf(this.at); if (i < 0 || i === R.length - 1) return this.end(); this.to(R[i + 1]); }
  back() { const R = this.route, i = R.indexOf(this.at); if (i > 0) this.to(R[i - 1]); }
  // out of it, wherever that leaves one
  end(quiet) { const { S, store, go, render } = this.a, was = this.at; clearTimeout(this.soon); this.at = ''; store.set('walked', 1); if (quiet) return render(); if (S.mode === 'play' && S.surface) return go('play'); if (was === 'gear') return go('hello'); render(); }
  // the app went somewhere by itself, as it does after a scan: the walk goes with it, or stops
  follow(step) { if (!this.at || this.step(this.at) === step) return; const R = this.route, i = R.indexOf(this.at), n = R.findIndex((id, k) => k > i && this.step(id) === step), b = R.findIndex(id => this.step(id) === step); if (n >= 0) this.at = R[n]; else if (b >= 0) this.at = R[b]; else { this.at = ''; if (S_(this.a).surface) this.a.store.set('walked', 1); } this.told = false; }
  // something was done. Where that was all there was to do, it goes on after a moment
  see(what) { if (!this.at || this.did.has(what)) return; this.did.add(what); const L = this.ticks(); if (!L.length) return; this.a.render(); if (this.at === 'light' && what === 'full') { clearTimeout(this.soon); this.soon = setTimeout(() => { if (this.at === 'light') this.next(); }, 2200); } }

  // what is on this step's list, and whether it has been seen to happen
  ticks() {
    const { S, remote, touch, WIN, MAC, side } = this.a, d = k => this.did.has(k), n = remote.count > 0, met = n || (remote.host?.P?.size || 0) > 0;
    switch (this.at) {
      case 'light': return [[!!screen.isExtended || !!S.light?.full, `Connect the projector with a cable, as a <b>second</b> screen.<small>${WIN ? 'Press the Windows key and P together, then choose Extend.' : MAC ? 'System Settings, Displays, click the projector: Use as Extended display.' : 'Extended, not a copy of this one.'}</small>`], [!!S.light, 'Press the button below. A small window opens.'], [!!S.light?.full, 'Drag that window onto the projector, and click it once.<small>It fills the wall with a glowing frame. If Chrome asks to manage your displays, allow it, and the window goes there by itself.</small>']];
      case 'glow': return [[d('switched'), touch ? 'Tap something in the picture. Its light goes out.' : S.pretend ? 'Point at something in the picture and click. Its light goes out.' : 'Point at something, in the picture or right on the wall, and click. Its light goes out.'], [d('twice'), 'Do it again, and it comes back.']];
      case 'touch': return touch ? [[d('slid'), 'Drag a finger across the wall.'], [d('bloomed'), 'Press, hold, and let go.']] : [[d('slid'), S.pretend ? 'Move the mouse over the wall. The light swirls behind it.' : `Push the mouse off the ${side()} of this screen. It comes out on the wall, and the light swirls behind it.`], [d('bloomed'), 'Press, hold for a second, and let go.']];
      case 'phone': return [[met, 'Point your phone’s camera at the square, and tap the link.'], [n, 'Tap Start, then Allow.<small>That lets the phone feel where you point.</small>'], ...(S.mode === 'exhibit' ? [[d('chosen'), 'Tap a scene on the phone.']] : []), ...(S.mode === 'play' ? [] : [[d('aimed'), S.mode === 'stars' ? 'Tap Point, and aim at a star.' : 'Tap Point, and aim at the wall.<small>The first time, two rings light up on the wall. Aim at each and press.</small>']])];
    }
    return [];
  }
  list(L) { return L.length ? `<ol class="ticks">${L.map(([on, t]) => `<li class="${on ? 'on' : ''}"><i aria-hidden="true"></i><span>${t}</span>${on ? '<em class="vh">Done</em>' : ''}</li>`).join('')}</ol>` : ''; }

  // ---- the card
  card() {
    const a = this.a, { S, look, ear, h } = a, R = this.route, id = this.at, set = this.setup.includes(id), part = set ? this.setup : this.show, i = part.indexOf(id), L = this.ticks(), all = L.length && L.every(q => q[0]); let words = '', more = '', next = 'Next', off = false, quiet = L.length && !all;
    const p = (t, c = '') => `<p${c ? ` class="${c}"` : ''}>${t}</p>`, points = (...q) => `<ul class="points">${q.map(t => `<li>${t}</li>`).join('')}</ul>`;
    switch (id) {
      case 'gear': next = ''; words = h(a.phone ? 'See how it goes' : 'What have you got?', p(a.phone ? 'FlowScape learns the shape of a real wall and paints it with light. That takes a computer, a projector and a camera. Here you can walk through it on a pretend wall.' : 'FlowScape learns the shape of a real wall, then paints it with light. For that it needs a projector, a camera and a room you can darken.'));
        more = `<div class="own">${a.phone ? '' : '<button data-walk="mine"><b>I have a projector</b><span>About ten minutes, mostly putting things in place</span></button>'}<button data-walk="try"><b>${a.phone ? 'Show me' : 'Not yet, just show me'}</b><span>On a pretend wall. Two minutes, nothing to plug in</span></button></div>`; break;
      case 'stand': words = h('Stand the projector', p('Find it a place where it can stay. Once the wall is scanned it can’t move.')); more = points('Face the wall, so that the picture covers what you want to light. Crooked is fine.', 'In the projector’s own menu, turn off automatic keystone and focus.', 'Focus by hand until the corners are sharp.'); break;
      case 'light': words = h('Put light on the wall'); more = this.list(L) + (S.light ? '' : `<div class="row"><button class="go" data-a="open">Open the light</button></div>`) + (S.light?.full ? p(`Filling a ${S.light.w} × ${S.light.h} screen. Leave that window alone from here on.`, 'state ok') : '') + (S.mode === 'stars' && S.light ? p('<button class="link" data-walk="plain">It is a plain ceiling: skip the scan</button>', 'small') : ''); off = !S.light; break;
      case 'camera': words = h('Stand the camera', p('Put it about where people will stand, at eye height. The light is drawn to look right from there.')); more = points('Set it a little to one side of the projector: about 1 foot for every 8 to the wall. That step to the side is how it sees depth.', 'Your phone is the easiest, and needs no cable: in the next step, choose “My phone”. A USB webcam works, too. A laptop’s own camera does as a last resort.', 'Whatever it stands on must not wobble.'); next = 'Next: turn it on'; break;
      case 'eye': words = h('Check what it sees', p(a.seeing() ? 'All four sides of the glowing frame should be in the picture, and fill most of it.' : a.byPhone() ? 'Your phone watches the wall and works out its shape.' : 'Chrome asks whether it may use the camera. Allow it.')); more = a.eyes() + (a.seeing() || a.byPhone() ? '' : '<div class="row"><button class="go" data-a="cam">Turn the camera on</button></div>'); next = 'I see all four sides'; off = !a.seeing(); break;
      case 'scan': words = h('Let it learn the wall', p(S.pretend ? 'This is how a real scan goes. Stripes sweep the wall, and a camera works out where each pixel landed.' : 'Stripes sweep the wall for about 40 seconds while the camera works out where every pixel lands. This screen goes black. A chime says it’s done.')); more = (S.pretend ? '' : points('Make the room dark.', 'Nobody moves until the chime.')) + p('It flashes. Look away if that bothers you.', 'small') + `<div class="row"><button class="go" data-a="doscan" ${a.E() ? '' : 'disabled'}>Scan now</button>${!S.pretend && S.last ? '<button class="alt" data-a="last">Use the last scan</button>' : ''}</div>`; next = S.surface && this.did.has('scanned') ? 'Next' : ''; break;
      case 'walls': words = a.walls.busy ? h(a.walls.busy === 'seek' ? 'Finding the lines' : 'Laying it out', p('One moment.')) : h('Does the grid fit?', p(`${a.walls.many ? `The scan found ${a.found()}.` : 'The scan found one flat wall.'} ${S.pretend ? 'The squares should lie on ' + (a.walls.many ? 'them' : 'it') + ' like tiles' : 'On your wall, the squares should look square'}${a.walls.many ? ', and the bright lines should run along the real corners' : ''}.${S.pretend ? '' : ' If it got the shape wrong, tap the right one.'}`)); more = (S.pretend || a.walls.busy ? '' : a.walls.chips()) + p(a.walls.many ? `Is a line off? Drag it onto the real corner, here or on the wall, and it catches.${a.walls.changed ? ' <button class="link" data-a="undo">Undo that</button>' : ''}` : 'Is there a corner after all? You can show it later, under Edit objects.', 'small'); next = a.walls.busy ? '' : 'It fits'; break;
      case 'glow': words = h('Choose what glows', p('These are the things it found. Everything is lit to begin with.')); more = this.list(L) + p('Want only one or two? <button class="link" data-a="nothing">Put everything out</button> and click those. <button class="link" data-a="everything">Light it all again</button>', 'small'); break;
      case 'scene': { words = h('Pick a scene', p('Tap one, and watch the wall.')); more = `<div class="tiles">${PICKS.map(q => a.tile(q, 1)).join('')}</div>` + p(a.lit().length ? a.note(a.lit().at(-1)) : 'There are dozens. The rest come later.', 'small'); quiet = !this.did.has('scene'); break; }
      case 'sound': words = h('Give it sound', p(S.mode === 'stars' ? 'The first two are played by the sky itself: satellites on the drums, bright stars on a music box.' : 'The light moves to whatever it hears. These make themselves up as they play.')); more = `<div class="tones">${SOUNDS[S.mode === 'stars' ? 'stars' : 'exhibit'].map(q => a.tone(q)).join('')}${a.tone('off')}</div>` + a.volume() + p('Your own music comes later, in the menu.', 'small'); quiet = ear.kind === 'off'; break;
      case 'look': words = h('Set the look', p('First the colors, then how bright and how fast.')); more = a.palettes() + a.dials(); break;
      case 'touch': words = h('Touch the light', p('The wall feels a hand.')); more = this.list(L); next = all ? 'Next' : 'Skip this'; break;
      case 'phone': words = h(S.mode === 'play' ? 'Play with your phone' : 'Do it from the sofa', p(S.mode === 'play' ? 'It becomes the controller. Anybody else can join the same way.' : 'Your phone becomes the remote, and a light that goes where you point.')); more = `<div class="join">${remote_(a)}</div>` + this.list(L); next = all ? 'Next' : 'Skip this'; break;
      case 'here': words = h('Where are you?', p(`It shows the real stars over your head. Now it thinks you are in ${a.sky.place}.`)); more = a.parts.place(); break;
      case 'up': words = h('Which way does it point?'); more = a.parts.way(); break;
      case 'night': words = h('When?', p('The sky as it stands now, tonight, or running through the whole night.')); more = a.parts.when(); break;
      case 'done': words = h(S.mode === 'stars' ? 'That’s your sky' : 'That’s your show', p(a.sum())); next = ''; quiet = false; more = `<div class="row"><button class="go" data-walk="watch">Watch it</button><button class="alt" data-walk="end">Open the menu</button></div><h3>From here on</h3><ul class="points map"><li data-mark="menu"><b>The menu is your show.</b> Tap a part to change it. Click the picture to put the menu away, and again to bring it back.</li>${S.surface && !a.phone ? '<li data-mark="editb"><b>Edit objects</b> chooses what glows.</li>' : ''}${a.phone ? '' : '<li data-mark="pairb"><b>Pair a phone</b> brings the remote back.</li>'}<li data-mark="modes"><b>${['Exhibit', 'Play', 'Stars'].filter(q => q.toLowerCase() !== S.mode).join(' and ')}</b> do something else with the same wall.</li>${a.phone ? '' : '<li data-mark="shop"><b>Workshop</b> has every dial there is, if you want them.</li>'}</ul>`; break;
    }
    const first = R.indexOf(id) === 0; return `<div class="beads" role="img" aria-label="${set ? 'Setting up' : 'Your first show'}: step ${i + 1} of ${part.length}"><b>${set ? 'Setting up' : S.mode === 'stars' ? 'Your first sky' : S.mode === 'play' ? 'One more thing' : 'Your first show'}</b><span>${part.map((_, k) => `<i class="${k < i ? 'past' : k === i ? 'now' : ''}"></i>`).join('')}</span></div>${words}${more}${id === 'done' ? '' : `<div class="row turn">${first ? '' : '<button class="alt" data-walk="back">Back</button>'}${next ? `<button class="${quiet ? 'alt' : 'go'}" data-walk="next" ${off ? 'disabled' : ''}>${next}</button>` : ''}<button class="link" data-walk="leave">Leave the tour</button></div>`}`;
  }
  // which picture stands beside it, if any
  get picture() { const { S, narrow } = this.a; return narrow() ? '' : this.at === 'light' && S.light ? 'light' : SEE[this.at] || ''; }
  press(k) {
    const a = this.a; if (k === 'next') this.next(); else if (k === 'back') this.back(); else if (k === 'leave') this.end(); else if (k === 'end') this.end(true); else if (k === 'watch') { this.end(true); a.watch(); }
    else if (k === 'mine') { a.S.kind = 'real'; a.S.noscan = false; this.to('stand'); } else if (k === 'try') { this.at = 'scan'; a.demo(a.S.mode === 'stars' ? 'vault' : 'mantel', 'scan'); } else if (k === 'plain') { a.plain(); this.to('here'); }
  }
}
const S_ = a => a.S, remote_ = a => { const r = a.remote; if (r.state === 'off') r.open(); return `<canvas class="qr" aria-label="Square code that opens the remote on a phone"></canvas><div><p class="small">${r.state === 'open' ? `Or open <b>linglab.org/flowscape/join</b> on the phone and type <b class="six">${r.code.toUpperCase()}</b>` : r.state === 'shut' ? 'Phones can’t join just now. The relay that introduces them is closed. Skip this, and try later.' : 'Getting the code ready.'}</p></div>`; };

// ---- afterwards. One thing worth trying at a time: [id, what, why, how it is started, whether it has been done, whether it makes sense here]
export class Lessons {
  constructor(a) { this.a = a; const S = a.store; this.L = [
    ['phone', 'Do it from the sofa', 'Your phone can be the remote, and point at the wall.', a.pair, () => a.remote.count > 0 || !!S.get('phones', 0) || a.phone],
    ['keep', 'Keep this wall', 'For a projector that stays put. Save the setup, and next time there is no scan.', a.keep, () => !!a.S.saved?.id, () => a.S.kind === 'real' && !a.S.pretend],
    ['far', 'Open the ceiling, change the floor', 'Stars, snow or a golden dome overhead. Water or a dance floor underfoot.', a.far, () => ['roof', 'ground'].some(k => (a.look[k] || 'auto') !== 'auto'), () => a.S.mode === 'exhibit' && a.above().sides.length > 1],
    ['names', 'Bring your things to life', 'Tap a clock, a lamp or a vase, say what it is, and it wakes up with the music.', a.names, () => !!a.S.surface?.things?.length],
    ['shows', 'Put an exhibit together', 'Some music, a few effects, and when each of them is there.', () => a.exhibits(), () => !!S.get('exhibits', [])?.length],
    ['layers', 'Put a second scene on top', 'Scenes add up as light.', a.layers, () => a.lit().length > 1],
    ['lead', 'Let the music choose the light', 'Scenes and colors that suit its key and its mood.', a.music, () => a.ear.kind !== 'off' && !!a.look.lead],
    ['objects', 'Put something out', 'Choose which things on the wall glow.', a.edit, () => !!a.S.surface?.touched],
    ['watch', 'Put the menu away', 'Click the picture, and only the wall is left. Click again to bring it back.', a.watch],
    ['song', 'Play it your own music', 'A song, the room’s microphone, or a Chrome tab.', a.music, () => ['mic', 'song', 'tab'].includes(a.ear.kind)],
    ['drift', 'Let it change by itself', 'Now and then another scene takes over.', a.scene, () => !!a.look.drift],
    ['play', 'Play a game on this wall', 'Pinball, moths, a silk to swing on. Your shelves are the level.', () => a.pick('play')],
    ['stars', 'Open the wall to the sky', 'The real stars over you, right now.', () => a.pick('stars')],
    ['work', 'Turn every dial', 'The Workshop has them all.', a.workshop],
  ]; }
  get known() { return this.a.store.get('known', {}); }
  learn(id) { const K = this.known; if (!K[id]) this.a.store.set('known', { ...K, [id]: 1 }); }
  get next() { const K = this.known; for (const q of this.L) { if (K[q[0]] || q[5] && !q[5]()) continue; if (q[4]?.()) { this.learn(q[0]); continue; } return q; } return null; }
  card() { const q = this.next; return q ? `<div class="try"><small>Try next</small><b>${q[1]}</b><span>${q[2]}</span><div class="row"><button class="alt" data-learn="${q[0]}">Show me</button><button class="link" data-skip="${q[0]}">Not now</button></div></div>` : ''; }
  press(id) { const q = this.L.find(l => l[0] === id); this.learn(id); q?.[3](); }
}
