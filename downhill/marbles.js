// The marbles: eight of glass for people, and the wall's own, of stone. The phone view (join/tilt.js) has the same names and colors
const c = (name, css, ink, two) => ({ name, css, ink, two });
export const GLASS = [
  c('Ruby', '#ff3b55', [1, .045, .10], [1, .52, .20]), c('Cobalt', '#4a83ff', [.055, .20, 1], [.25, .85, 1]), c('Amber', '#ffb52e', [1, .43, .035], [1, .85, .45]), c('Jade', '#2be8a2', [.03, .80, .34], [.55, 1, .55]),
  c('Violet', '#a96bff', [.38, .10, 1], [1, .45, .95]), c('Coral', '#ff7f42', [1, .19, .035], [1, .75, .60]), c('Pearl', '#e6edff', [.72, .82, 1], [1, .80, .92]), c('Lime', '#b6f23f', [.42, .95, .05], [.95, 1, .45]) ];
export const STONE = { Slate: [[.20, .26, .36], [.42, .50, .62]], Moss: [[.16, .27, .12], [.42, .50, .26]], Copper: [[.42, .18, .08], [.24, .48, .42]], Ink: [[.07, .08, .17], [.32, .35, .60]], Clay: [[.42, .22, .14], [.66, .44, .32]], Frost: [[.38, .48, .56], [.72, .82, .90]], Ash: [[.24, .23, .23], [.52, .50, .48]] };
export const inkOf = m => m.slot >= 0 ? GLASS[m.slot % 8].ink : (STONE[m.name] || STONE.Ash)[1], twoOf = m => m.slot >= 0 ? GLASS[m.slot % 8].two : (STONE[m.name] || STONE.Ash)[0];
