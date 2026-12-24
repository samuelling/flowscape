// Who is who in Vines: eight climbing plants, one for each seat, and the brambles that belong to the wall. The pictures of their flowers and leaves are grown by vines/make/plants.py.
// c: the light they are seen by; vein: another one for their leaves, where that would turn them brown; bark, leaf: what they are made of; row: where their pictures are; hang: their flowers hang down in strings; big: how large a flower is; gap: how far apart leaves stand
export const PLANTS = [
  { name: 'Rose', css: '#ff4d6d', full: 'a rose', vein: [.34, .42, .16], c: [1, .13, .27], bark: [.17, .035, .05], leaf: [.050, .20, .060], row: 0, big: .056, size: .031, gap: 6 },
  { name: 'Glory', css: '#5b8cff', full: 'a morning glory', c: [.13, .33, 1], bark: [.045, .07, .17], leaf: [.030, .16, .17], row: 1, big: .058, size: .027, gap: 6 },
  { name: 'Gold', css: '#ffc83d', full: 'a golden trumpet', c: [1, .62, .07], bark: [.16, .11, .035], leaf: [.12, .19, .035], row: 2, big: .058, size: .030, gap: 5 },
  { name: 'Jade', css: '#2ff0c0', full: 'a jade vine', c: [.03, .92, .66], bark: [.03, .12, .10], leaf: [.030, .20, .13], row: 3, hang: 1, big: .078, size: .032, gap: 6 },
  { name: 'Wisteria', css: '#a877ff', full: 'a wisteria', c: [.50, .22, 1], bark: [.10, .06, .17], leaf: [.075, .15, .15], row: 4, hang: 1, big: .082, size: .035, gap: 6 },
  { name: 'Fire', css: '#ff7a2f', full: 'a fire trumpet', vein: [.72, .42, .08], c: [1, .27, .03], bark: [.18, .07, .03], leaf: [.13, .16, .035], row: 5, big: .060, size: .033, gap: 6 },
  { name: 'Jasmine', css: '#dfe8ff', full: 'a jasmine', c: [.74, .82, 1], bark: [.12, .13, .15], leaf: [.075, .19, .13], row: 6, big: .058, size: .032, gap: 6 },
  { name: 'Passion', css: '#a6f03c', full: 'a passionflower', c: [.42, 1, .06], bark: [.07, .14, .03], leaf: [.085, .23, .025], row: 7, big: .062, size: .033, gap: 6 },
];
// what grows by itself, with thorns
export const BRAMBLE = { name: 'Brambles', c: [.40, .36, .46], bark: [.095, .060, .068], leaf: [.055, .085, .068], row: 8, big: .040, size: .028, gap: 8, thorns: 1 };
export const NAMES = PLANTS.map(p => p.name), kind = v => v.slot >= 0 ? PLANTS[v.slot % 8] : v.show ? PLANTS[[1, 0, 2, 3, 4, 7][(-v.slot - 1 + (v.dress || 0)) % 6]] : BRAMBLE;
export const COLS = 14, ROWS = 9, OPEN = 12;   // how the pictures are laid out: twelve from the bud to the open flower, then two leaves
