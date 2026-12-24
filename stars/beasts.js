// How each figure of the sky moves. Every one of them is a function of what it is doing, and sets its bones; what it carries of light (a bow, a string, an arrow) it gives back as lines.
import { add, sub, mul, unit, cross, mix3, mix, clamp, ease, span, keys, spin, mm, mv, ONE, dot } from './rig.js';

// ---- the Hunter. In the sky he holds his bow out in one hand, and the other is up behind his head: he is reaching for an arrow.
// q.step goes from 0, as he stands in the stars, to 1, an arrow taken; 2, on the string; 3, drawn; and past that, let go. q.up: how high he aims
export function hunter(rig, q) {
  const s = q.step, T = q.t, br = Math.sin(T * 1.5) * .5 + .5, draw = s < 3 ? span(2.05, 3, s) : 0, kick = s >= 3 ? Math.exp(-(s - 3) * 9) : 0, a = mix(0, q.up || 0, span(1.6, 2.7, s)), A = unit([Math.cos(a), Math.sin(a), mix(.10, .02, span(2, 3, s))]);
  rig.rest([0, 0, 0]); const st = q.stance ?? 1;   // legs apart, the weight on the back one while he draws
  rig.lift = [mix(0, -.022, draw), 0, 0]; rig.go(0); rig.turn('spine', [0, 0, 1], a * .30 - .02 * draw).turn('spine', [0, 1, 0], .10 * draw - .06 * span(.2, 1, s) * (1 - span(1, 2, s))); rig.turn('chest', [0, 0, 1], a * .35 + .015 * br).turn('chest', [1, 0, 0], -.02 * br).turn('chest', [0, 1, 0], .10 * draw);
  const look = keys(s, [[0, .25], [.5, .05], [1, -.35], [1.5, .75], [2, 1.15], [3, 1.28]]); rig.turn('neck', [0, 1, 0], look * .42).turn('neck', [0, 0, 1], a * .1); rig.turn('head', [0, 1, 0], look * .58).turn('head', [0, 0, 1], a * .22 - .05 * draw);
  // the hand that holds the bow: out to the side in the stars, nearer while the arrow goes on, and out again
  const SL = rig.head('armL'), SR = rig.head('armR'), full = .345, out = add(SL, A, full), near = add(SL, unit([.80, -.42, .55]), .24), L = keys(s, [[0, 0], [1, .12], [1.55, 1], [2.05, .92], [2.6, .1], [3, 0]]), WL = mix3(add(out, [0, .008 * Math.sin(T * 1.1), 0]), near, L), B = mix3(A, unit([.86, -.34, .28]), L);
  rig.turn('clavL', [0, 0, 1], .10 + .04 * draw); rig.reach('armL', 'foreL', WL, [.1, -1, -.25], 0, 0); rig.aim('handL', unit(add(B, [0, .10, .05])));
  const G = add(rig.at('handL', rig.B[rig.id.handL].t), [0, -.004, 0]), side = unit(cross(B, [0, 0, 1])), U = unit(sub(side, mul(B, dot(side, B)))).map(v => v * (side[1] < 0 ? -1 : 1));
  // the other: up, to the quiver, over to the string, and back with it to his chin
  const chin = add(rig.at('head', add(rig.B[rig.id.head].h, [.0, .012, .078])), [-.012, -.004, .012]), brace = add(G, B, -.070), quiv = rig.at('chest', [-.165, 1.045, -.10]), star = add(SR, unit([-.30, .95, .02]), .325), nock = s < 3 ? mix3(brace, chin, draw) : brace;
  const hand = s < 1 ? keys(s, [[0, star], [.55, add(quiv, [-.02, .05, .02])], [1, quiv]]) : s < 2 ? keys(s, [[1, quiv], [1.35, add(SR, [-.06, .30, .16])], [1.72, add(mix3(SR, brace, .5), [0, .13, .16])], [2, brace]]) : s < 3 ? nock : add(chin, mul(A, -.13 * (1 - Math.exp(-(s - 3) * 7)))), pole = s < 2 ? keys(s, [[0, [-1, .1, .1]], [1, [-1, .5, .3]], [1.7, [-1, -.1, .4]], [2, [-.8, -.7, .1]]]) : keys(s, [[2, [-.8, -.7, .1]], [2.5, [-1, .12, -.1]], [3, [-1, .30, -.28]]]);
  rig.turn('clavR', [0, 0, 1], keys(s, [[0, -.32], [1, -.30], [2, .06], [3, -.12]])); const fore = rig.B[rig.id.foreR], dirR = s > 1.6 ? unit(add(mul(B, 1), [0, .05, 0])) : unit(sub(hand, SR)), wrist = sub(hand, mul(dirR, mix(.02, .062, span(1.6, 2.1, s)))); rig.reach('armR', 'foreR', s > 1.6 ? wrist : mix3(hand, wrist, span(1.3, 1.6, s)), pole); if (s > 1.4) rig.aim('handR', mix3(rig.B[rig.id.handR].d, dirR, span(1.4, 2, s)));
  // he stands wide, the front knee giving a little as he draws
  rig.aim('legL', unit([.30 + .05 * draw, -.93, .13 + .05 * draw])).aim('shinL', unit([.16 + .02 * draw, -.98, -.10])).aim('footL', unit([.80, -.34, .50])); rig.aim('legR', unit([-.30, -.95, .03])).aim('shinR', unit([-.20 - .06 * draw, -.975, -.09])).aim('footR', unit([-.40, -.42, .82]));
  const low = Math.min(rig.tail('footL')[1], rig.tail('footR')[1]); rig.lift = add(rig.lift, [0, -low + .012, 0]); rig.go(0); const dy = [0, -low + .012, 0], g = add(G, dy), n = add(nock, dy), h = add(hand, dy);
  // the bow: two limbs that bend as the string comes back, with their tips turned forward again
  const bow = [], hh = mix(.265, .235, draw) + .012 * kick * Math.sin(T * 60), k = mix(.070, .150, draw) - .02 * kick; for (let i = -16; i <= 16; i++) { const u = i / 16, v = Math.abs(u); bow.push(add(add(g, U, Math.sign(u) * hh * (v - .12 * v * v * v)), B, .012 - k * v ** 1.75 + .040 * clamp((v - .78) / .22) ** 1.6 - .012 * Math.exp(-v * v * 60))); }
  const on = s > 1.98 && s < 3, string = on ? [bow[1], n, bow[31]] : [bow[1], add(add(mix3(bow[1], bow[31], .5), B, .010 * kick * Math.sin(T * 70)), [0, 0, 0]), bow[31]], lines = [{ p: bow, w: 1.5, k: 1.0 }, { p: string, w: .45, k: .75 }];
  const al = .43; if (s > .98 && s < 3) { const d = s < 1.9 ? unit(keys(s, [[1, [-.42, .82, -.05]], [1.4, [.1, .9, .3]], [1.9, B]])) : B, tail = s < 1.98 ? h : n; lines.push({ p: [tail, add(tail, d, al)], w: .8, k: 1.5, arrow: true }); }
  return { lines, grip: g, nock: n, aim: B, tip: add(n, B, al) };
}

