// The big scenes, as they are listed. Each kind is a class that knows how to step, draw, and break loose
import { Breach } from './breach.js';
import { Pinhole, Dots, Bars } from './pinhole.js';
import { Measure, Boxes, Rulers } from './measure.js';
import { Flight, Gates, Eclipse } from './flight.js';
import { Sunday, Bands, Moon } from './sunday.js';
import { Sequins, Glitter, Roll } from './sequins.js';
import { Robots } from './robots.js';
import { Heat, Haze, Glow } from './heat.js';
import { RedPaper, Windows, Serpent, Lanterns, Crackers } from './redpaper.js';
import { Walls, SoftWall, Flashlight, SecondHand } from './walls.js';
import { SecondLine, ParasolDance, Handkerchiefs, BeadThrow, Brass } from './second.js';
import { FastWater, Rapids, RacingEdges, UnderWater, Waterfall } from './fast.js';
import { MirrorFloor, LitFloor, StarLens, Mirrors } from './floor.js';
import { LastSet, Curls, Spotlight, Tables, Brushes } from './last.js';
import { PlayerOne, BigPixels, RasterBars, FallingBlocks, OnePixel } from './pixels.js';
import { BlackIce, CrackedIce, Beneath, FrozenBreath } from './ice.js';
import { Raking, RakedSand, TwoRulers, Pearls } from './phase.js';
import { Silk } from './silk.js';
import { Dominoes } from './domino.js';
import { Sumi } from './sumi.js';
import { SoundFigures } from './sand.js';
import { PianoStrings } from './strung.js';
import { TapeLoop } from './tape.js';
import { Felt } from './felt.js';
import { Flood } from './flood.js';
import { Organ } from './organ.js';
import { Kindling } from './kindling.js';
import { Gold } from './gold.js';
import { Nave } from './nave.js';
import { Flock } from './flock.js';
import { Arc } from './arc.js';
import { Hole } from './hole.js';
import { Lamps } from './lamps.js';
import { Birds } from './birds.js';
import { Marbles } from './marbles.js';
import { Liquid } from './liquid.js';
import { Doors } from './doors.js';
import { Patch } from './patch.js';
import { Block } from './block.js';
import { Weather, Mist, Rain, Water, Wind } from './weather.js';
import { Loom } from './loom.js';
import { Foxfire, Caps } from './foxfire.js';
import { Dawn, Ball, Behind, Sunrise, Dancers } from './dawn.js';
import { Frost, Ice, Garland, Aurora, Snowfall } from './frost.js';
import { Fireworks, Rockets, Paper } from './fireworks.js';
import { Shadows, Lamp, Plates, Three, Cars } from './shadows.js';
import { Voyage, Stream, Veil, Planet, Spiral } from './voyage.js';
import { Rig, Beams, Lasers, Strings, Screen, Scanner, Jets } from './rig.js';
import { Echoes, Exposure, Steps } from './trails.js';
import { Alive } from '../alive/index.js';
export const SHOW = [
  { id: 'breach', kind: Breach, name: 'Breach', note: 'The wall cracks along its own lines, bursts open on a furnace of light, and flies back together' },
  { id: 'lanterns', kind: Lamps, name: 'Lanterns', note: 'Pierced lanterns turn in the room, and their patterns sweep over every wall' },
  { id: 'organ', kind: Organ, name: 'Basalt', note: 'Your wall is black stone, split along its real outlines. Every shape rises and sinks as one. Then the middle caves in, and what burns behind it comes through in beams' },
  { id: 'flood', kind: Flood, name: 'High water', note: 'The room fills. Your things stand in the water and break the waves. Then a whale comes up, falls back, and the wave goes over everything' },
  { id: 'kindling', kind: Kindling, name: 'Kindling', note: 'The real edges catch fire. Heat rolls round what stands out and climbs the corner' },
  { id: 'mercury', kind: Gold, name: 'Molten gold', note: 'Threads of gold come down, run along your edges and fill every shape like a mold. When it has set, all of it flies off as gold leaf' },
  { id: 'nave', kind: Nave, name: 'Beyond', note: 'The wall turns to glass, held together by its own lines. Behind it is a drowned cathedral: you drift to the great window, go through it, and come out over the sea at night' },
  { id: 'flock', kind: Flock, name: 'Fireflies', note: 'Twenty thousand points of light draw every edge. Startled, the whole drawing takes off and flies' },
  { id: 'arc', kind: Arc, name: 'Storm', note: 'A thunderhead builds and rain breaks on your ledges. Lightning strikes what stands highest, then the cloud opens' },
  { id: 'doors', kind: Doors, name: 'Hidden doors', note: 'Every frame, panel and door on your wall swings open on its own real edges, and behind each one is somewhere else' },
  { id: 'hole', kind: Hole, name: 'Event horizon', note: 'A black hole hangs in the room and bends the real lines of the wall round itself' },
  { id: 'birds', kind: Birds, name: 'Murmuration', note: 'A flock flies round what is on your wall and behind it, lands along its ledges, and scatters when the falcon comes' },
  { id: 'marbles', kind: Marbles, name: 'Marbles', note: 'Hundreds of glass marbles drop in, bounce and roll off the tops of your things and pile up between them. Then gravity lets go of them all' },
  { id: 'liquid', kind: Liquid, name: 'Liquid light', note: 'Colored liquid pours in, fills your ledges until they brim and spills from one to the next. Then all of it runs back up' },
  { id: 'patch', kind: Patch, name: 'Patch bay', note: 'Cables fly in and plug into your real edges. Every note runs down one as light and goes on along the outline it lands on. Made with Low Voltage' },
  { id: 'block', kind: Block, name: 'Night block', note: 'Every ledge is a street at night. Notes light the windows, the houses hop on the kick, and the moon is the record. Made with Stoop' },
  { id: 'weather', kind: Weather, name: 'Weather', note: 'First light, mist, rain, open water, snow, evening, wind and thaw, on your own ledges. Every voice is a lamp, and every note leaves something behind. Made with Slow Weather' },
  { id: 'loom', kind: Loom, name: 'Loom', note: 'Every instrument draws its line across the wall and lights what it passes, in front of eight columns that light up in turn, a chord each. Made with Chaconne' },
  { id: 'foxfire', kind: Foxfire, name: 'Foxfire', note: 'Mushrooms glow on your ledges, one for every note of two thumb pianos. Ferns unroll, bells hang under the shelves, and a moth flies the tune. Made with Understory' },
  { id: 'dawn', kind: Dawn, name: 'First light', note: 'People come out on your ledges and dance under a mirror ball, and when it all comes together the sun rises behind your own skyline. Made with Daybreak' },
  { id: 'alive', kind: Alive, name: 'Everything wakes', note: 'Your own things come to life. Candles burn, the clock shows its works, flowers grow from the vase, and each has its own part in the music. Say what they are under Edit objects' },
  { id: 'frost', kind: Frost, name: 'Frost', note: 'Ice ferns grow out of your real edges and bulbs hang from one thing to the next, a note each. People skate on the ledges, and northern lights come up behind it all. Made with Snowed In' },
  { id: 'fireworks', kind: Fireworks, name: 'Fireworks', note: 'Rockets go up from the tops of your things and burst behind them on the beat. There is a clock, a crowd with sparklers, and ten seconds counted in light bulbs. Made with Midnight' },
  { id: 'shadows', kind: Shadows, name: 'Shadow play', note: 'A lamp swings on its cord and your things throw the shadows they really would. Blades, slats, rings and punched plates turn between it and the wall, cut to the drums. Then three lamps, and every shadow falls apart into colors. Made with Long Shadow' },
  { id: 'rig', kind: Rig, name: 'Main stage', note: 'Your real edges are strings of LEDs, moving lights stand on your ledges, and lasers fan out from their ends and stop at whatever is in their way. It is worked like a real stage, cue by cue. Made for Daybreak' },
  { id: 'beams', kind: Beams, name: 'Beams', note: 'Moving lights stand on your real ledges and swing together. They pass behind your things, and land on them' },
  { id: 'lasers', kind: Lasers, name: 'Lasers', note: 'Fans of thin light from the ends of your ledges. Every line stops where it hits something real' },
  { id: 'strings', kind: Strings, name: 'LED edges', note: 'Every real edge is a string of little lights, and the beat runs through all of them' },
  { id: 'screen', kind: Screen, name: 'Dot screen', note: 'The bare wall between your things is a screen made of dots. Bars stand on your ledges, one for every note' },
  { id: 'scanner', kind: Scanner, name: 'Scanner', note: 'Lines of laser light sweep the wall and jump over whatever stands out, by as much as it stands out' },
  { id: 'jets', kind: Jets, name: 'Smoke jets', note: 'White smoke shoots up out of your ledges on the big beats' },
  { id: 'voyage', kind: Voyage, name: 'Far out', note: 'The wall is a window, and you are flying. Stars bend round your things and light them as they pass; quiet music drifts, a climb stretches the stars into lines, and a drop jumps you somewhere else' },
  { id: 'stream', kind: Stream, name: 'Star stream', note: 'Only the stars, thousands of them, streaming past your things as fast as the music goes' },
  { id: 'veil', kind: Veil, name: 'Veils', note: 'The torn, glowing threads a star leaves behind, coming slowly closer' },
  { id: 'planet', kind: Planet, name: 'Planetrise', note: 'A world comes up from behind your longest ledge, or drifts by with its rings' },
  { id: 'spiral', kind: Spiral, name: 'Galaxy', note: 'A galaxy hangs behind the wall and turns, and your things stand dark in front of it' },
  { id: 'lamp', kind: Lamp, name: 'Swinging lamp', note: 'One lamp swings on its cord, and everything that stands out throws the shadow it really would' },
  { id: 'plates', kind: Plates, name: 'Cut metal', note: 'Blades, slats, rings and punched plates turn between a lamp and your wall, and jump to the beat' },
  { id: 'three', kind: Three, name: 'Three lamps', note: 'Red, green and blue. Where all three meet it is white, and every shadow falls apart into colors' },
  { id: 'cars', kind: Cars, name: 'Passing cars', note: 'Headlights go by outside and draw a window across the room, over everything that is in it' },
  { id: 'ball', kind: Ball, name: 'Mirror ball', note: 'It hangs in the room and turns. Its spots run over every wall and climb over your things' },
  { id: 'behind', kind: Behind, name: 'Light from behind', note: 'Rays come round everything that stands out, as if there were a room full of light behind your wall' },
  { id: 'sunrise', kind: Sunrise, name: 'Sunrise', note: 'The sun comes up behind your own skyline, as far as the music takes it' },
  { id: 'dancers', kind: Dancers, name: 'Dancers', note: 'Little people come out on your ledges and dance' },
  { id: 'ice', kind: Ice, name: 'Ice ferns', note: 'Ferns of ice grow out of every real edge and never cross one' },
  { id: 'garland', kind: Garland, name: 'String lights', note: 'Strings of bulbs hang from one of your things to the next, and the tune runs along them' },
  { id: 'aurora', kind: Aurora, name: 'Northern lights', note: 'Curtains of light move behind your things, brighter as the music opens' },
  { id: 'snowfall', kind: Snowfall, name: 'Snowfall', note: 'Snow falls slowly and piles up on your real ledges' },
  { id: 'rockets', kind: Rockets, name: 'Rockets', note: 'They go up from the tops of your things and burst behind them' },
  { id: 'paper', kind: Paper, name: 'Paper rain', note: 'Bits of paper flutter down and stay lying on your ledges' },
  { id: 'caps', kind: Caps, name: 'Mushrooms', note: 'They come up on your ledges and glow, one for every note' },
  { id: 'mist', kind: Mist, name: 'Mist', note: 'It lies on your ledges, rolls over their ends and hides what is behind it' },
  { id: 'rain', kind: Rain, name: 'Rain', note: 'It comes down and splashes on every real top there is' },
  { id: 'water', kind: Water, name: 'Open water', note: 'Your best ledge is a shore, and under it lies the sea, with the moon in it' },
  { id: 'wind', kind: Wind, name: 'Wind', note: 'Threads of light that the wind carries. They go round whatever is in their way' },
  { id: 'pinhole', kind: Pinhole, name: 'One point', note: 'Rings of dots run out of one point of light, over everything real, and at the end they all go back into it' },
  { id: 'dots', kind: Dots, name: 'Dot rings', note: 'Thousands of dots on circles round one point. What stands out bends the circles' },
  { id: 'bars', kind: Bars, name: 'Light bars', note: 'Broad bars of light lean across the room and break on everything that stands out' },
  { id: 'measure', kind: Measure, name: 'Square by square', note: 'Your wall is measured in squares, finer and finer, until they fit everything on it. Then the drums get them' },
  { id: 'boxes', kind: Boxes, name: 'Blocks', note: 'Large squares on the bare wall, small ones along every real edge, and they jump out with the music' },
  { id: 'rulers', kind: Rulers, name: 'Measuring', note: 'A ruler of light lies across your things, and thin lines measure them from edge to edge' },
  { id: 'flight', kind: Flight, name: 'Room after room', note: 'Your own room flies at you out of the distance, again and again, and lands exactly on itself on the beat' },
  { id: 'gates', kind: Gates, name: 'Gates', note: 'The outlines of your things come at you one behind another, and each fits as it arrives' },
  { id: 'eclipse', kind: Eclipse, name: 'Eclipse', note: 'A dark disc slides over a sun behind your things, and you see the fire round its rim' },
  { id: 'gravity', kind: Sunday, name: 'Low gravity', note: 'Broad bands of color part and go round your things, a large soft moon comes up, and dust hops off your ledges' },
  { id: 'bands', kind: Bands, name: 'Painted bands', note: 'Bands of color run along the wall, go round whatever stands in their way, and paint it as they pass' },
  { id: 'moon', kind: Moon, name: 'Moon', note: 'A large soft moon lies behind your things, and its light moves over the craters' },
  { id: 'orders', kind: Sequins, name: 'Orders', note: 'The wall is sewn with sequins, and they turn the way a voice tells them: up, down, left, right, off, on' },
  { id: 'sequins', kind: Glitter, name: 'Sequins', note: 'Shiny sequins turn over in rings around your things and ripple with every beat. Brush them with your hand' },
  { id: 'roll', kind: Roll, name: 'Tune in sequins', note: 'Every note is turned over as a block, high ones high up, from left to right' },
  { id: 'robots', kind: Robots, name: 'Tin robots', note: 'Small tin robots unfold on your real ledges and dance, stiffly and exactly on the beat' },
  { id: 'heat', kind: Heat, name: 'White heat', note: 'A torch runs along your real edges and leaves them glowing. Sparks hop off your ledges, and smoke flows round your things through wedges of light. Made with Hot Work' },
  { id: 'haze', kind: Haze, name: 'Laser smoke', note: 'Threads of smoke flow round your things and roll up behind them, and two lamps cut wedges out of it, with the real shadows' },
  { id: 'iron', kind: Glow, name: 'Glowing edges', note: 'Your real edges are iron. They are struck, glow white, orange and dark red, and cool' },
  { id: 'redpaper', kind: RedPaper, name: 'Red paper', note: 'Your wall is a paper window, and every note lights a pane. Then firecrackers, a dragon that winds itself round your real things, and lanterns. Made with the piece of the same name' },
  { id: 'panes', kind: Windows, name: 'Paper windows', note: 'A lattice like cracks in ice, with your real things in frames of their own, and paper in between that lights up pane by pane with the music' },
  { id: 'dragon', kind: Serpent, name: 'Dragon', note: 'A golden dragon runs after a shining pearl. It goes behind your real things, comes out on the other side, and winds itself round them' },
  { id: 'lampions', kind: Lanterns, name: 'Paper lanterns', note: 'Red lanterns hang from your real ledges and swing with the drum. When it is quiet they let go and drift up past your things' },
  { id: 'crackers', kind: Crackers, name: 'Firecrackers', note: 'Strings of them hang from your real ledges and burn from the bottom up, and the red scraps come down and lie on whatever is really there' },
  { id: 'walls', kind: Walls, name: 'In the walls', note: 'Your wall is a skin, and something is behind it. It knocks, crawls and pushes, and somebody goes looking for it with a flashlight. Made with Something in the Walls' },
  { id: 'softwall', kind: SoftWall, name: 'Soft wall', note: 'The wall is a skin that is held fast along your real edges. Every note pushes from behind, and what it pushes runs to the edges and back' },
  { id: 'flashlight', kind: Flashlight, name: 'Flashlight', note: 'All is dark but for one flashlight that looks round. Your real things throw the shadows they really would. Point, and it goes where you point' },
  { id: 'secondhand', kind: SecondHand, name: 'Clocks', note: 'Whatever is round or closed on your wall turns into the face of a clock, and its second hand goes one mark farther with every beat' },
  { id: 'second', kind: SecondLine, name: 'Second line', note: 'Parasols fly open and dance along your real ledges, beads are thrown and hang where they land, and every note of the horns lights up the wall. Made with the piece of the same name' },
  { id: 'parasols', kind: ParasolDance, name: 'Parasols', note: 'They dance along your real ledges, up on the beat, round and round, as large as the room above them allows' },
  { id: 'kerchiefs', kind: Handkerchiefs, name: 'Handkerchiefs', note: 'White cloths are waved to the tune. Take one in your hand' },
  { id: 'beads', kind: BeadThrow, name: 'Beads', note: 'Strings of beads are thrown and hang over your real ledges, in loops that swing with the drum' },
  { id: 'brass', kind: Brass, name: 'Brass', note: 'Every note opens the bell of a horn, and its light falls on what is really there' },
  { id: 'fastwater', kind: FastWater, name: 'Fast water', note: 'A river of light parts at your real things, and lights race along your real edges. When the drums are cut up, so are they. Made with the piece of the same name' },
  { id: 'rapids', kind: Rapids, name: 'Rapids', note: 'Threads of light flow round your things like water round stones, seen by a camera that looks for a long time. Hold your hand in it' },
  { id: 'racers', kind: RacingEdges, name: 'Racing edges', note: 'Lights race along your real edges and jump from one thing to the next, one for every stroke of the drums' },
  { id: 'underwater', kind: UnderWater, name: 'Under water', note: 'The net of light at the bottom of a pool, bent by whatever really stands out. Every note is a drop that falls in' },
  { id: 'falls', kind: Waterfall, name: 'Waterfall', note: 'It comes down the wall, parts at everything that stands out, and sprays off your real ledges' },
  { id: 'mirrorfloor', kind: MirrorFloor, name: 'Mirror floor', note: 'Every real ledge is a dance floor of glass, and your things stand on it, lit from below. With mirrors in your frames, stars where the light catches, and the ball. Made with the piece of the same name' },
  { id: 'litfloor', kind: LitFloor, name: 'Dance floor', note: 'Glass tiles go back into the wall from every real ledge and light up in patterns, on the beat. Step on one with your hand' },
  { id: 'starlens', kind: StarLens, name: 'Star lens', note: 'Wherever your real edges catch the light there is a star, the way old television made them' },
  { id: 'mirrors', kind: Mirrors, name: 'Endless mirrors', note: 'Your frames, clocks and plates turn into mirrors in front of mirrors, with rings of lamps that never end' },
  { id: 'lastset', kind: LastSet, name: 'Smoke and a spotlight', note: 'Threads of smoke rise from your real ledges, bend round what is really there and come apart in veils, and every note is a small light in them. Made with Last Set' },
  { id: 'curls', kind: Curls, name: 'Curling smoke', note: 'Thin smoke that stands up from your ledges, goes round your things and folds over itself. Move your hand through it' },
  { id: 'spotlight', kind: Spotlight, name: 'Spotlight', note: 'A warm lamp over the wall that looks where your hand is, with the real shadows of the real things' },
  { id: 'tables', kind: Tables, name: 'Little lamps', note: 'A small flame on every real ledge, that lights what stands beside it' },
  { id: 'brushes', kind: Brushes, name: 'Brushes', note: 'A drummer\u2019s brushes go round and round your round things, and every wire draws a line' },
  { id: 'playerone', kind: PlayerOne, name: 'Player one', note: 'Your wall is an old game: big squares first, then smaller ones, then none. A pixel runs along your real ledges and collects the tune. Hold your hand on it to see it the way you remember it. Made with the piece of the same name' },
  { id: 'bigpixels', kind: BigPixels, name: 'Big pixels', note: 'Your real things as pictures in an old game, with a color that runs round their contours' },
  { id: 'rasters', kind: RasterBars, name: 'Raster bars', note: 'Bars of color that swing up and down behind your things, over a sky of square stars' },
  { id: 'blocks', kind: FallingBlocks, name: 'Falling blocks', note: 'Squares fall with the music, pile up on your real ledges, and a full row is gone' },
  { id: 'onepixel', kind: OnePixel, name: 'One pixel', note: 'A pixel runs along your ledges, climbs over what stands there, jumps to the next one and collects coins' },
  { id: 'raking', kind: Raking, name: 'Raking light', note: 'Furrows run round your real things like in raked sand, and two lamps light them, one for each player. When one gets ahead, his lamp walks round the wall and the light falls apart into two colors. Made with In Phase' },
  { id: 'rakes', kind: RakedSand, name: 'Raked sand', note: 'Furrows in rings round your real things and in long lines between them, under two lamps that go round each other. Put your hand in it like a stone' },
  { id: 'moire', kind: TwoRulers, name: 'Two rulers', note: 'Two sets of thin lines that follow your real things. One slips under the other, and broad waves run through them that nobody drew' },
  { id: 'pearls', kind: Pearls, name: 'Strings of pearls', note: 'Small lights run along the real edges in a row, one for every note, and swell and fade like a breath' },
  { id: 'silk', kind: Silk, name: 'Silk', note: 'A sheet of silk comes down over all your things, hangs in folds between them and billows with the bass. When the music lets go it is pulled off, and another one comes. Touch it from behind with your hand' },
  { id: 'domino', kind: Dominoes, name: 'Dominoes', note: 'They stand in rows on every ledge you really have, and fall in time, from shelf to shelf. Then time runs backwards and they get up again. Tip one with your hand' },
  { id: 'sumi', kind: Sumi, name: 'Brush and ink', note: 'Somebody paints your wall with a wet brush: long strokes along your real edges, circles round what is round, orchids and bamboo out of your ledges, a leaf for every note. Then water washes it away. Paint along with your hand' },
  { id: 'felt', kind: Felt, name: 'Felt and tape', note: 'The inside of a piano at night: strings between your real things, a loop of tape, and fine sand on your shelves. The sand climbs up the wall and lies down in finer and finer figures, until the floor moves. Made with Quiet Hours' },
  { id: 'klang', kind: SoundFigures, name: 'Sound figures', note: 'Fine sand on a wall that rings. It gathers where the wall stands still, in lines that bend round your real things, and every chord has another figure. Put a finger on it, and the nearest line comes over to you' },
  { id: 'strung', kind: PianoStrings, name: 'Piano strings', note: 'Strings hang between your real things like in a piano, long ones for low notes and short ones for high. Each note swings its own, and the light runs down into your shelf. Draw your hand across them' },
  { id: 'tape', kind: TapeLoop, name: 'Tape loop', note: 'A loop of tape runs over rollers and round your real things. Every note is written on it as light and comes round again, a little weaker: an echo that one can see. Take hold of it, pull, and let it spring back' },
  { id: 'echoes', kind: Echoes, name: 'Echoes', note: 'Whoever walks through the light leaves their outline behind, again and again, and every one opens outward like a ring on water. With nobody there, the last one walks by once more' },
  { id: 'exposure', kind: Exposure, name: 'Long exposure', note: 'As if a shutter stayed open: whoever moves through the light draws threads of it behind them, which curl away along your real edges, and sparks that land on your ledges' },
  { id: 'steps', kind: Steps, name: 'In your steps', note: 'Flowers of light open wherever somebody has passed, a breath later, and close again one by one' },
  { id: 'blackice', kind: BlackIce, name: 'Black ice', note: 'Your wall is a lake that froze so clear it looks like nothing. Something very large moves under it and the ice bends with the bass, cracks race from one real thing to the next with the hats, and the tune leaves bubbles in it. Made with Black Ice' },
  { id: 'fractures', kind: CrackedIce, name: 'Fractures', note: 'Cracks set out from your real edges, fork, and stop where they come to the next one. Each is a wall of white glass that goes down into the dark. Then they heal' },
  { id: 'beneath', kind: Beneath, name: 'Something beneath', note: 'A slow light, very large, under a sheet of dark ice. It comes up with the bass, the whole sheet swells, and your real things catch its light from below' },
  { id: 'breath', kind: FrozenBreath, name: 'Frozen breath', note: 'Every note is a bubble that froze on its way up: flat round panes, one above another, in the free places between your real things' },
];
