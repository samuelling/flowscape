// Somebody who walks through the picture, stops in the middle, waves, and goes on: fourteen round pieces, [from x, y, to x, y, how thick], in heights of the picture from its middle.
// The practice rooms have a visitor like this in front of their projector (js/sim.js), and trails of light have one to show what they do while nobody is there (js/show/trails.js)
const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// t: 0 to 20 seconds. side: from where, 1 or -1. wide: of the picture. o: { x, wave } to have them stand still somewhere
export function stroll(t, side, wide, o = {}) {
  const out = wide / 2 + .28, x0 = o.x ?? side * (-out + (out - .1) * ease(t / 6.5) + (out + .1) * ease((t - 14) / 6)), moving = o.x === undefined && (t < 6.2 || (t > 14.2 && t < 19.8)), ph = t * 6.2, sw = moving ? Math.sin(ph) : 0, wave = o.wave ?? ease((t - 6.8) / 1.4) * (1 - ease((t - 12.6) / 1.3)), h = o.tall ?? .78, foot = o.foot ?? .54, y = v => foot - v * h + (moving ? .008 * Math.abs(Math.cos(ph)) : 0), B = [], add = (ax, ay, bx, by, r) => B.push([x0 + ax * h, y(ay), x0 + bx * h, y(by), r * h]);
  add(0, .93, .005 * side, .94, .070); add(0, .84, 0, .80, .035); add(-.055, .76, .055, .76, .050); add(0, .72, 0, .52, .092); add(0, .52, 0, .48, .085); B.x = x0;
  for (const s of [-1, 1]) {
    const k = sw * s, hip = s * .04, kx = hip + side * k * .10, fx = hip + side * (k * .17 - Math.max(0, -Math.cos(ph) * s) * (moving ? .06 : 0)); add(hip, .47, kx, .25, .050); add(kx, .25, fx, .03, .036);
    const up = wave * (.75 + .25 * Math.sin(t * 2.6 + s)), sx = s * .10, ex = sx + s * (.035 + .13 * up) - side * k * .06 * (1 - up), ey = .75 - .17 * (1 - up) + .03 * up, hx = ex + s * (.01 + .05 * up * (1 + Math.sin(t * 3.4 + s * 2))) - side * k * .10 * (1 - up), hy = ey - .16 * (1 - up) + .17 * up; add(sx, .75, ex, ey, .032); add(ex, ey, hx, hy, .027);
  }
  return B;
}
