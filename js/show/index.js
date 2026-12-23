// The big scenes, as they are listed. Each kind is a class that knows how to step, draw, and break loose
import { Breach } from './breach.js';
import { Flood } from './flood.js';
import { Organ } from './organ.js';
import { Kindling } from './kindling.js';
import { Mercury } from './mercury.js';
import { Nave } from './nave.js';
import { Flock } from './flock.js';
import { Arc } from './arc.js';
import { Folio } from './folio.js';
import { Hole } from './hole.js';
import { Lamps } from './lamps.js';
import { Birds } from './birds.js';
export const SHOW = [
  { id: 'breach', kind: Breach, name: 'Breach', note: 'The wall cracks along its own lines, bursts open on a furnace of light, and flies back together' },
  { id: 'lanterns', kind: Lamps, name: 'Lanterns', note: 'Pierced lanterns turn in the room, and their patterns sweep over every wall' },
  { id: 'organ', kind: Organ, name: 'Pistons', note: 'The wall turns into blocks that carry its own colors, run in waves round the corner, and slam' },
  { id: 'flood', kind: Flood, name: 'High water', note: 'The room fills. Light moves under the surface, and a wave breaks out of the corner' },
  { id: 'kindling', kind: Kindling, name: 'Kindling', note: 'The real edges catch fire. Heat rolls round what stands out and climbs the corner' },
  { id: 'mercury', kind: Mercury, name: 'Quicksilver', note: 'Liquid metal pools in the hollows, ripples, and bends its reflections over the wall' },
  { id: 'nave', kind: Nave, name: 'Beyond', note: 'The wall dissolves into an endless hall, in true perspective, with what hangs on it left in the air' },
  { id: 'flock', kind: Flock, name: 'Fireflies', note: 'Twenty thousand points of light draw every edge. Startled, the whole drawing takes off and flies' },
  { id: 'arc', kind: Arc, name: 'Storm', note: 'Sparks crawl along the edges, lightning climbs the corner, and each strike throws real shadows' },
  { id: 'folio', kind: Folio, name: 'Book of light', note: 'Pages turn through the air from one wall to the other, with the corner as the spine' },
  { id: 'hole', kind: Hole, name: 'Event horizon', note: 'A black hole hangs in the room and bends the real lines of the wall round itself' },
  { id: 'birds', kind: Birds, name: 'Murmuration', note: 'A flock flies round what is on your wall and behind it, lands along its ledges, and scatters when the falcon comes' },
];