// ---- birds. Head up the page, back towards us, wings spread along x: that is how they hang in the sky. q.beat: where in a wingbeat (0 up, .5 down), q.power: how hard it beats, 0 is a glide;
// q.fold: wings drawn in, 0 to 1; q.neck: which way the neck bends, [to the right, up]; q.spread: the tail; q.R, q.at: how the whole bird is turned and where it is
function wings(rig, q, o = {}) {
  const w = q.beat * 6.2832, P = q.power, F0 = q.fold || 0, L = o.lag ?? .55, up = Math.cos(w), c1 = Math.cos(w - L), c2 = Math.cos(w - 2 * L), rise = Math.max(0, -Math.sin(w - .25)), base = q.dihedral ?? .10;   // rise: the wing is on its way up, half closed
  const e1 = base + P * (o.swing ?? .62) * (up * .92 + .10), e2 = P * .42 * c1 - .04, e3 = P * .52 * c2 - .10 + (1 - P) * .12, f = clamp(F0 + P * rise * (o.close ?? .42)), load = P * Math.sin(w - .1);
  for (const s of [1, -1]) { const S = s > 0 ? '+' : '-', Y = [0, 1, 0], Z = [0, 0, 1], X = [1, 0, 0], g = (q.bank_ || 0) * s;
    rig.bend('hum' + S, Z, -s * f * 1.02).bend('hum' + S, Y, -s * (e1 + g)); rig.bend('ulna' + S, Z, s * f * 1.92).bend('ulna' + S, Y, -s * e2); rig.bend('hand' + S, Z, -s * f * 2.15).bend('hand' + S, Y, -s * e3); const tw = -.16 * load - .05; rig.bend('hand' + S, X, tw);
    // the feathers: spread like fingers, or laid together, and bent back by the air
    const n = rig.np ??= rig.B.filter(b => /^p\d+\+$/.test(b.n)).length; for (let i = 0; i < n; i++) { const u = i / (n - 1), name = `p${i}${S}`; rig.bend(name, Z, s * f * mix(.55, -1.05, u) * -1).bend(name, Y, s * load * .34 * u * u).bend(name, X, -load * .10 * (1 - u)); }
    for (let i = 0; i < 13; i++) { const u = i / 12; rig.bend(`s${i}${S}`, Z, -s * f * mix(1.05, .85, u) * .82).bend(`s${i}${S}`, X, -load * .13); } for (let i = 0; i < 6; i++) rig.bend(`t${i}${S}`, Z, s * f * mix(.55, .95, i / 5)).bend(`t${i}${S}`, X, -load * .08); }
}
function fowl(rig, q, o) {
  const w = q.beat * 6.2832, R = q.R || ONE, bob = -.030 * q.power * Math.cos(w - .5), nb = o.neck; rig.rest(add(q.at || [0, 0, 0], mv(R, [0, 0, bob])), R); const pit = .05 * q.power * Math.sin(w - .4); rig.bend('body', [1, 0, 0], pit);
  const [nx, ny] = q.neck || [0, 0], sag = (q.sag ?? .05), hold = -pit - .03 * q.power * Math.sin(w - .9); for (let i = 0; i < nb; i++) { const u = (i + .5) / nb; rig.bend(`neck${i}`, [1, 0, 0], ny / nb * 1.6 * (1 - .3 * u) + sag * Math.sin((u - .10) * 6.2832) * (7 / nb) * .55 + hold / nb).bend(`neck${i}`, [0, 0, 1], -nx / nb * (.5 + u)); } rig.bend('head', [1, 0, 0], -ny * .45 - sag * .5).bend('head', [0, 0, 1], nx * .22);
  const n = rig.nt ??= rig.B.filter(b => /^tail\d+$/.test(b.n)).length, sp = q.spread ?? .3; for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1; rig.bend(`tail${i}`, [0, 0, 1], u * (sp - .3) * o.fan).bend(`tail${i}`, [1, 0, 0], -(q.brake || 0) * .7 + .05 * q.power * Math.sin(w - 1)); }
  wings(rig, q, o); return { lines: [] };
}
export const swan = (rig, q) => fowl(rig, q, { neck: 7, fan: .7, swing: .60, close: .34, lag: .62 }), eagle = (rig, q) => fowl(rig, q, { neck: 2, fan: 1.0, swing: .66, close: .46, lag: .50 });

