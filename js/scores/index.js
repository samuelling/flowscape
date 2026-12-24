// Music for the wall and for the game, each played by the engine of another of Sam's apps.
// A score answers: scene(name, movement) with title, plan, dance, rest, bloom, end, free or off; accent(kind, {i, last, x}); skate(speed, x); line(length); level(positions); tone(i, from); close().
const ALL = [
  { id: 'ascent', tag: 'Wide, slow, epic', name: 'Ascent', from: 'FlowScape', line: 'Wide synths that climb with her and open when she blooms.', wall: 'Wide synth pads drift, then something stirs, climbs, holds its breath and opens. No two climbs are alike.', get: () => import('./ascent/index.js').then(m => m.ascent) },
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
