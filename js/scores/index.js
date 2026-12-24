// Music for the wall and for the game: pieces written for FlowScape, which write themselves as they play, and engines from Sam's other apps.
// A piece with a page of its own (own) also says where it is (say), and can be sent on to its next part (go).
// A score answers: scene(name, movement) with title, plan, dance, rest, bloom, end, free or off; accent(kind, {i, last, x}); skate(speed, x); line(length); level(positions); tone(i, from); close().
const ALL = [
  { id: 'ascent', own: true, tag: 'Wide, slow, epic', name: 'Ascent', from: 'FlowScape', line: 'Wide synths that climb with her and open when she blooms.', wall: 'Wide synth pads drift, then something stirs, climbs, holds its breath and opens. No two climbs are alike.', get: () => import('./ascent/index.js').then(m => m.ascent) },
  { id: 'slow', own: true, tag: 'Ambient, loops of tape', name: 'Slow Weather', from: 'FlowScape', line: 'Loops of tape that never line up. Every few minutes the weather changes.', wall: 'A soft piano at half speed, voices that hold one note each, and loops of tape that never come round together. Every few minutes the weather changes.', go: 'Change the weather', say: A => A.name === 'stir' ? 'Something is moving in' : A.word, get: () => import('./slow/index.js').then(m => m.slow) },
  { id: 'chamber', tag: 'Strings, harp, drums', name: 'Chamber band', from: 'The Mutt', line: 'A new piece for every scan, on recorded strings, harp and drums.', wall: 'Slow pieces for strings and harp, written as they play.', get: () => import('./chamber.js').then(m => async (c, o, p) => m.chamber(c, o, p.slow ? { ...p, program: m.slow(p.seed || 1) } : p)) },
  { id: 'frisky', tag: 'Small and delicate', name: 'Music box', from: 'Frisky', line: 'Drawing winds the spring. Her dance lets it run.', wall: 'A modelled music box, pinned with a tune that never lines up the same way twice.', get: () => import('./frisky.js').then(m => m.frisky) },
  { id: 'glass', tag: 'Rubbed glasses', name: 'Wet glass', from: 'GlassHouse', line: 'Her blades are the finger on the rim.', wall: 'Forty tuned glasses, rubbed and tapped.', get: () => import('./glass.js').then(m => m.glass) },
  { id: 'guitar', tag: 'Nylon strings', name: 'Guitar', from: 'Acoustic', line: 'Nylon strings: a waltz, a tango, a bulería.', wall: 'A nylon guitar in a wooden hall.', get: () => import('./guitar.js').then(m => m.guitar) },
  { id: 'orbit', tag: 'Dub, and a drum machine', name: 'Radar', from: 'Orbitakt', line: 'A beam circles her. Saints and lilies sound as it passes.', wall: 'A radar beam plays whatever it sweeps over, through a dub desk.', get: () => import('./orbit.js').then(m => m.orbit) },
  { id: 'worms', tag: 'Modular, a little odd', name: 'Worms', from: 'Nematone', line: 'Worms graze the lilies and their nerves play synths.', wall: 'Six worms and their nervous systems, on modular voices.', get: () => import('./worms.js').then(m => m.worms) },
  // only under the stars: it is played by them
  { id: 'ambit', name: 'Ambit', from: 'Ambit', sky: true, get: () => import('./ambit/index.js').then(m => m.ambit) },
];
export const SCORES = ALL.filter(s => !s.sky), isScore = id => ALL.some(s => s.id === id);
export async function open(id, ctx, out, opts = {}) { const s = ALL.find(q => q.id === id) || ALL[0]; return (await s.get())(ctx, out, opts); }
