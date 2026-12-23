# FlowScape

Projection mapping for any surface. Scan a wall, a mantelpiece, a church front or a ceiling with a camera and a projector, then pick what to put on it. Live at https://linglab.org/flowscape/

| Mode | What it does | Straight there |
| --- | --- | --- |
| **Exhibit** | Big, theatrical scenes in real perspective, and living light that grows along the contours. All of it moves with music | [#exhibit](https://linglab.org/flowscape/#exhibit) |
| **Play** | Games that take the wall as their level: Kessler, for one to four ships, and Sanguine, a dance with blades | [#play](https://linglab.org/flowscape/#play) |
| **Stars** | The real sky over your position, as if the ceiling were gone | [#stars](https://linglab.org/flowscape/#stars) |

**Setting it up with a projector:** the [set-up guide](https://linglab.org/flowscape/setup/) goes step by step, and works on a phone beside the projector. Its room is real 3D (`setup/scene.js`): the projector there throws its picture through a shadow-casting light, so stripes, dark gaps and the camera's view behave as they do on a wall. A "Show me how" link in the app opens it at the step you are on. The guide has a Mac and a Windows version, with a switch at the top; it opens on the one you have, and `?on=windows` picks one in a link.

Nine pretend rooms (`js/spaces.js`) run the same scan code with no hardware. A room can be picked in the link: `#play=mantel`, `#stars=vault`, `#exhibit=corner`.

## A phone is the remote, and a laser pointer

**Pair a phone**, at the top right of every screen, shows a square code and the steps: scan it, tap Start, allow motion. From then on whatever the wall can do is on the phone, in tabs along the bottom:

| | Tabs |
| --- | --- |
| Exhibit | **Scenes**, one at a time or layered, with Next scene and Set it off. **Look**: colors, brightness, pace, darkness, how often the big scenes go off, lights out. **Music**, with a volume |
| Stars | **Sky**: now or tonight, how fast the night goes by, constellations, trails, the Moon. **Place**: the phone's own position and compass, ceiling or wall, how much sky. **Music** |
| Play | **Games**: start one, and the phone turns into its controller |

The first tab is always **Point**. Aim the phone at two lights, one after the other, and a point of light on the wall goes where it points:

| On the wall | Aim | Press | Buttons |
| --- | --- | --- | --- |
| Games menu | Choose one | Start it | |
| Sanguine | | Hold and draw her path, let go and she dances it | Take it back, Show a way |
| Kessler | Your ship follows the light | Dash; hold for the nova | Hold: line, Two thumbs |
| Carom | | Each half of the glass is a flipper. A push at the phone is a push at the table | Shove |
| Exhibit | Stir the light | Hold, let go, and it opens, or sets a big scene off right there | Next scene, Set it off |
| Stars | Rest on a star, and it says its name and lights its constellation | Hold, flick and let go: a shooting star | |

Up to four phones at once, each with a color of its own. **Center** puts a light that has drifted back in the middle. Without motion, a finger slides the light about instead. The code stays the same from day to day, so a phone that still has the page open finds its way back by itself, until somebody asks for a new code.

The wall says what can be changed: `js/board.js` keeps one list of tabs, sliders and buttons, `tabs()` in `js/app.js` fills it in, and `join/sheet.js` draws it on the phone without knowing what any of it is for. So a setting that is added to `tabs()` is on every phone at once.

`join/aim.js` turns the phone's own idea of how it is held into two arrows, along its top edge and out of its back: still when the hand is still, a touch ahead when it moves, and holding on for the moment the thumb comes down. `js/remote.js` keeps the link, finds two places where the projector's light really lands for the phone to be aimed at, works out from the two presses which arrow is the laser and what it means on a wall or a ceiling, and draws the lights. The phone and the computer find each other in a room of Sam's [Invisible Hands](https://github.com/samuelling/InvisibleHands) relay, and then talk directly over WebRTC (`kessler/wire.js`). The relay only passes on short labels and numbers, so the introduction goes through it in pieces. If a network won't let the two talk directly, everything goes through the relay instead, a little later. Nothing is stored there.

## The big scenes

The Spectacle shelf in Exhibit. Each gathers, then breaks loose: by itself ("Seconds between"), on the arrival in Ascent, with **Set it off** (Enter, or Square on a controller), or in one spot when you press and hold on the wall.

| Scene | What happens | When it breaks loose |
| --- | --- | --- |
| Breach | The wall, lit as itself, cracks along its own lines | It bursts out into the room, hangs there, and flies back together |
| Lanterns | Three pierced lanterns turn in the room and throw their patterns on every wall | They fly together and flash |
| Basalt | The wall is hundreds of black six-sided columns that rise and sink in waves, with light seeping between them | The middle caves in and the light comes through in beams |
| High water | The room fills from the foot of the wall, and a whale swims past behind it | The whale leaps, lands, and the wave puts the whole room under water |
| Kindling | Real fire (a gas, solved each frame) on the edges that are there | Everything catches |
| Molten gold | Gold pours down, stops on every real ledge until it runs over, and sets on whatever is there | The skin tears open and flies off as gold leaf, which settles on the ledges |
| Beyond | The wall is gone: a cathedral stands in still water, open to the sky, with small lights drifting to its great window | You go through the window, out over a night sea, and it all rises again around you |
| Murmuration | A flock flies round the things on the wall and behind them, under a rising moon, and lands along the ledges that are there | A falcon comes through, and everything that was sitting bursts into the air |
| Fireflies | 22,500 points draw every edge | The drawing takes off and flies |
| Storm | A thunderhead builds, rain breaks on the real ledges, and lightning strikes what stands highest | The cloud opens and a shaft of gold light comes down through the rain |
| Book of light | Pages turn through the air from wall to wall, the corner is the spine | A flurry of pages |
| Event horizon | A black hole hangs in the room and bends the wall's own lines round itself | It flares |
| Marbles | Hundreds of glass marbles drop in, bounce and roll off the tops of your things and pile up between them, ringing where they land | Gravity lets go of them. They fly up, find their seats in one great turning sunflower, and all come down at once |
| Liquid light | Colored liquid pours in from the top, strikes your things, fills the hollows between them until they brim, and runs over: off the ends, over the front, and on to whatever is below | Down becomes up. It all runs to the ceiling, hangs there and under every shelf, and comes down as one |

**What falls lands on the real tops.** `js/show/ground.js` gives every line traced on the wall a front: on one side of it the wall lies deeper, and that side is air. So a marble coming from above stops on a mantelpiece, rolls round a clock and is held between two candlesticks, while one that is still in front of it all drops past a bookcase and lands on a shelf further down. Gables against the sky count too; shadows, the fold of a corner and the end of the beam do not, and a bare wall gets a few ledges of light. `pit.js` moves the marbles: up to 780, four small steps a frame, with bounce, grip and spin, in about a thousandth of a second. `bells.js` rings recorded vibraphone bars on notes of whatever chord is playing.

**The liquid is a real one.** `js/show/fluid.js` moves 65,536 drops on the graphics card, three steps a frame (FLIP, after Zhu and Bridson 2005): the drops carry the speed, and a grid of 240 rows sees to it that nothing is squeezed and nothing flows through the tops and sides that `ground.js` found. Edges that cut a cell in two count by how much of it they leave open (Batty, Bertails and Bridson 2007). Where it stands too deep behind a ledge, some of it goes over the front. `liquid.js` gives every drop a place on one road through the palette, in rainbow order and broken where the widest gap is, so two colors that meet always mix to a clean one between them and never to mud. How far it lies under its own surface, which the solver knows as pressure, shifts it further along that road, so pools go from blue to crimson at the bottom.

**The flock** (`js/show/birds.js`) flies by the model in [Splatterhaus](https://github.com/samuelling/splatterhouse): seven nearest neighbours, separation, alignment and cohesion, turning only by banking, turns and alarm passing from bird to bird as waves, a falcon, and wingbeats in bursts. New here: 720 birds in a sky that goes on behind the wall, closed outlines that hide whatever is behind them, rings round one thing at a time, and landing. Places to sit are found along level edges with nothing above them. A wall without any gets three wires. Hold a hand on the wall and they circle it; lift it and they scatter.

No build step: plain ES modules and WebGL 2. Pictures from the camera and scans never leave the browser. Stars asks two outside services for data: CelesTrak for satellite orbits, and, while Ambit plays, Open-Meteo for the weather at your place rounded to a tenth of a degree. Exhibit loads Matt Crump's clouds from his page when you open that shelf, and not before. Play opens a room at Sam's Invisible Hands relay, so that phones can find it; Exhibit and Stars do when you ask for a phone, or if one has been used in the last month.

## Matt's clouds

The Clouds shelf in Exhibit is [Mega-Clouds](https://crumplabsandbox.github.io/Mega-Clouds/) by Matt Crump: 144 skies, from raymarched cumulus to paper, ink and emoji. None of his code is copied here. `js/clouds.js` loads his engines from his own page as it is today, so new skies and fixes of his turn up by themselves, and runs them in a sealed frame that can't reach the camera, the scan or anything stored. The frame hands back one picture at a time.

The picture arrives flat, and `overcast()` in `js/engine.js` makes it belong to the wall. Clouds slide round whatever stands out and lie in the hollows, so raised stone stands clear of all but the thickest of them and is lit instead by the part of the sky it faces. Mist runs along the edges and spills off the ledges. "Follow the wall" sets how much, and "Darkness" puts out the empty sky and leaves the cloud. His skies answer to a hand. When yours is on the wall they answer that, and otherwise the wall is the hand: on a beat, lightning is called down on an edge or a cloud puffs up there, and through his fluid clouds a finger runs along the ledges all the time.

## The games

Play opens on a menu that hangs on the wall itself. `js/arcade.js` looks for free places between the things that are really there and hangs one game in each; in a corner, on both walls. Choose with the mouse on the wall, a finger, a controller, or the card on the laptop.

A game is one entry in `GAMES` (`js/arcade.js`). One that is played in light on the wall gets the engine to itself through `Engine.host()`: a class with `step(st, dt, M)` and `draw(U, target)`, like the big scenes. One that takes over the screen, like Sanguine, is started by `dance()` in `js/app.js`.

### Kessler

A space game for one to four, named after the chain reaction that debris in orbit could set off. The wall is a window onto deep space with a net of light stretched over it, and whatever really stands on it is solid. Stones, shots and ships bounce off your door frame, waves on the net break round it, crawlers walk along its edge, and a line thrown at it holds, so you can swing. In a corner the fold is alive: a shot that crosses it splits in two, and stones come out of it.

| | Controller | Mouse and keys | Phone, pointing | Phone, two thumbs |
| --- | --- | --- | --- | --- |
| Fly | Left stick | W A S D | Aim: the ship follows the light | Left thumb |
| Aim and fire | Right stick (or R2, which aims for you) | Mouse, left button | By itself | Right thumb; left alone, it shoots by itself |
| Dash, through anything | R1 or ○ | Space | Press | Dash, or a tap on the left |
| Throw a line at a ledge, a stone or a friend | Hold L2 | Hold the right button, or Shift | Hold: line | Hold Line |
| Nova, when the ring round the ship has closed | △ or □ | E | Hold | Nova |
| Pause | Options | P or Escape | | |

With only a mouse or one finger, the ship flies to wherever you point, finds its own way round things and shoots by itself. Click to dash, hold for the nova.

Ten waves, with a Warden at the fifth and two at the tenth, then round again, harder. Between waves everybody picks one of three crystals by flying onto it, and what it gives lasts for the run. Ice bursts into splinters, embers blow up and set off their neighbours, iron turns shots away until it glows, geodes are full of crystals. A friend who is down comes back if somebody stays beside them. "Against each other" is first to five.

| File | Job |
| --- | --- |
| `kessler/arena.js` | Turns a scan into a place to fly in. The strongest traced lines are walls, small or raised shapes are solid, and any part a ship couldn't reach gets a smooth gate cut through. The edge is measured from the traced line itself, so light and collisions sit on the real edge. A bare wall gets a few blocks of light |
| `kessler/world.js` | All the rules, with no drawing or sound in it, and `pilot()`, which flies the wingmen, the ships behind the menu, and the tests |
| `kessler/view.js` | The light: space in true perspective through the wall, the net (a real wave equation with the real objects as its walls), stones cut from sixteen planes, words drawn with strokes where there is room for them |
| `kessler/players.js` | Controllers, keys, mouse, fingers and phones, each turned into the same few wishes, with a little help aiming |
| `kessler/sound.js` | The recorded stone, glass and steel from Sanguine, and every hit rings a note of the chord the score is on |
| `kessler/brush.js`, `kessler/letters.js` | What every game on the wall draws with: strokes, letters, sparks, shade, and the skin that carries waves |

### Carom

Pinball for one to four. Every real thing on the wall wears a string of fairground bulbs and is ringed with stripes of paint, the way the big machines of 1970 were painted. Hit a thing and the bulbs near the ball come on; when half of them burn, the next good hit takes the ball for a ride right round its outline, and that lights the rest. A finished thing lets its paint run out over the wall until it meets the next one's. Two finished things bring a second ball. When everything is alight the whole wall flows, and then it is dealt again.

C, A, R, O, M are lamps to roll over: all five raise what everything is worth. Where two walls meet there is a ladder, and every time the ball crosses the corner it lights a rung. A full ladder saves the next ball.

| | Controller | Keys and mouse | Phone |
| --- | --- | --- | --- |
| Left flipper | L1 or L2 | ←, A, left Shift, or the left button | Left half |
| Right flipper | R1, R2, ✕ or ○ | →, D, right Shift, or the right button | Right half |
| Shove, not too often | Flick the left stick | Space | Push the phone itself, or Shove |
| Pause | Options | P or Escape | |

On a touch screen, touch the side of the flipper you want. "A flipper each" shares the two flippers out between everybody; "Take turns" gives each player three balls of their own. The machine can play too.

**How a wall becomes a table** (`carom/table.js`). Outlines that were traced all or most of the way round are islands, large ones are bodies, and other strong edges are ledges. The flippers go low, near the middle, on something flat and pale enough to see them on, and away from a dark floor. Two guides run down to them, through shadows if need be. A thing goes in only if the ball can still get everywhere and the flippers still see most of the wall; anything that would hold a ball like a cup is cut down until it doesn't. Free space gets round bumpers. Six tables are laid for each deal, a machine plays six balls on each, and the one that plays best is kept: how long a ball lasts, how much of the wall it sees, how evenly both flippers are used. All this happens in a worker, one table ahead of the game.

| File | Job |
| --- | --- |
| `carom/table.js`, `carom/dealer.js` | Lays, tries out and deals tables |
| `carom/world.js` | The ball (480 steps a second), the rules, and `Pilot`, which plays for the tests, the dealer and the machine players |
| `carom/view.js` | Bulbs, paint, steel. The bulbs really light the relief beside them, and the ball mirrors them |
| `carom/play.js`, `carom/hands.js` | The game on this wall, and who holds which flipper |
| `carom/sound.js`, `carom/assets/` | Recorded vibraphone, glockenspiel and tubular bells on notes of the chord the score is playing, and recorded switches, wood, rubber and steel (VCSL and FilmCow) |

## Sanguine

Draw one line; she dances it. Whatever the line crosses, she cuts, and where the blood lands a red lily opens. When one saint falls the rest turn to look at it, so where the line ends matters as much as what it crosses: end in shadow, behind the stone, or among red lilies.

| File | Job |
| --- | --- |
| `game/terrain.js` | Reads a scan as places to stand, hide and bleed on |
| `game/rules.js` | The rules, and a solver that plays by them |
| `game/pen.js` | The line itself, used by the player and by the level writer |
| `game/compose.js` | Writes four movements for this surface |
| `game/play.js` | Turns, dancing, cameras, and the light for the wall |

A level is only offered after the writer has solved it and then drawn its own answer with the player's pen, once cleanly and twice with an unsteady hand. If a turn goes wrong later, the same check runs again: when nothing works any more, one white lily opens where it was needed.

With a projector running, the mouse plays on the wall itself (in either game): slide it off the laptop's screen and onto the projector's, click to begin, then press her and draw. A right click takes the line back, or rewinds the last one danced. H shows a way and P pauses. `projector.html` passes on where the mouse is, `Engine.where` looks up which point of the scan lies under it, and `Play.onWall` draws there. The scan only fits the full screen, so if Escape takes the light window out of it, the game waits until a click has filled the wall again.

The dancer and the saints are sculpted from formulas and rigged in Blender (`game/make`). She is drawn as thin porcelain that comes apart into vapor (`game/wisp.js`): she begins each movement white, red soaks in from her hem and fingertips with every cut, and it drains into the lilies at the end.

## Controller

Any standard controller works, and a PS5 DualSense gets the most out of it (`js/pad.js`). Press a button on it once so the browser can see it.

Kessler's own buttons are listed under Kessler. Every controller that is plugged in or paired is a player of its own there.

| | In Sanguine | Everywhere else |
| --- | --- | --- |
| Left stick | Draws the line | Moves through menus; turns the sky in Stars; changes scene in Exhibit |
| ✕ or R2 | She dances the line | ✕ chooses |
| ○ | Takes the line back | Goes back a step |
| L1 (hold) | Rubs the line out from the tip | L1 and R1 switch mode |
| L2 (hold) | Slower, for fine work | L2 and R2 run the night back and forward in Stars, and beat like drums in Exhibit |
| □, △ | Rewind a phrase, show a way | |
| Right stick | Looks around a big level | Widens the sky; in Exhibit it is the hand that stirs the light, and pressing it in and letting go makes it bloom |
| Touchpad | Draws the line | In Exhibit it is the wall in small: a thumb stirs the light, a press gathers it, and letting go or a quick tap makes it bloom. In Stars it moves Ambit's mix, and a press hides the panel |
| Cross, panel hidden | | Leans Ambit's mix toward Orbitakt (up), Leitmotif (right), Bellweathered (down) or Aether (left) |
| Options | Pause, and change the music | Hides the panel |

In Chrome on a computer, "Use the controller's touchpad, light and triggers" on the title screen asks for WebHID access. In Exhibit the same offer is on the Scenes card. Then a finger on the touchpad draws (and stirs the light in Exhibit, where every ledge it crosses can be felt, and moves the mix puck in Stars), the light bar follows the scene, and R2 tightens as the line gets longer and snaps when she goes. With a projector running, the game's words also appear on the wall, so nobody has to look at the laptop.

## Stars

41,487 stars in their own colors, the planets, the Moon in its phase, the Milky Way and the meteor showers of the date, all placed for a latitude, longitude and time. So are the satellites: every active one above the horizon, moving as it really moves, brighter while the Sun is on it, with the space stations named. Sources and accuracy are in [stars/README.md](stars/README.md).

### Ambit under the stars

Sam's four ambient instruments ([Orbitakt](https://github.com/samuelling/orbitakt), and Aether, Bellweathered and Leitmotif from [Ambit](https://github.com/samuelling/aether)) play whatever sky is showing (`js/scores/ambit`, drawn by `stars/lights.js`). Their synths are carried over from Swift number for number, and they keep the app's division of labour and its mix pad.

| | In the app it hears | Here it hears | On the sky |
| --- | --- | --- | --- |
| **Orbitakt**, rhythm | the satellites over the phone | the satellites over you, with its own rhythm model | a beam goes round, and each satellite it strikes flashes |
| **Aether**, tempo and chords | nearby Bluetooth devices | the stars, since a web page can't hear Bluetooth: brightness for signal strength, twinkle for wobble | the star that is singing swells |
| **Bellweathered**, key | the weather, Sun and Moon | the same, for the night on show | seven bells are seven constellations, which light as they ring |
| **Leitmotif**, melody | the names a phone looks up | the names of satellites climbing overhead; Starlink is only whispered | the name appears by its satellite |

Two choices are made here that the app leaves to you. The weather picks the scale (clear nights are lydian, overcast dorian, rain minor, fog whole-tone) and the Moon's age picks the root, one step round the circle of fifths every two and a half days. Far from today no satellites are known, so stars take the drums and the names.

## Music

**Ascent** was written for FlowScape (`js/scores/ascent`). It moves in long journeys: wide synth pads drift, something stirs, an arpeggio climbs, everything holds its breath, and it arrives in a major key. `compose.js` writes it a beat at a time from a seed: chord paths chosen by how far the new key lies above the old one, voicings found by searching for the smoothest way from the last chord, a bass that is often silent, and drums that are rare. `dsp.js` is the instrument, all synthesized: pads, a formant choir, plucks, glass bells, bass, a lead, a modelled drum and cymbal, and a feedback-network reverb that can fold in its own octave. The light (`js/dawn.js`) doesn't guess from the sound. It reads the same page, so each note lands on the wall as it is heard, high notes high up. Under the stars, they go out one by one as the music holds its breath, and more come back than were there. "Climb now", the C key or △ on a controller sends it up at the next beat.

Six engines from Sam's other apps play in all three modes (`js/scores`), and Ambit plays in Stars. There the music box is pinned with the bright stars overhead.

## Credits

- Recorded instruments: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) and [Versilian Community Sample Library](https://github.com/sgossner/VCSL), both CC0.
- Recorded foley: the [FilmCow Royalty Free Sound Effects Library](https://filmcow.itch.io/filmcow-sfx), and VSCO 2 CE.
- [QR Code Generator](http://www.d-project.com/) by Kazuhiko Arase (MIT), in `kessler/vendor`.
- [three.js](https://threejs.org) (MIT), [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT), and the star data credited in `stars/README.md`.
- [Mega-Clouds](https://github.com/CrumpLabSandbox/Mega-Clouds) by Matt Crump, loaded from his page.
- Satellite orbits from [CelesTrak](https://celestrak.org), weather from [Open-Meteo](https://open-meteo.com) (CC BY 4.0).
- Music engines: see `js/scores/vendor/README.md`.

## How it works

1. **Light.** `projector.html` opens as a second window, goes full screen on the projector, and owns the drawing engine (`js/engine.js`).
2. **Scan.** `js/scan.js` measures the camera lag, waits for a still picture to stand really still, then shows Gray-code stripes, each followed by its inverse. Comparing the pair makes every camera pixel its own control, so auto-exposure and surface color mostly cancel. Real cameras are late, so no picture is taken on trust: frames count once they stop changing, every lit part of the view has to flip between a pattern and its inverse, and a pair that fails is shown again with a longer wait.
3. **Decode.** `js/decode.js` turns the stripes into a projector position for every camera pixel, drops stripe sizes the camera couldn't resolve, and inverts the map so pictures look right from where the camera stood.
4. **Waves.** `js/deep.js` places every camera pixel to a fraction of a projector pixel, where stripes stop at the width of a stripe. A wave of light slides across in even steps, and its phase says exactly where on a wave a pixel sits. Which wave it is comes from wider waves shown in the same breath, and only then from the stripes. That matters on a real wall: a lens that refocuses while the first stripes run shifts the picture a few pixels, and if the stripes had the last word, a column of patches would land one wave off along every wide stripe's edge, and a torn band wherever the picture is too soft for fine stripes. What is still out of line afterwards is found and put back: a patch that sits a whole number of waves from the wall around it with nothing to see along its edge, or one that some early stripe never lit. A quick scan slides one wave each way. A deep scan slides a finer one in eight steps, plus the wider ones, and lays each square of four camera pixels on the projector's grid whole, so the map breaks cleanly at an edge. Waves in red, green and blue show how the camera mixes colors, which lets "Cancel color" undo the wall's own. The first waves are shown once more at the end. If they land somewhere else, the scan looks again, and if that fails too it says that something moved.
5. **Relief.** A flat surface maps camera to projector by a homography. The best homography is fitted and whatever it can't explain is parallax, so depth comes without calibration. It is relative depth, not millimetres. After a deep scan, what is left over is measured along the line it must follow (toward the camera's own image in the projector's eye), and the slant of the main wall says which side is raised.
6. **Halo.** `findHero` picks the most central compact piece that stands proud of its surroundings. The Halo tool overrides it.
7. **Flow.** Scenes run in the camera's picture (in a corner, in the flattened one, see 15), using relief, edges and the mask.
8. **Contours.** `js/contours.js` traces the relief into lines: ledges and outlines ("curves"), and the middles of columns, rails and rims ("limbs"), found by standing on one edge and looking across the raised side for the other. `journey()` strings them into a path that crawls along curves and winds round limbs, hidden on the far side.
9. **Figures.** `js/figures.js` draws the snakes, ivy, striders, shoal and sparks that use those paths. Red, green and blue mean pearl, main color and accent. The engine adds smoke that bends along edges, and the light a figure casts on the relief. Everything else stays black.
10. **Structure.** `js/structure.js` reads the traced lines as a building: towers (pairs of uprights with something raised between them, followed down to their footing), ledges, closed forms, and a growth field whose arrival times are slowed by edges. `js/builds.js` animates them: Pillars, Overgrowth, Rosettes, Cascade, Drafting, and Opus, a piece of about 90 seconds that runs through all of them. The overgrowth patterns are in `growth()` in the engine. See `test/structure.html`.
11. **Music.** `js/ear.js` turns a microphone, file, tab or Code Red into bass, mid, high, level and beats.

12. **Fractals.** Afterglow redraws its own last frame slightly moved, like the old music visualizers, but the relief steers the movement and bends the rings. Filigree is a Julia set whose plane is pushed around by the surface normals. Infinite stone runs a solid Apollonian fractal and shows where the scanned surface cuts through it.

13. **Layers.** Any number of scenes run together, each with its own level (`layers: { sceneId: 0..1 }`), summed as light in linear space with a soft ceiling that keeps the hue.

14. **A hand.** In Exhibit the wall can be stirred with the mouse: on the wall itself, in the camera's view of it on the laptop, or with a finger in a demo room. `js/hand.js` runs a small sheet of water over the scan. The pointer pushes it, ledges turn it along themselves, and it carries a map that says how far the light at each spot has come, so every scene is drawn through that map without knowing about it. The stone keeps its own shading. Held down, the light winds in; let go, it wells up and opens as a flower, whose ripple rings every ledge it crosses, and any score that is playing adds a note in its own key. Sparks run off along the ledges the hand brushes, fish part round it and come to it when it is held still. When nothing has moved for a few seconds the map is level again and the whole thing switches off. "Mouse on the wall" in the Workshop sets how strong it is, down to nothing.

15. **Corners.** `js/planes.js`. Take away the rule by which the largest wall shifts the projector's picture, and what is left is a plain slope over every other flat surface, whatever the lenses are and wherever things stand. So a room is a few slopes: they are found by random trials on patches, each narrowed to the one exact plane most of its patches share (a door stands a little proud of its wall), and then all refined together. Two walls meet exactly where their slopes agree, usually within a fraction of a camera pixel. Lenses are only needed to turn slopes into angles: both are ordinary, rooms are square and cameras stand nearly level, and a search keeps the answer that fits all of that best. The walls are then laid side by side like the net of a box (`unfold`), each square on, and the scan is resampled onto that picture. Everything that draws on a flat wall now draws on this one, and only the last step, back to the projector, knows the difference. Relief is measured from each wall separately, so frames and panels stand out on both. The fold itself becomes the strongest contour, a tower for Pillars, and the middle of everything that has a middle. Stars still uses the wall as the camera saw it, because the sky is a window. A wall and a ceiling, or a third wall, work the same way; a box cannot be flattened without a cut, so the cut goes along the shortest edge. A tick on the Shape card turns it off.
16. **The stage.** `js/show/stage.js` runs the big scenes in the room itself: each wall knows where it stands, so lamps hang in the air, pieces fall toward you, and what is "behind" the wall is seen through it from where the camera stood, round a corner too. They draw into one wide-range picture with a glow of its own, which joins the other layers. If frames come slowly it lowers its own resolution.

17. **Windows.** Chrome on a PC hands every shader to Microsoft's compiler, which writes out each branch and loop in full and can take a hundred times as long as a Mac over a big one. So nothing here is one big program. Every wash and fractal has its own (`LIGHT` in the engine), drawn into a shared wide-range picture, and every scene, game and sky lists what it needs in `static early`. Programs are asked for together and made side by side (`begin`, `early` and `ready` in `js/gl.js`), a layer comes in once its own are there while the rest plays on, and `prepare()` gets everything else ready in the background. A new scene should list its programs the same way, and stay clear of long loops with branches in them.

**Code Red.** `js/codered.js` ports the music engine of https://linglab.org/codered/ and `js/codered-cams.js` is its camera collage (public Caltrans cameras, nothing recorded). Feeds are simulated except the Doomsday Clock, as in that draft.

Scenes are listed in `SCENES`; shaders are in the same file. Vespers is a 96-second cycle: stars and halo, dark, wisps descend, hover, swoop, gone.

`js/sim.js` is a pretend projector and camera for the rooms in `js/spaces.js`, running the same scan code.

## Testing

Serve the folder and open `test/harness.html` (`?set=mantel` for another room). `await runScan()` in the console reports error in projector pixels against the exact answer, and `await runScan(4, true)` does the same for a deep scan. `fig(scene, seconds)` renders a figure scene on a made-up beat. `test/contours.html` shows the traced lines, `test/sky.html` the sky on its own, `test/sound.html` the music engines, and `test/play.html` the game without the app around it.

**Windows without a PC.** The Windows build of Electron runs under Wine with Mesa, so FlowScape can be opened in a real Windows Chromium, on Direct3D 11 and Microsoft's compiler, on a Linux machine. It wants fonts in the prefix (Tahoma and one more), Chromium's own `d3dcompiler_47.dll` (`WINEDLLOVERRIDES=d3dcompiler_47=n`), and the switches `--no-sandbox --disable-direct-composition --disable-gpu-compositing --use-angle=d3d11`. It is slow, since a processor does the drawing, but it finds shaders that take too long, programs that fail and pictures that come out differently.
