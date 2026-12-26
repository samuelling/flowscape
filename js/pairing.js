// The music chooses the light. Colors come from its key and its chords (tint.js), scenes are drawn by lot, and the lot is weighted: by what goes with the piece, by how much is going on in it, and by what has just been on the wall.
// Nothing is certain, so no evening repeats; but the odds are good that it fits.
import { Tonal } from './tonal.js';
import { tint, place, apart, WAYS } from './tint.js';
import { coming } from './palettes.js';
import { SCENES, SHOWS } from './engine.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, AT = Object.fromEntries(SCENES.map((q, i) => [q.id, i]));

// how a scene feels, 0 to 1: how much goes on in it, how grown it is rather than built, how airy, how much of the wall it fills
const FEEL = {
  undertow: [.25, .9, .3, .7], slick: [.3, .7, .5, .9], cortex: [.7, .3, .5, 1], tide: [.4, .45, .4, .6], lichen: [.3, 1, .3, .6], bubbles: [.2, .6, .7, .4], vespers: [.05, .5, .3, .1], serpent: [.6, .9, .4, .4], ghosts: [.2, .8, .4, .3], ivy: [.35, 1, .5, .4],
  striders: [.5, .8, .4, .3], shoal: [.35, .9, .5, .3], struck: [.5, .2, .4, .2], afterglow: [.6, .2, .6, .5], filigree: [.3, .3, .6, .4], infinite: [.35, .2, .5, .7], opus: [.5, .5, .4, .5], pillars: [.75, .1, .5, .5], overgrowth: [.4, 1, .4, .6], rosettes: [.4, .3, .6, .5],
  cascade: [.5, .6, .6, .4], drafting: [.3, .1, .5, .3], ascent: [.6, .6, .7, .6], breach: [.95, .3, .6, .6], lanterns: [.3, .4, .6, .5], organ: [.8, .2, .4, .7], flood: [.5, .7, .4, .7], kindling: [.7, .8, .6, .5], mercury: [.5, .6, .7, .4], nave: [.4, .4, .5, .7],
  flock: [.5, .7, .6, .5], arc: [.85, .6, .3, .6], doors: [.5, .3, .6, .5], hole: [.6, .3, .3, .5], birds: [.6, .9, .4, .4], marbles: [.6, .3, .7, .5], liquid: [.55, .8, .7, .7], patch: [.6, .15, .4, .5], block: [.5, .3, .4, .5], weather: [.2, .8, .5, .4], loom: [.45, .4, .5, .4], foxfire: [.45, 1, .5, .4], dawn: [.85, .15, .5, .7], alive: [.5, .6, .5, .5], frost: [.45, .6, .6, .5], fireworks: [.9, .25, .5, .6], shadows: [.5, .4, .15, .7], rig: [.95, .05, .5, .7], beams: [.6, .15, .7, .5], lasers: [.85, .05, .5, .5], strings: [.5, .05, .5, .3], screen: [.6, .05, .5, .6], scanner: [.5, .05, .5, .4], jets: [.75, .4, .6, .3], voyage: [.55, .5, .6, .7], stream: [.45, .4, .7, .4], veil: [.15, .9, .6, .5], planet: [.12, .6, .5, .3], spiral: [.2, .7, .6, .4],
  blackice: [.7, .8, .3, .7], fractures: [.75, .6, .2, .5], beneath: [.35, .9, .5, .6], breath: [.3, .4, .7, .4], felt: [.35, .4, .7, .5], klang: [.45, .4, .6, .5], strung: [.3, .3, .5, .4], tape: [.45, .2, .4, .3], silk: [.4, .4, .8, .5], domino: [.65, .2, .4, .4], sumi: [.3, .3, .7, .4], raking: [.5, .4, .6, .5], rakes: [.4, .4, .7, .4], moire: [.6, .4, .5, .4], pearls: [.5, .3, .6, .3], playerone: [.8, .5, .5, .6], bigpixels: [.6, .4, .4, .5], rasters: [.65, .3, .5, .5], blocks: [.7, .5, .4, .4], onepixel: [.7, .4, .5, .3], lastset: [.25, .4, .7, .5], curls: [.2, .4, .8, .4], spotlight: [.3, .2, .6, .3], tables: [.15, .2, .6, .2], brushes: [.35, .3, .5, .3], mirrorfloor: [.85, .3, .4, .6], litfloor: [.8, .3, .4, .4], starlens: [.6, .3, .7, .2], mirrors: [.65, .4, .4, .3], fastwater: [.9, .6, .5, .6], rapids: [.6, .5, .6, .5], racers: [.85, .4, .4, .3], underwater: [.2, .5, .8, .4], falls: [.45, .6, .7, .5], second: [.8, .3, .5, .5], parasols: [.65, .3, .5, .3], kerchiefs: [.5, .4, .7, .2], beads: [.6, .3, .4, .3], brass: [.6, .2, .5, .5], walls: [.6, .7, .3, .7], softwall: [.45, .7, .35, .7], flashlight: [.2, .4, .4, .4], secondhand: [.3, .1, .6, .2], redpaper: [.7, .4, .5, .6], panes: [.35, .3, .3, .7], dragon: [.6, .5, .6, .4], lampions: [.3, .3, .6, .4], crackers: [.85, .2, .4, .4],
  echoes: [.5, .5, .6, .4], exposure: [.6, .4, .6, .5], steps: [.35, .8, .7, .5],
  heat: [.8, .7, .35, .7], haze: [.55, .6, .5, .8], iron: [.6, .6, .3, .4],
  orders: [.85, .4, .3, .9], sequins: [.7, .45, .4, .8], roll: [.6, .4, .4, .6], robots: [.85, .5, .35, .5],
  gravity: [.3, .6, .5, .6], bands: [.35, .5, .4, .6], moon: [.12, .55, .7, .4],
  flight: [.9, .35, .7, .6], gates: [.75, .25, .55, .5], eclipse: [.35, .4, .75, .4],
  measure: [.65, .3, .5, .55], boxes: [.6, .25, .5, .6], rulers: [.2, .25, .5, .45],
  pinhole: [.7, .45, .5, .6], dots: [.55, .3, .5, .6], bars: [.5, .15, .5, .7],
  lamp: [.25, .5, .3, .5], plates: [.55, .1, .4, .7], three: [.45, .2, .6, .7], cars: [.3, .3, .3, .5], ball: [.5, .2, .7, .5], behind: [.4, .5, .5, .5], sunrise: [.35, .7, .7, .5], dancers: [.75, .4, .5, .2], ice: [.2, .9, .7, .4], garland: [.35, .5, .8, .3], aurora: [.3, .9, .7, .6], snowfall: [.15, .8, .7, .3], rockets: [.85, .3, .6, .4], paper: [.55, .3, .8, .3], caps: [.35, 1, .5, .3], mist: [.08, .9, .4, .5], rain: [.3, .8, .4, .4], water: [.15, .8, .5, .5], wind: [.3, .9, .7, .4],
};
// patterns that grow out of themselves without end: right for a drone, only busy on a dance floor. And the single things some scenes are made of, which are never laid over the whole they come from
const ENDLESS = ['undertow', 'slick', 'cortex', 'tide', 'lichen', 'bubbles', 'infinite', 'opus', 'rosettes', 'filigree', 'afterglow', 'overgrowth'], PARTS = { blackice: ['fractures', 'beneath', 'breath'], felt: ['klang', 'strung', 'tape'], raking: ['rakes', 'moire', 'pearls'], playerone: ['bigpixels', 'rasters', 'blocks', 'onepixel'], lastset: ['curls', 'spotlight', 'tables', 'brushes'], mirrorfloor: ['litfloor', 'starlens', 'mirrors', 'ball'], fastwater: ['rapids', 'racers', 'underwater', 'falls'], second: ['parasols', 'kerchiefs', 'beads', 'brass'], walls: ['softwall', 'flashlight', 'secondhand'], rig: ['beams', 'lasers', 'strings', 'screen', 'scanner', 'jets'], shadows: ['lamp', 'plates', 'three', 'cars'], dawn: ['ball', 'behind', 'sunrise', 'dancers'], frost: ['ice', 'garland', 'aurora', 'snowfall'], fireworks: ['rockets', 'paper'], foxfire: ['caps'], weather: ['mist', 'rain', 'water', 'wind', 'snowfall'], pinhole: ['dots', 'bars'], measure: ['boxes', 'rulers'], flight: ['gates', 'eclipse', 'stream'], gravity: ['bands', 'moon'], orders: ['sequins', 'roll', 'robots'], heat: ['haze', 'iron'], redpaper: ['panes', 'dragon', 'lampions', 'crackers'], voyage: ['stream', 'veil', 'planet', 'spiral'] }, SPACE = ['voyage', 'stream', 'veil', 'planet', 'spiral'];
// what goes with what. own: a scene made for the piece, which stays while it plays; where there are several, the first has the first trip and after that it is up to chance. grown: how grown the piece itself is. kin: how many times as likely it makes a scene. not: what never goes with it. space: how often a trip of it has the stars going by behind it, however slowly
// style: the palette that goes with its kind of music (palettes.js)
const cold = () => { const [n, go] = coming()[0]; return n === 'Christmas' || (n === 'Hanukkah' && go < 9) ? n : 'First frost'; };
const PIECE = {
  ascent: { style: 'Trance', space: .8, own: 'ascent', grown: .6, kin: { aurora: 4, behind: 3, sunrise: 3, veil: 3, birds: 4, flock: 3, lanterns: 2, vespers: 2, silk: 3, klang: 2 } },
  slow: { style: 'Ambient', space: .55, own: 'weather', grown: .8, kin: { undertow: 5, tide: 3, vespers: 3, shoal: 4, ghosts: 2, lanterns: 3, flood: 4, flock: 3, bubbles: 2, birds: 2, slick: 2, silk: 4, sumi: 3, tape: 4, strung: 1 } },
  ground: { style: 'Classical', space: .35, own: 'loom', grown: .4, kin: { aurora: 2, behind: 2, ice: 2, filigree: 4, rosettes: 4, nave: 4, mercury: 4, drafting: 2, pillars: 2, opus: 3, ivy: 2, lanterns: 2, organ: 2, silk: 4, sumi: 2, klang: 3, strung: 3 } },
  under: { style: 'Folk', space: .15, own: 'foxfire', grown: 1, kin: { rain: 3, mist: 2, wind: 3, ivy: 4, overgrowth: 4, lichen: 3, striders: 4, serpent: 3, flock: 3, kindling: 3, birds: 4, liquid: 2, sumi: 4 } },
  day: { style: 'House', space: .35, own: ['rig', 'rig', 'dawn'], grown: .15, not: ENDLESS, kin: { ball: 5, behind: 4, sunrise: 2, lanterns: 4, lasers: 4, strings: 3, breach: 3, organ: 2, pillars: 2, marbles: 2, flock: 2 } },
  stoop: { style: 'Hip-hop', space: .12, own: 'block', grown: .35, kin: { cars: 4, plates: 3, lamp: 3, rain: 3, three: 2, struck: 3, afterglow: 3, slick: 3, marbles: 4, bubbles: 3, liquid: 3, infinite: 2, pillars: 2, doors: 2, domino: 2 } },
  black: { style: 'Trap', space: .12, own: 'blackice', grown: .25, not: ENDLESS, kin: { fractures: 3, beneath: 3, breath: 2, struck: 3, hole: 2, strings: 2, mercury: 3, cars: 2, mist: 2, silk: 2, klang: 2, scanner: 1 } },
  volt: { style: 'Electronica', space: .4, own: 'patch', grown: .1, kin: { strings: 4, scanner: 4, screen: 3, lasers: 2, afterglow: 4, tide: 3, cortex: 3, drafting: 3, struck: 3, hole: 3, organ: 3, infinite: 2 } },
  snow: { style: cold, space: .3, own: 'frost', grown: .5, kin: { mist: 2, sunrise: 1.5, flock: 4, birds: 3, vespers: 4, lanterns: 4, filigree: 3, rosettes: 3, marbles: 2, doors: 2, nave: 2 } },
  midnight: { style: 'New Year’s Eve', space: .3, own: 'fireworks', grown: .2, not: ENDLESS, kin: { ball: 3, paper: 3, beams: 5, strings: 4, lanterns: 3, screen: 3, marbles: 3, mercury: 3, lasers: 2, doors: 2 } },
  shadow: { style: 'Trip-hop', space: .12, own: 'shadows', grown: .4, kin: { rain: 4, mist: 2, scanner: 2, lanterns: 3, kindling: 3, organ: 3, vespers: 2, ghosts: 3, slick: 2, struck: 2, hole: 2 } },
  pinhole: { style: 'Techno', space: .3, own: 'pinhole', grown: .55, not: ENDLESS, kin: { stream: 3, scanner: 2, strings: 2, hole: 3, mercury: 2, struck: 3, lamp: 2, rain: 2, organ: 2 } },
  error: { style: 'IDM', space: .15, own: 'measure', grown: .4, not: ENDLESS, kin: { patch: 3, scanner: 3, struck: 3, strings: 2, voyage: 2, mercury: 2, screen: 2, rain: 2, marbles: 2, shadows: 2, domino: 2 } },
  escape: { style: 'Trance', space: .4, own: 'flight', grown: .5, not: ENDLESS, kin: { stream: 5, voyage: 4, beams: 3, lasers: 3, aurora: 2, spiral: 2, planet: 2, veil: 2, behind: 2, organ: 2 } },
  sunday: { style: 'Lounge', space: .35, own: 'gravity', grown: .55, not: ENDLESS, kin: { planet: 3, lamp: 2, lanterns: 2, mist: 2, voyage: 2, stream: 2, liquid: 3, mercury: 2, birds: 2, plates: 2, silk: 3 } },
  shift: { style: 'Disco', space: .15, own: 'orders', grown: .45, not: ENDLESS, kin: { robots: 2, caps: 1, dots: 3, bars: 3, boxes: 2, lamp: 1, gates: 2, patch: 2, domino: 3 } },
  hot: { style: 'Techno', space: .1, own: 'heat', grown: .6, not: ENDLESS, kin: { kindling: 2, beams: 3, lasers: 2, scanner: 2, bars: 2, plates: 2, lamp: 1, boxes: 1 } },
  paper: { style: 'Lunar New Year', space: .08, own: 'redpaper', grown: .35, not: ENDLESS, kin: { rockets: 4, lanterns: 3, paper: 2, kindling: 1, lamp: 1, doors: 1, birds: 1, sumi: 3 } },
  quiet: { style: 'Neoclassical', space: .10, own: 'felt', grown: .25, not: ENDLESS, kin: { klang: 4, strung: 4, tape: 3, silk: 2, sumi: 2, lamp: 1, curls: 1, mist: 1, birds: 1 } },
  phase: { style: 'Minimalism', space: .05, own: 'raking', grown: .2, not: ENDLESS, kin: { rakes: 3, moire: 3, pearls: 3, stream: 1, beads: 1, racers: 1, domino: 2, klang: 2 } },
  player: { style: 'Arcade', space: .06, own: 'playerone', grown: .2, not: ENDLESS, kin: { bigpixels: 3, rasters: 3, blocks: 3, onepixel: 2, stream: 2, screen: 1, sequins: 1, domino: 1 } },
  last: { style: 'Jazz', space: .04, own: 'lastset', grown: .2, not: ENDLESS, kin: { curls: 4, spotlight: 2, tables: 3, mist: 2, rain: 2, lamp: 2, brushes: 2, moon: 1, paper: 1, sumi: 1, silk: 1, strung: 3 } },
  floor: { style: 'Disco', space: .04, own: 'mirrorfloor', grown: .2, not: ENDLESS, kin: { ball: 4, sequins: 3, strings: 2, beams: 2, roll: 2, dancers: 1, starlens: 2, three: 1, paper: 1, silk: 1 } },
  fast: { style: 'Jungle', space: .12, own: 'fastwater', grown: .55, not: ENDLESS, kin: { wind: 3, water: 2, beams: 2, lasers: 2, strings: 2, stream: 2, haze: 2, jets: 1, scanner: 1, liquid: 2, flood: 1 } },
  second: { style: 'Mardi Gras', space: .03, own: 'second', grown: .3, not: ENDLESS, kin: { paper: 3, rockets: 2, beads: 3, parasols: 2, ball: 2, garland: 2, marbles: 2, lanterns: 1, domino: 1 } },
  walls: { style: 'Ghost story', space: .04, own: 'walls', grown: .6, not: ENDLESS, kin: { lamp: 4, doors: 3, mist: 2, wind: 2, rain: 2, kindling: 1, flashlight: 2 } },
  chamber: { grown: .5, kin: { aurora: 3, snowfall: 2, garland: 2, behind: 2, nave: 4, spiral: 2, planet: 2, filigree: 3, mercury: 3, vespers: 2, birds: 2, ivy: 2, rosettes: 2, silk: 3, sumi: 2, strung: 3, klang: 2 } },
  frisky: { grown: .4, kin: { garland: 5, snowfall: 4, paper: 3, marbles: 5, bubbles: 4, rosettes: 3, filigree: 3, flock: 3, lanterns: 3, domino: 5 } },
  glass: { grown: .6, kin: { ice: 5, water: 4, aurora: 3, tide: 4, veil: 3, planet: 3, rosettes: 3, liquid: 4, slick: 3, flood: 3, shoal: 2, undertow: 2, silk: 3, klang: 4 } },
  guitar: { grown: .8, kin: { lamp: 4, rain: 3, sunrise: 3, kindling: 5, ivy: 3, cascade: 2, mercury: 3, serpent: 2, filigree: 2, lanterns: 3, sumi: 4, strung: 4 } },
  orbit: { grown: .2, kin: { scanner: 4, strings: 2, screen: 2, hole: 5, voyage: 5, stream: 3, spiral: 3, lanterns: 3, afterglow: 3, tide: 3, cortex: 2, struck: 3, infinite: 2 } },
  worms: { grown: .9, kin: { caps: 3, wind: 2, serpent: 5, lichen: 4, overgrowth: 3, undertow: 2, striders: 2, cortex: 2, liquid: 3, hole: 2, flood: 2 } },
  code: { own: 'codered', kin: {} },
};
// the light that was made for a piece, to show what it looks like
export const lightOf = kind => [PIECE[kind]?.own].flat()[0];
const NEVER = ['video', 'codered', 'none', 'ascent'], WEIGH = [1.4, .9, .6, .4];

