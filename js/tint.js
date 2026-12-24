// Colors for a key. Twelve keys go round the circle of fifths, so the ones that share most of their notes lie side by side, and the colors go round with them, as Scriabin had them:
// C is red, G orange, D gold, A green, E a cold sea green, B blue, and on through violet and rose. A minor key has the place of the major that shares its notes, only deeper and cooler.
// What is bright carries the color of the key and moves with the chords, further round the wheel the further the chord is from home. What is dark leans to the blue side of it, as shadows do: a dark orange thrown on a wall is only brown.
const WHEEL = [22, 50, 80, 146, 190, 232, 262, 288, 312, 338, 360, 372, 382], mod = (a, n = 12) => ((a % n) + n) % n, mix = (a, b, k) => a + (b - a) * k;
// where a key or a chord stands on the circle, 0 to 12, and its hue there. Places in between are allowed
export const place = (pc, minor) => mod((pc + (minor ? 3 : 0)) * 7), hueAt = p => { const q = mod(p), i = Math.floor(q); return mix(WHEEL[i], WHEEL[i + 1], q - i); };
export const apart = (a, b) => mod(b - a + 6) - 6;
// OKLCH to light, as strong as a screen can still show it
const lin = (L, C, h) => { const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.2914855480 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.7076147010 * s]; };
export function light(L, C, h) { let lo = 0, hi = C, v = lin(L, C, h); if (Math.max(...v) > 1.0001 || Math.min(...v) < -.0001) { for (let i = 0; i < 14; i++) { const c = (lo + hi) / 2, q = lin(L, c, h); if (Math.max(...q) > 1 || Math.min(...q) < 0) hi = c; else lo = c; } v = lin(L, lo, h); } return v.map(x => Math.min(1, Math.max(0, x))); }
// the shadow of a hue: k of the way to blue, by the shorter road, and further for yellow, which has no dark
const shade = (h, k) => { const d = mod(272 - h + 180, 360) - 180, q = (mod(h + 180, 360) - 180 - 78) / 42, y = Math.exp(-q * q); return h + d * Math.min(1, k * (1 + 1.1 * y)); };
// Ways to go with a home color: where the two accents lie from it, and how far the chord carries them. pearl, wisp, ember
export const WAYS = {
  near: { h: [18, 34, -44], go: [16, 34, 24] },          // neighbours only
  across: { h: [150, 168, -26], go: [12, 30, 26] },      // one light from the far side
  three: { h: [40, 116, -108], go: [14, 34, 24] },       // three, evenly round
  dusk: { h: [-30, 70, -88], go: [16, 34, 24] },         // both sides of it
};
// home: a place on the circle. off: how many fifths the chord stands from it. low: minor, 0..1. warm: how glad and full it sounds, 0..1
export function tint({ home = 0, off = 0, way = 'near', low = 0, warm = .5, turn = 0 }) {
  const W = WAYS[way] || WAYS.near, H = hueAt(home) + turn, d = Math.max(-4, Math.min(4, off)), up = (warm - .5) * .10;
  return new Float32Array([light(mix(.38, .33, low) + up * .6, .31, shade(H, mix(.34, .48, low)) + 3 * d), light(mix(.50, .43, low) + up, .30, shade(H, mix(.12, .24, low)) + 7 * d), light(mix(.92, .89, low), mix(.085, .075, low), H + W.h[0] + W.go[0] * d), light(mix(.80, .76, low) + up * .5, .24, H + W.h[1] + W.go[1] * d), light(mix(.65, .60, low) + up, .27, shade(H + W.h[2] + W.go[2] * d, .10))].flat());
}
