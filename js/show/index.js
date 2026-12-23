// The big scenes, as they are listed. Each kind is a class that knows how to step, draw, and break loose
import { Breach } from './breach.js';
import { Flood } from './flood.js';
import { Organ } from './organ.js';
import { Kindling } from './kindling.js';
import { Gold } from './gold.js';
import { Nave } from './nave.js';
import { Flock } from './flock.js';
import { Arc } from './arc.js';
import { Folio } from './folio.js';
import { Hole } from './hole.js';
import { Lamps } from './lamps.js';
import { Birds } from './birds.js';
import { Marbles } from './marbles.js';
import { Liquid } from './liquid.js';
export const SHOW = [
  { id: 'breach', kind: Breach, name: 'Breach', note: 'The wall cracks along its own lines, bursts open on a furnace of light, and flies back together' },
  { id: 'lanterns', kind: Lamps, name: 'Lanterns', note: 'Pierced lanterns turn in the room, and their patterns sweep over every wall' },
  { id: 'organ', kind: Organ, name: 'Basalt', note: 'Black stone columns rise and sink in waves round your things. Then the middle caves in and the light behind comes through in beams' },
  { id: 'flood', kind: Flood, name: 'High water', note: 'The room fills. A whale comes up out of the water, falls back, and the wave goes over everything' },
  { id: 'kindling', kind: Kindling, name: 'Kindling', note: 'The real edges catch fire. Heat rolls round what stands out and climbs the corner' },
  { id: 'mercury', kind: Gold, name: 'Molten gold', note: 'Gold pours down the wall, runs over every ledge, and sets; then the whole skin flies off as gold leaf' },
  { id: 'nave', kind: Nave, name: 'Beyond', note: 'The wall dissolves into a drowned cathedral. You drift to the great window, go through it, and come out over an open sea at night' },
  { id: 'flock', kind: Flock, name: 'Fireflies', note: 'Twenty thousand points of light draw every edge. Startled, the whole drawing takes off and flies' },
  { id: 'arc', kind: Arc, name: 'Storm', note: 'A thunderhead builds and rain breaks on your ledges. Lightning strikes what stands highest, then the cloud opens' },
  { id: 'folio', kind: Folio, name: 'Book of light', note: 'Pages turn through the air from one wall to the other, with the corner as the spine' },
  { id: 'hole', kind: Hole, name: 'Event horizon', note: 'A black hole hangs in the room and bends the real lines of the wall round itself' },
  { id: 'birds', kind: Birds, name: 'Murmuration', note: 'A flock flies round what is on your wall and behind it, lands along its ledges, and scatters when the falcon comes' },
  { id: 'marbles', kind: Marbles, name: 'Marbles', note: 'Hundreds of glass marbles drop in, bounce and roll off the tops of your things and pile up between them. Then gravity lets go of them all' },
  { id: 'liquid', kind: Liquid, name: 'Liquid light', note: 'Colored liquid pours in, fills your ledges until they brim and spills from one to the next. Then all of it runs back up' },
];