export class Pairing {
  // a.engine(): the light there is now. a.show(layers): put these on the wall. a.may(): is it to choose at all just now
  constructor(a) { this.a = a; this.T = new Tonal(); this.on = false; this.past = []; this.whim = .35; }
  // the odds for each of these scenes, given what is wanted
  odds(want, ids, kin = {}, w = WEIGH) {
    const heat = mix(.10, .75, this.whim), L = ids.map(id => { const f = FEEL[id], d = f.reduce((s, v, i) => s + w[i] * (v - want[i]) ** 2, 0), n = this.past.lastIndexOf(id), age = n < 0 ? 99 : this.past.length - n; return [id, Math.exp(-d / heat) * (id === 'alive' ? 5 : kin[id] || (Object.keys(kin).length ? mix(.04, 1, this.whim ** 1.2) : 1)) ** mix(1.25, .6, this.whim) * (age === 1 ? .02 : age < 5 ? .12 * age : 1)]; });
    const sum = L.reduce((s, q) => s + q[1], 0) || 1; return L.map(([id, p]) => [id, p / sum]).sort((x, y) => y[1] - x[1]);
  }
  draw(want, ids) { const L = this.odds(want, ids, this.P.kin, this.P.w); let r = Math.random(); this.lot = L; for (const [id, p] of L) if ((r -= p) <= 0) return this.note(id); return this.note(L[0][0]); }
  note(id) { this.past.push(id); if (this.past.length > 24) this.past.shift(); return id; }
  get free() { const named = this.a.engine()?.surface?.things?.length; return Object.keys(FEEL).filter(id => !NEVER.includes(id) && (id !== 'alive' || named) && id !== this.own && !this.P.not?.includes(id) && !PARTS[this.own]?.includes(id) && !Object.values(this.cast).includes(id)); }
  get big() { return this.free.filter(id => SHOWS.includes(AT[id])); }