// ---- things on four legs, looking to the right. q.run: 0 stands, 1 goes as fast as it can; q.leg: how far through a stride (0 to 1); q.low: the head goes down to charge; q.nod, q.look: up and down, to and from us; q.paw: one hoof scrapes the ground
const STEP = { walk: [0, .5, .25, .75], gallop: [0, .12, .46, .60] };   // hind left, hind right, fore left, fore right: when each comes down
function beast(rig, q, o) {
  const B = rig.B, id = rig.id, has = n => id[n] !== undefined, T = q.t || 0, go = clamp(q.go ?? 0), run = clamp(q.run ?? 0), L = o.long, br = Math.sin(T * 1.7), w = q.leg * 6.2832, R = q.R || ONE, F = v => mv(R, v), X = F([1, 0, 0]), Y = F([0, 1, 0]), Z = F([0, 0, 1]);
  // the back swings like a see-saw in a gallop, and hardly at all in a walk
  const pit = go * mix(.012 * Math.sin(2 * w), (o.pitch ?? .13) * Math.sin(w - 1.1), run) + (q.pitch || 0), bob = go * mix(.006 * Math.cos(2 * w), (o.bob ?? .045) * Math.cos(w - 2.5), run), flex = go * run * (o.flex ?? .10) * Math.cos(w - 2.2);
  rig.rest(add(q.at || [0, 0, 0], F([0, bob - .012 * run * go, 0])), R); rig.bend('hips', [0, 0, 1], pit + flex * .7); rig.bend('back', [0, 0, 1], -flex * .9); if (has('chest')) rig.bend('chest', [0, 0, 1], -flex * .5 + .010 * br);
  const low = q.low || 0, nod = (q.nod || 0) - pit * .7 + go * run * .07 * Math.sin(w - .3), nn = has('neck2') ? 3 : 1; for (let i = 0; i < nn; i++) rig.bend(`neck${i}`, [0, 0, 1], (nod - low * (o.dip ?? .62)) / nn).bend(`neck${i}`, [0, 1, 0], (q.look || 0) * .55 / nn); rig.bend('head', [0, 0, 1], nod * .25 - low * (o.tuck ?? .30) + .012 * br).bend('head', [0, 1, 0], (q.look || 0) * .45); if (has('jaw')) rig.bend('jaw', [0, 0, 1], -(q.jaw || 0));
  // each foot: on the ground it goes back under the body, in the air it comes forward again
  const ground = B[id[has('FTL') ? 'FTL' : 'F3L']], reachy = L * mix(o.walk ?? .30, o.gallop ?? .62, run), duty = mix(.62, .27, run); [['B', 'L', 0], ['B', 'R', 1], ['F', 'L', 2], ['F', 'R', 3]].forEach(([k, s, i]) => {
    const p = ((q.leg - mix(STEP.walk[i], STEP.gallop[i], ease(run * 1.6))) % 1 + 1) % 1, on = p < duty, u = on ? p / duty : (p - duty) / (1 - duty), paw = q.paw && k === 'F' && s === 'R' ? q.paw : 0; let dx = on ? mix(.5, -.5, u) : mix(-.5, .5, ease(u)), dy = on ? 0 : Math.sin(Math.PI * u ** .85), fold = on ? mix(.10, -.28, u) : Math.sin(Math.PI * clamp(u * 1.08)) ** .9;
    dx *= reachy * go; dy *= go * mix(.055, .16, run) * (k === 'F' ? 1 : .85); if (paw) { const z = T * 5.2 % 6.2832; dx += paw * (.075 * Math.cos(z) + .02); dy += paw * Math.max(0, Math.sin(z)) * .10; fold += paw * Math.max(0, Math.sin(z)) * .8; }
    const up = k + '1' + s, mid = k + '2' + s, can = k + '3' + s, toe = k + 'T' + s, sh = k === 'F' ? 'FS' + s : 'B0' + s; if (has(sh)) rig.bend(sh, [0, 0, 1], (k === 'F' ? 1 : .5) * dx * .9); const bT = B[id[toe]], bC = B[id[can]], foot0 = bT ? bT.h : bC.t, foot = add(rig.lift, F([foot0[0] + dx, foot0[1] + dy - (bob - .012 * run * go), foot0[2]]));
    const dir0 = unit(sub(foot0, bC.h)), cl = Math.hypot(...sub(foot0, bC.h)), a = (on ? mix(.18, -.42, u) * go * mix(.7, 1, run) : (k === 'F' ? -1.75 : -1.05) * fold * go * mix(.55, 1, run) + mix(-.42, .18, u) * go) - (paw ? paw * .9 * Math.max(0, Math.sin(T * 5.2)) : 0), dir = F(mv(spin([0, 0, 1], a), dir0)), joint = sub(foot, mul(dir, cl));
    if (has(mid)) rig.reach(up, mid, joint, F(k === 'F' ? [-1, .15, 0] : [1, .15, 0])); rig.aim(can, dir); if (bT) rig.aim(toe, F(mv(spin([0, 0, 1], on ? (u > .8 ? -(u - .8) * 3.2 * go : 0) : -.9 * fold * go), bT.d)));
  });
  for (let i = 0; i < 9 && has(`tail${i}`); i++) rig.bend(`tail${i}`, [0, 0, 1], (o.tail ?? .12) * Math.sin(T * 1.9 - i * .7) * (1 - .4 * go) - go * run * (i < 2 ? .42 : .05) + (q.tail || 0) * (i < 2 ? .5 : .1)).bend(`tail${i}`, [0, 1, 0], .12 * Math.sin(T * 1.3 - i * .8)); return { lines: [] };
}
export const bull = (rig, q) => beast(rig, q, { long: 1, dip: .70, tuck: .34, pitch: .10, bob: .035, flex: .05, gallop: .52, walk: .26 }), lion = (rig, q) => beast(rig, q, { long: 1, dip: .4, tuck: .1, pitch: .12, bob: .04, flex: .20, gallop: .60, walk: .30, tail: .16 });
