// Who sings. Each of them is a set of measures for the relief in face.js, and a voice.
const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
// jaw: [width, chin, cheek bones], eyes: [apart, size, slant, how deep they lie], nose: [length, width, tip, how far it stands out], lips: [upper, lower, width, lower down], brows: [how thick, arch, height], age, tash: [how much, 0 hangs 1 turns up], beard, lash, hair: [0, 0], white: how grey, spot
export const PEOPLE = [
  { name: 'basso', jaw: [.95, .8, .5], eyes: [1.02, .95, .06, .9], nose: [1.10, .9, .9, .8], lips: [.3, .8, 1.05, .02], brows: [1, .3, .02], age: .7, tash: [1, 0], beard: 1, lash: 0, hair: [0, 0], white: .85, spot: 0 },
  { name: 'baritone', jaw: [1, 1, .3], eyes: [1, .95, 0, .6], nose: [1.05, .6, .6, .7], lips: [.2, .6, 1.05, 0], brows: [.8, .2, 0], age: .25, tash: [.9, 1], beard: 0, lash: 0, hair: [0, 0], white: .1, spot: 0 },
  { name: 'cantor', jaw: [.75, .6, .6], eyes: [1, 1, -.05, .7], nose: [1.2, .4, .4, 1], lips: [.3, .5, .95, .02], brows: [.6, .5, 0], age: .35, tash: [0, 0], beard: .8, lash: 0, hair: [0, 0], white: .3, spot: 0 },
  { name: 'tenor', jaw: [.6, .7, .7], eyes: [1, 1.08, -.08, .4], nose: [1.05, .3, .4, .7], lips: [.4, .6, 1, 0], brows: [.45, .8, -.02], age: .1, tash: [.4, 1], beard: 0, lash: .2, hair: [0, 0], white: 0, spot: 0 },
  { name: 'alto', jaw: [.7, .4, .8], eyes: [1.02, 1.16, -.10, .3], nose: [.95, .4, .5, .45], lips: [1, 1, 1.04, 0], brows: [.22, 1, -.04], age: 0, tash: [0, 0], beard: 0, lash: 1, hair: [0, 0], white: 0, spot: 0 },
  { name: 'granny', jaw: [.75, .5, 1], eyes: [.98, .95, .12, .6], nose: [.95, .6, .9, .5], lips: [.2, .35, .9, .02], brows: [.2, .8, 0], age: .9, tash: [0, 0], beard: 0, lash: .2, hair: [0, 0], white: 1, spot: 0 },
  { name: 'mezzo', young: .4, jaw: [.62, .35, .5], eyes: [1, 1.22, -.05, .2], nose: [.86, .2, .4, .35], lips: [.8, .9, .95, 0], brows: [.28, .8, -.05], age: 0, tash: [0, 0], beard: 0, lash: 1, hair: [0, 0], white: 0, spot: 0 },
  { name: 'diva', jaw: [.85, .25, .8], eyes: [1.02, 1.18, -.15, .3], nose: [.88, .3, .6, .4], lips: [.9, 1, .90, 0], brows: [.14, 1.4, -.07], age: 0, tash: [0, 0], beard: 0, lash: 1, hair: [0, 0], white: 0, spot: 1 },
  { name: 'boy', young: 1, jaw: [.9, .1, .9], eyes: [1.05, 1.34, 0, 0], nose: [.70, .3, 1, .15], lips: [.4, .5, .80, -.01], brows: [.35, .5, -.08], age: 0, tash: [0, 0], beard: 0, lash: .3, hair: [0, 0], white: 0, spot: 0 },
  { name: 'girl', young: 1, jaw: [.85, .1, .9], eyes: [1.05, 1.40, -.04, 0], nose: [.66, .2, .8, .10], lips: [.6, .7, .72, -.01], brows: [.18, .7, -.08], age: 0, tash: [0, 0], beard: 0, lash: 1, hair: [0, 0], white: 0, spot: 0 },
  { name: 'youth', young: .25, jaw: [.72, .55, .55], eyes: [1, 1.12, -.02, .35], nose: [.98, .35, .5, .6], lips: [.45, .7, .98, 0], brows: [.6, .55, -.03], age: 0, tash: [0, 0], beard: 0, lash: .25, hair: [0, 0], white: 0, spot: 0 },
];
// what a mouth does for a sound: how far it opens, how wide it is, a smile, how far the lips come forward
export const SHAPES = { a: [.95, .62, .05, 0], o: [.62, .34, 0, .75], u: [.30, .16, 0, 1], i: [.30, 1, .55, 0], e: [.52, .88, .25, 0], m: [0, .5, .1, .1], s: [0, .62, .9, 0] };
const HUES = ['#5a6bff', '#3f8dff', '#27b7ff', '#1fe0c8', '#54e86a', '#c9e33a', '#ffc233', '#ff8a3a', '#ff5a7d', '#c56bff'].map(rgb);
// p: lids, open, wide, smile, pout, brows, tilt, gaze, puff, turn, lamp, sing, eyes, gain
export function pose(q, p = {}) {
  const v = p.v ? SHAPES[p.v] : null, k = p.k ?? 1, { lid = 1, lid2 = lid, open = v ? v[0] * k : 0, wide = v ? .5 + (v[1] - .5) * k : .5, smile = v ? v[2] * k : .1, pout = v ? v[3] * k : 0, brow = 0, brow2 = brow, tilt = 0, gaze = [0, 0], puff = 0, turn = [0, 0], lamp = [-.62, -.62, .42, 1.25], sing = v ? k : 0, eye = .5, gain = 1, hue } = p, c = hue || HUES[PEOPLE.indexOf(q) % 10];
  return [lid, lid2, open, wide, smile, pout, brow, brow2, tilt, gaze[0], gaze[1], puff, turn[0], turn[1], 0, 0, q.jaw[0], q.jaw[1], q.jaw[2], q.young || 0, ...q.eyes, ...q.nose, ...q.lips, ...q.brows, q.age, q.tash[0], q.tash[1], q.beard, q.lash, PEOPLE.indexOf(q) * .37 + .1, q.hair[0], q.hair[1], q.spot, ...lamp, ...c, q.white, sing, eye, gain, 0];
}