  // a piece begins
  start(kind, an) { this.kind = kind; this.an = an; this.P = PIECE[kind] || { kin: {}, w: [1.6, 0, .9, .5] }; this.own = [this.P.own].flat()[0]; this.on = true; this.T.clear(); this.cast = {}; this.trip = null; this.part = ''; this.age = 0; this.calm = this.rush = 0; this.dense = 0; this.airy = .4; this.hits = null; this.done = ''; this.ph = ''; this.clock = 0; this.lo = this.hi = null; this.since = 0; this.deal(); }
  // the palette of its kind of music, if it has one
  style() { const s = this.on && this.P?.style; return (typeof s === 'function' ? s() : s) || ''; }
  stop() { this.on = false; this.kind = 'off'; const e = this.a.engine(); if (e) { e.tint = null; e.style = ''; e.pace = 1; e.led = false; } }
  // the way the five colors lie to each other, and a little turn of the whole wheel
  deal() { const W = Object.keys(WAYS), odd = this.T.minor ? [3, 4, 2, 4] : [5, 2, 3, 3]; let r = Math.random() * odd.reduce((a, b) => a + b); this.way = W[odd.findIndex(v => (r -= v) <= 0)] || 'near'; const g = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); this.turn = g * mix(2, 40, this.whim ** 1.4); }
  // The stars go by behind whatever else there is: always, if that is what somebody asked for, and otherwise on some trips
  sky() { return Math.random() < (this.P.space || 0) * mix(.7, 1.3, this.whim) ? (this.P.grown > .7 || Math.random() < .3 ? SPACE[1 + (Math.random() * 4 | 0)] : 'voyage') : null; }
  again() { if (this.bare) { this.done = ''; this.show(this.bare); } }
  show(L) { this.bare = L; const up = this.a.space?.() ? 'voyage' : this.night; if (up && !Object.keys(L).some(id => SPACE.includes(id))) L = { ...L, [up]: up === 'voyage' ? .75 : .65 }; const k = Object.entries(L).filter(q => q[1] > 0).map(([id, v]) => [AT[id], v]), key = JSON.stringify(k); if (key === this.done) return; this.done = key; this.layers = L; this.a.show(Object.fromEntries(k)); }
  // what it wants to see for so much going on
  want(go, more = {}) { return [go, this.P.grown ?? .5, more.airy ?? mix(this.airy, this.T.minor ? .35 : .6, .4), more.full ?? mix(.3, .6, go)]; }

  step(dt, m) {
    if (!this.on) return; const e = this.a.engine(), T = this.T, A = m.arc; if (!e) return; if (A) T.read(A, dt); else if (this.an) T.listen(this.an, dt);
    // how much is going on, slowly and quickly
    if (this.hits === null) { this.hits = m.hits + m.snaps; this.calm = this.rush = m.level; } const n = m.hits + m.snaps - this.hits; this.hits = m.hits + m.snaps; this.dense += (n / Math.max(dt, .001) - this.dense) * Math.min(1, dt / 5); this.calm += (m.level - this.calm) * Math.min(1, dt / 9); this.rush += (m.level - this.rush) * Math.min(1, dt / 1.2); this.airy += (clamp(.25 + .9 * m.high) - this.airy) * Math.min(1, dt / 8); this.age += dt;
    if (this.a.scenes()) { if (this.mine) this.hang(A, m, dt); else if (this.own && !A) this.show({ [this.own]: 1 }); else if (A) this.follow(A); else this.listen(m, dt); }
    e.led = this.a.scenes(); this.color(e, A, dt);
    const go = A ? { drift: .85, stir: .95, climb: mix(.95, 1.2, A.k), hold: .7, arrive: 1.15, glow: .9 }[A.name] || 1 : mix(.8, 1.15, clamp(this.calm * 1.2)); this.pace = (this.pace ?? 1) + (go - (this.pace ?? 1)) * Math.min(1, dt / 2.5); e.pace = this.a.scenes() ? this.pace : 1;
  }
  // An exhibit somebody put together. Each of its effects has the parts of the music it is there in: the quiet ones, the way up, the drop
  hang(A, m, dt) {
    const p = this.phase(A, m, dt), e = this.a.engine(); if (p !== this.ph) { const was = this.ph; this.ph = p; if (p === 'drop' && was) { e.swift = 1.1; if (!A && !this.peek) e.go(); } this.a.phase?.(); } this.night = null;
    this.show(Object.fromEntries(this.mine.filter(l => !l.w.length || l.w.includes(p)).map(l => [l.id, l.v])));
  }
  // Which part it is. A piece of FlowScape's own says so, and the light for its drop sets off a moment early. Anything else goes by how loud it is, between the softest and the loudest it has been lately. In silence it goes round by itself
  phase(A, m, dt) {
    if (this.peek) return this.peek; if (A) return A.name === 'arrive' || (A.name === 'hold' && A.len - A.age < .3) ? 'drop' : A.name === 'climb' || A.name === 'hold' ? 'climb' : 'quiet';
    this.clock += dt; this.since += dt; if (this.kind === 'silence') { const t = this.clock % 92; return t < 42 ? 'quiet' : t < 68 ? 'climb' : 'drop'; }
    const v = this.rush; this.lo ??= v; this.hi ??= v + .1; this.lo += (v - this.lo) * Math.min(1, dt / (v < this.lo ? 1.5 : 80)); this.hi += (v - this.hi) * Math.min(1, dt / (v > this.hi ? 1.5 : 80));
    const k = .72 * clamp((v - this.lo) / (this.hi - this.lo + .1)) + .28 * clamp(this.dense / 6), now = k > .70 ? 'drop' : k < .36 ? 'quiet' : 'climb', next = now === 'drop' && this.ph === 'quiet' && this.rush - this.calm < .2 ? 'climb' : now;
    if (!this.ph || (next !== this.ph && this.since > 7) || (next === 'drop' && this.rush - this.calm > .32 && this.since > 3)) { this.since = 0; return next; } return this.ph;
  }
  // a piece that says where it is: something quiet to begin with, something that joins, and one that is there in time to break loose when the music opens
  follow(A) {
    const P = this.P, C = this.cast, n = A.name, fresh = n !== this.part; if (A.trip !== this.trip) { if (this.trip !== null) { this.deal(); if (Array.isArray(P.own)) this.own = P.own[Math.random() * P.own.length | 0]; } this.night = this.sky(); this.trip = A.trip; C.guest = null; if (!this.own) C.big = null; } const own = this.own; if (fresh) { this.part = n; this.age = 0; }
    if (own) { // its own light all the way; now and then somebody joins it on the way up
      if (fresh && n === 'climb') C.guest = A.trip > 0 && Math.random() < mix(.25, .8, this.whim) ? this.draw(this.want(.5), this.free) : null; if (fresh && (n === 'glow' || n === 'drift')) C.guest = null; return this.show({ [own]: 1, ...(C.guest ? { [C.guest]: .6 } : {}) });
    }
    C.base ||= this.draw(this.want(.2), this.free); const soft = A.soft;   // where nothing ever breaks loose, the weather just changes
    if (soft) { if (fresh && n === 'stir') { C.next = this.draw(this.want(.3), this.free); } if (fresh && n === 'arrive') { C.base = C.next || C.base; C.next = null; } return this.show({ [C.base]: 1, ...(C.next ? { [C.next]: clamp(Math.round(A.k * 4) / 4, .25, 1) } : {}) }); }
    if (fresh && n === 'stir' && A.len > 9) C.guest = Math.random() < .6 ? this.draw(this.want(.42), this.free) : null;
    if (n !== 'glow' && !C.big) C.big = this.draw(this.want(.75), this.big); if (fresh && n === 'climb') this.a.warm?.(AT[C.big]);
    if (fresh && n === 'glow') { C.last = C.big; C.big = null; C.guest = null; C.base = this.draw(this.want(.2), this.free); }
    const up = n === 'hold' || n === 'arrive' || (n === 'climb' && (A.k > .4 || A.len < 26)); if (n === 'arrive' && A.age > 26 && !C.after) { C.after = true; C.guest = Math.random() < .55 ? this.draw(this.want(.55), this.free) : null; } if (n !== 'arrive') C.after = false; else if (A.age < 26) C.guest = null;
    this.show(n === 'glow' || n === 'drift' ? { [C.base]: 1 } : n === 'stir' ? { [C.base]: 1, ...(C.guest ? { [C.guest]: .7 } : {}) } : !up ? { [C.base]: .8, ...(C.guest ? { [C.guest]: .9 } : {}) } : { [C.big]: 1, ...(C.guest && n !== 'hold' ? { [C.guest]: .6 } : {}) });
  }
  // anything else is listened to: when it has changed its nature, or enough time has gone by, the next one is drawn, on a beat
  listen(m, dt) {
    const C = this.cast, go = clamp(.08 + .62 * this.calm + .05 * Math.min(8, this.dense)), leap = this.rush - this.calm; if (!C.base) { if (this.age < 1.5 && !this.P.kin) return; C.base = this.draw(this.want(go), this.free); this.at = go; this.age = 0; return this.show({ [C.base]: 1 }); }
    const beat = m.kick > .45, changed = Math.abs(go - this.at) > .26 && this.age > 22, due = this.age > 40 && Math.random() < dt / 45 * (this.age > 110 ? 5 : 1); if (this.calm < .02 && this.rush < .02) return;
    if (((changed || due) && beat) || this.age > 170) { this.age = 0; this.at = go; this.deal(); const burst = go > .5 && Math.random() < .7; C.guest = null; C.base = this.draw(this.want(go), burst ? this.big : this.free); C.guest = Math.random() < .3 ? this.draw(this.want(go * .8), this.free.filter(id => !SHOWS.includes(AT[id]))) : null; this.show({ [C.base]: 1, ...(C.guest ? { [C.guest]: .65 } : {}) }); }
    if (leap > .32 && !this.leapt && this.age > 6) { this.leapt = true; this.a.engine()?.go(); } if (leap < .1) this.leapt = false;
  }
  // the washes stay with the key, the accents go with the chord
  color(e, A, dt) {
    const how = this.a.colors(); e.style = how === 'style' ? this.style() : ''; if (how !== 'key') { e.tint = null; this.last = ''; return; } const T = this.T; if (T.key === null) { e.tint = null; return; } const home = place(T.key, T.minor), off = apart(home, place(T.root ?? T.key, T.low)), open = A ? A.open : clamp(this.calm), taut = A ? A.tension : 0; const id = [home, off, this.way, +T.minor, Math.round(open * 8), Math.round(this.turn)].join(); if (id === this.last) return; this.last = id;
    e.tint = tint({ home, off, way: this.way, low: T.minor ? 1 : 0, warm: clamp(.42 + .3 * open + (T.minor ? -.12 : .12) - .1 * taut), turn: this.turn });
  }
  say() { return this.on ? this.T.say() : ''; }
}
