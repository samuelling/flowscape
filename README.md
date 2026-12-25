# FlowScape

Projection mapping for any surface. Scan a wall, a mantelpiece, a church front or a ceiling with a camera and a projector, then pick what to put on it. Live at https://linglab.org/flowscape/

| Mode | What it does | Straight there |
| --- | --- | --- |
| **Exhibit** | Big, theatrical scenes in real perspective, and living light that grows along the contours. All of it moves with music | [#exhibit](https://linglab.org/flowscape/#exhibit) |
| **Play** | Games that take the wall as their level: Kessler (one to four ships), Carom (pinball), Moths (one to eight, a phone each), Wanderers (bridges and ladders for a procession of small lights), Swing (one button, one silk, every edge of the wall), Vines (one to eight climbing plants, and nobody may grow into one), Prism (a calm puzzle with one ray of light), Downhill (a marble race for one to eight), Low Tide (fishing at night in front of the furniture, one to six), Echo (your things are a choir, and you give their tunes back, one to six), Fathom (your things are the rooms of a ship on its way through a deep sea, with a crew of four, one to four) and Sanguine, a dance with blades | [#play](https://linglab.org/flowscape/#play) |
| **Stars** | The real sky over your position, as if the ceiling were gone | [#stars](https://linglab.org/flowscape/#stars) |

**Setting it up with a projector:** the [set-up guide](https://linglab.org/flowscape/setup/) goes step by step, and works on a phone beside the projector. Its room is real 3D (`setup/scene.js`): the projector there throws its picture through a shadow-casting light, so stripes, dark gaps and the camera's view behave as they do on a wall. A "Show me how" link in the app opens it at the step you are on. The guide has a Mac and a Windows version, with a switch at the top; it opens on the one you have, and `?on=windows` picks one in a link.

## The first time, and after

Somebody who has never been here is walked through it: **First time? Start here** goes from an empty room to a finished show, one thing to do on each step. What you need, where the projector stands, the light, the camera, the scan, what glows; then a scene, a sound, a look, a hand on the wall, and the phone as the remote. The first steps have the set-up guide's 3D room beside the words. Steps tick themselves off when the app sees them happen (a second screen, the light window full, something switched off, the light stirred, a phone that joined, chose a scene, pointed), and nothing has to be confirmed twice. Without a projector the same path runs on a pretend wall. The phone has a few first words of its own.

After that the menu is **the show at a glance**: a scene, a sound and a look, each with its own card. Hints under them go away after a few visits, and one thing worth trying is mentioned at a time, until all of them have been done. **Watch it** puts the menu away; a click on the picture, or H, brings it back. Every dial there is lives in the Workshop.

`js/walk.js` is the path and the things to try. `store` keys: `walked`, `hub` (how often the menu was seen), `known`.

Nine pretend rooms (`js/spaces.js`) run the same scan code with no hardware. A room can be picked in the link: `#play=mantel`, `#stars=vault`, `#exhibit=corner`.

## Exhibits, and your own

**Exhibits**, at the top of your show and first on the phone, starts whole evenings with one tap: a piece of music that writes itself, together with the light that was made for it (the table under [Music chooses the light](#music-chooses-the-light)).

**Make your own** puts one together out of single parts. Pick the music: one of the pieces, the other instruments, the room's microphone, or silence. Add up to eight effects from the same shelves as Scene, and say how strong each of them is and **when** it is there: always, or in the quiet parts, on the climb, at the drop. "See it in" holds the light in one of those, so nobody has to wait two minutes for a drop to see what it looks like. The colors come from the key of the music, from its style, or from any palette. Give it a name, and it stands beside the others, on the computer and on every paired phone. All of it can be done on the phone, too, apart from typing the name.

- A piece written for FlowScape says which part it is in, so an effect for the drop comes with the drop. Anything else is told apart by how loud and how busy it is, between the softest and the loudest of the last minutes. Silence goes round by itself: quiet, a climb, a drop, a minute and a half in all.
- **Share a link** puts the whole recipe into an address (`#have=...`). Nothing is stored anywhere else, and only names of effects, music and palettes that the app knows are read from it. Whoever opens it gets the exhibit fitted to their own wall.
- `js/exhibits.js` holds the cards, the shelf of saved ones (`store` key `exhibits`) and the phone's tab; `js/pairing.js` hangs what is wanted now (`hang`, `phase`).

## Changing what it found

After a scan, and again at any time with **Edit objects** at the top of the screen, this screen and the wall show the same thing: what is lit in plain light, with a green line round it. Point at something, in the picture, on the wall with the mouse, or on the wall with a paired phone, and it lights up on both: rose if a tap would put it out, green if a tap would light it. **Done** goes back to where you were, and what was changed is kept with the scan.

| Tool | What it does |
| --- | --- |
| Objects | A tap puts an object out, or lights it. An object is whatever the smallest real outline goes round, or else everything even around that spot. "Just one surface" takes less. A double-click lights only that one |
| Names | Tap a thing and say what it is: a candle, a clock, a door, nineteen kinds in all. It is cut out whole, and in the scene Everything wakes it then does what such a thing would do if it could. If the outline is wrong, tap again for another |
| Brush | Light on or off by hand. The wheel changes its size, the right button does the opposite |
| Lines | The edges it found, which everything in Exhibit and Play goes by. Tap one to take it away, tap again to bring it back, drag to draw one that is missing. Nearly straight becomes straight, and a line that comes back to its beginning goes round |
| Halo | The bright part in Vespers |

`js/edit.js` does all of it; `mend` in `js/contours.js` puts the changed lines in place of the found ones, so every scene and game follows.

The menu can be dragged anywhere by its top edge and folded up with the small arrow. A double-click on the edge puts it back. The picture beside it makes room by itself.

## Things with names

**Everything wakes** (`js/alive/`) is a scene made of what is really there. A candle burns and leans with the bass. A clock opens on turning brass wheels, runs away with itself at the big moment and melts down the wall. A lamp throws stars and moons round the room, corner and all. A picture becomes a landscape and birds fly out of it; a door opens on another place; a mirror is standing water; a window is stained glass, and its colors fall across the wall. Every book is a key, and letters fly out of the ones that play. A vase and a plant flower, a note to a flower. A ball is a planet with a moon, a post is a lighthouse whose beam picks out what stands in its way, balls of light hop down the stairs a step to a beat, a cushion swells, a stone has fire in its cracks, a cup steams. Everything else wears its own outline, sinking into it like rings into water. Each thing has a voice of its own in whatever is playing. At first each shows itself, one after another; then, as long as the music is quiet, they take turns, and the more goes on in the piece, the more of them are awake. `js/alive/acts.js` says who does what.

There are two ways for a thing to get its name.

**By hand**, with Names under Edit objects, on this screen, on the wall or with the phone. A small model (SlimSAM, 14 MB, fetched the first time) runs in this browser and cuts the whole thing out of the scan's own picture. The model knows what belongs together, but not quite where it ends; the scan knows where everything ends, but not what belongs together. So `js/whole.js` takes the first from one and the second from the other: shadows are dropped because they lie as deep as the wall, and the edge falls to the strongest real line near it. Nothing leaves the computer.

**By Claude**, if somebody switches on **Let Claude look at the room** before a scan (`js/seer.js`). As the scan begins, one photo is taken in plain light. While the stripes run, Claude says what is there and roughly where, gives each thing a kind, and picks a title, the music and the colors; the same small model gets to know the picture meanwhile. When the scan is done the things are cut out and pulled onto its true edges. It makes nothing line up better, since that is the scan's own work, and if Claude can't answer the scan goes on without. A wall that was scanned before can be shown to it as well, under Names. The nine pretend rooms were looked at beforehand (`js/plans.js`), so there it costs nothing and sends nothing.

What is asked, and how the answer is checked, is all in `js/ask.js`: only kinds, music and palettes the app knows, only places inside the picture, and everything Claude writes is shown as plain text, never as part of the page. It is told to leave out people and animals.

**Whose key.** The app walks you through it, wherever you stand: a key already, an account but no key, or neither. Four steps at most, with a spending limit before the key. The tutorial opens from the start page, from the scan's card and from `#key`, and the set-up guide has a page of it too. A key of your own stays in your browser, until the tab is closed or for as long as you like, and goes with the photo straight to Anthropic and nowhere else: not to FlowScape, not to a paired phone, not into a saved scan. Kept for good, it lies in the browser's storage for linglab.org, which Sam's other pages there share. One look costs about three cents. Without a key, a few looks a day go by way of FlowScape's own helper, which has Sam's, up to $75 a month for everybody together ([`worker/`](worker/)).

## A phone is the remote, and a laser pointer

**Pair a phone**, at the top right of every screen, shows a square code and the steps: scan it, tap Start, allow motion. From then on whatever the wall can do is on the phone, in tabs along the bottom:

| | Tabs |
| --- | --- |
| Exhibit | **Exhibits**: whole ones with one tap, and putting your own together. **Scene**, one at a time or layered, with Next scene and Set it off. **Look**: colors, brightness, pace, darkness, how often the big scenes go off, lights out. **Sound**, with a volume |
| Edit objects | Point at things on the wall and press, or choose the brush and the lines |
| Stars | **Sky**: now or tonight, how fast the night goes by, constellations, trails, the Moon. **Place**: the phone's own position and compass, ceiling or wall, how much sky. **Sound** |
| Play | **Games**: start one, and the phone turns into its controller |

The first tab is always **Point**. Aim the phone at two lights, one after the other, and a point of light on the wall goes where it points:

| On the wall | Aim | Press | Buttons |
| --- | --- | --- | --- |
| Games menu | Choose one | Start it | |
| Sanguine | | Hold and draw her path, let go and she dances it | Take it back, Show a way |
| Kessler | Your ship follows the light | Dash; hold for the nova | Hold: line, Two thumbs |
| Carom | | Each half of the glass is a flipper. A push at the phone is a push at the table | Shove |
| Moths, with the light | The light on the wall | A flash that lights all of it once | |
| Moths, as a moth | The wall is drawn on the phone, with you on it. Touch where you want to fly | Let go to sit still | |
| Wanderers | The wall is drawn on the phone. Touch the end of a ledge, and what fits there shows on both | Let go, and it is built. Tap it for it back | Bridge, Ladder, Umbrella, Sign, Open the door, Faster, Again |
| Swing | The whole phone is one button | Hold: her silk catches an edge. Let go: she flies | Again |
| Vines | A thumb anywhere on the glass says which way your vine grows | A short tap, or a second finger: the leap | |
| Prism | The light on the wall | Hold the lamp, a mirror or the prism, and it looks where you point | Show a way, Next one |
| Downhill | Tilt the phone like a tray, and your marble rolls that way | Tap anywhere: a hop. Again in the air: a slam | |
| Low Tide | Thumb on the glass, swing the phone like a rod, let go: the line flies the way you swung | A flick up, or a tap, when it pulls. Then circle the thumb to reel; resting, it holds the line, and lifted, it lets the lure sink. Tilt, and the lure drifts | Begin, Book |
| Echo | Point at whoever is to sing | Press. The phone says when to listen and when it is your turn, and lights up in the color of your baton. In the last chord, keep the thumb down for as long as it should last | Set up again, Center |
| Fathom | A plan of the ship. Tap a room and your diver goes there, tap a post and they take it, tap a face and you are that one | Under the plan is what your post does. Lean the thumb: the harpoons aim, the ship steers. Torpedoes go when it lifts | Let go |
| Exhibit | Stir the light | Hold, let go, and it opens, or sets a big scene off right there | Next scene, Set it off |
| Stars | Rest on a star, and it says its name and lights its constellation | Hold, flick and let go: a shooting star | |

Up to eight phones at once, each with a color of its own. (Kessler and Carom have four places.) **Center** puts a light that has drifted back in the middle. Without motion, a finger slides the light about instead. The code stays the same from day to day, so a phone that still has the page open finds its way back by itself, until somebody asks for a new code.

The wall says what can be changed: `js/board.js` keeps one list of tabs, sliders and buttons, `tabs()` in `js/app.js` fills it in, and `join/sheet.js` draws it on the phone without knowing what any of it is for. So a setting that is added to `tabs()` is on every phone at once.

`join/aim.js` turns the phone's own idea of how it is held into two arrows, along its top edge and out of its back: still when the hand is still, a touch ahead when it moves, and holding on for the moment the thumb comes down. `js/remote.js` keeps the link, finds two places where the projector's light really lands for the phone to be aimed at, works out from the two presses which arrow is the laser and what it means on a wall or a ceiling, and draws the lights. The phone and the computer find each other in a room of Sam's [Invisible Hands](https://github.com/samuelling/InvisibleHands) relay, and then talk directly over WebRTC (`kessler/wire.js`). The relay only passes on short labels and numbers, so the introduction goes through it in pieces. If a network won't let the two talk directly, everything goes through the relay instead, a little later. Nothing is stored there.

## The big scenes

Exhibit keeps its scenes on seven shelves, by what they do with the wall (`SHELVES` in `js/engine.js`): **Openings** (it gives way along its own lines), **Falling** (what comes down lands on your ledges), **Alive** (creatures that land, climb and hide), **Light**, **Composed** (made with one of the pieces under Sound), **Drawn** (your own edges, built on) and **Trance** (patterns that grow out of every outline).

The big ones below each gather, then break loose: by itself ("Seconds between"), on the arrival in Ascent, with **Set it off** (Enter, or Square on a controller), or in one spot when you press and hold on the wall.

| Scene | What happens | When it breaks loose |
| --- | --- | --- |
| Breach | The wall, lit as itself, cracks along its own lines | It bursts out into the room, hangs there, and flies back together |
| Lanterns | Three pierced lanterns turn in the room and throw their patterns on every wall | They fly together and flash |
| Basalt | The wall is hundreds of black six-sided columns, split along every real outline with something burning underneath. Each shape between the outlines rises and sinks as one, and your things stay whole, dark blocks | The middle caves in and the light comes through in beams |
| High water | The room fills from the foot of the wall. Your things stand in it, break the waves and send them back; real edges glimmer below the surface, and a whale swims past | The whale leaps, lands, and the wave puts the whole room under water |
| Kindling | Real fire (a gas, solved each frame) on the edges that are there | Everything catches |
| Molten gold | Gold comes down in threads, stops on every real ledge until it runs over, runs along the edges as a seam and fills every closed shape from the bottom up, like a mold | All of it tears off as gold leaf, which settles on the ledges |
| Beyond | The wall turns to glass, first inside every real shape, then outward from its edges, until its own lines are the lead between the panes. Behind it a cathedral stands in still water, with small lights drifting to its great window | You go through the window, out over a night sea, and it all rises again around you |
| Murmuration | A flock flies round the things on the wall and behind them, under a rising moon, and lands along the ledges that are there | A falcon comes through, and everything that was sitting bursts into the air |
| Fireflies | 22,500 points draw every edge | The drawing takes off and flies |
| Storm | A thunderhead builds, rain breaks on the real ledges, and lightning strikes what stands highest | The cloud opens and a shaft of gold light comes down through the rain |
| Hidden doors | Every frame, panel, pane and door on the wall swings open on its real edges: onto a hall of frames without end, a garden at night, a room of candles, the sea, the works of a clock or the sky. A bare wall is given a few | All of them open in a wave, then close one by one |
| Event horizon | A black hole hangs in the room and bends the wall's own lines round itself | It flares |
| Marbles | Hundreds of glass marbles drop in, bounce and roll off the tops of your things and pile up between them, ringing where they land | Gravity lets go of them. They fly up, find their seats in one great turning sunflower, and all come down at once |
| Liquid light | Colored liquid pours in from the top, strikes your things, fills the hollows between them until they brim, and runs over: off the ends, over the front, and on to whatever is below | Down becomes up. It all runs to the ceiling, hangs there and under every shelf, and comes down as one |

**What falls lands on the real tops.** `js/show/ground.js` gives every line traced on the wall a front: on one side of it the wall lies deeper, and that side is air. So a marble coming from above stops on a mantelpiece, rolls round a clock and is held between two candlesticks, while one that is still in front of it all drops past a bookcase and lands on a shelf further down. Gables against the sky count too; shadows, the fold of a corner and the end of the beam do not, and a bare wall gets a few ledges of light. `pit.js` moves the marbles: up to 780, four small steps a frame, with bounce, grip and spin, in about a thousandth of a second. `bells.js` rings recorded vibraphone bars on notes of whatever chord is playing.

**The liquid is a real one.** `js/show/fluid.js` moves 65,536 drops on the graphics card, three steps a frame (FLIP, after Zhu and Bridson 2005): the drops carry the speed, and a grid of 240 rows sees to it that nothing is squeezed and nothing flows through the tops and sides that `ground.js` found. Edges that cut a cell in two count by how much of it they leave open (Batty, Bertails and Bridson 2007). Where it stands too deep behind a ledge, some of it goes over the front. `liquid.js` gives every drop a place on one road through the palette, in rainbow order and broken where the widest gap is, so two colors that meet always mix to a clean one between them and never to mud. How far it lies under its own surface, which the solver knows as pressure, shifts it further along that road, so pools go from blue to crimson at the bottom.

**The flock** (`js/show/birds.js`) flies by the model in [Splatterhaus](https://github.com/samuelling/splatterhouse): seven nearest neighbours, separation, alignment and cohesion, turning only by banking, turns and alarm passing from bird to bird as waves, a falcon, and wingbeats in bursts. New here: 720 birds in a sky that goes on behind the wall, closed outlines that hide whatever is behind them, rings round one thing at a time, and landing. Places to sit are found along level edges with nothing above them. A wall without any gets three wires. Hold a hand on the wall and they circle it; lift it and they scatter.

**Single effects.** Most of what happens in the longer scenes can also be had by itself, and every one can be laid over any other: the swinging lamp with its real shadows, machinery, three lamps and passing cars (from Long Shadow), a mirror ball, light from behind and a sunrise (First light), rockets and paper (Midnight), ice ferns, string lights, northern lights and snowfall (Snowed In), mist, rain, open water and wind (Slow weather), mushrooms (Foxfire), LED edges, beams, lasers, the dot screen, the scanner and smoke jets (Main stage), rings of dots and light bars (One point), blocks and measuring lines (Square by square), gates and an eclipse (Room after room), painted bands and a moon (Low gravity), sequins, a tune in sequins and tin robots (Orders), laser smoke and glowing edges (White heat), stars, nebula, a planet and a galaxy (Far out). In code each is the same class with one part switched on (`static only`).

No build step: plain ES modules and WebGL 2. Pictures from the camera and scans never leave the browser, unless you switch on Let Claude look at the room, and then one photo goes to Anthropic for each look. When a phone is the camera, the finished shape and a small picture to aim by (and that one photo, if Claude is to look) go from it to the computer, straight over your own network. Stars asks two outside services for data: CelesTrak for satellite orbits, and, while Ambit plays, Open-Meteo for the weather at your place rounded to a tenth of a degree. Play opens a room at Sam's Invisible Hands relay, so that phones can find it; Exhibit and Stars do when you ask for a phone, or if one has been used in the last month.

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

Pinball for one to four. Everything real on the wall is solid: the ball bounces off it, rolls along it or rides on its edge, and never goes through it. Every space between your things that is wide enough has flippers of its own, standing on its real floor, whether that is the inside of a picture frame, a fireplace or the gap beside a door. They all answer to the same two buttons. A lamp burns under each small pair: while it does, a ball that falls through there is carried back along the edges of your things, once. Falling between the lowest pair always costs the ball.

Every thing wears a string of fairground bulbs and is ringed with stripes of paint, the way the big machines of 1970 were painted. Hit it and the bulbs near the ball come on. Once enough of them burn, arrows run over its edge: the next good hit takes the ball for a ride along it, or right over it into whatever is on the other side, and that lights the rest. A finished thing lets its paint run out over the wall until it meets the next one's. Two finished things bring a second ball. When everything is alight the whole wall flows, and then it is dealt again.

C, A, R, O, M are lamps to roll over: all five raise what everything is worth. Where two walls meet there is a ladder, and every time the ball crosses the corner it lights a rung. A full ladder saves the next ball.

| | Controller | Keys and mouse | Phone |
| --- | --- | --- | --- |
| Left flipper | L1 or L2 | ←, A, left Shift, or the left button | Left half |
| Right flipper | R1, R2, ✕ or ○ | →, D, right Shift, or the right button | Right half |
| Shove, not too often | Flick the left stick | Space | Push the phone itself, or Shove |
| Pause | Options | P or Escape | |

On a touch screen, touch the side of the flipper you want. "A flipper each" shares the two flippers out between everybody; "Take turns" gives each player three balls of their own. The machine can play too.

**How a wall becomes a table** (`carom/table.js`). `realOf` makes every traced line a wall. What lines enclose is solid as well if it stands out, like a clock or a vase, or if a ball couldn't move in there; a wide flat place, a door panel or the glass of a picture, stays open as a room. A single line that would cut the wall in two, the edge of a chimney breast for instance, gets one gate, drawn as two posts with a thread of light. `seats` looks for the main flippers on real ledges and along the lowest edge of the light, where they see most of the wall and nothing real is in their way; `perches` puts smaller pairs everywhere else. Then a flood from the flippers upward says where a ball can't roll out by itself. Small corners like that are filled. From larger ones `lifts` works out one map for the whole wall, along the outlines, of how a ball gets back, to places that `prove` has tried out. `doors` finds where an edge can be jumped. Up to six tables are laid for each deal, a machine plays six balls on each, and the one that plays best is kept: how long a ball lasts, how much of the wall it sees, how evenly both flippers are used. All this happens in a worker, one table ahead of the game.

| File | Job |
| --- | --- |
| `carom/table.js`, `carom/dealer.js` | Lays, tries out and deals tables |
| `carom/world.js` | The ball (480 steps a second), the rules, and `Pilot`, which plays for the tests, the dealer and the machine players |
| `carom/view.js` | Bulbs, paint, steel. The bulbs really light the relief beside them, and the ball mirrors them |
| `carom/play.js`, `carom/hands.js` | The game on this wall, and who holds which flipper |
| `carom/sound.js`, `carom/assets/` | Recorded vibraphone, glockenspiel and tubular bells on notes of the chord the score is playing, and recorded switches, wood, rubber and steel (VCSL and FilmCow) |

### Moths

Hide and seek for one to eight. Flames burn on the real ledges of the wall. One player holds a light, the others are moths who want to put the flames out before dawn. Then somebody else takes the light. Alone, you hold it against the wall's own moths, who learn something new every night, or you are the moth and the light hunts by itself.

**One lamp in one hand.** The light stands at a place in front of the wall and comes along when it is aimed to one side, so everything that is really there throws a shadow, and the shadows swing. `Relief` in `moths/night.js` turns the scan into heights: what stands out, what lines enclose, and a low ridge along every real edge, so that even a flat door has something to sit behind. The game and the picture walk the same way from a moth to the lamp to see whether anything is in between, so what looks dark is dark.

**Nobody can see a moth that sits still.** In the dark only the powder off the wings of those in a hurry shows. Who is held in the light falls into it, sooner on the wing than sitting. Each phone draws the wall as its moth knows it, from a few hundred points of the real outlines, with the light that is looking for it, and nobody else sees that.

| File | Job |
| --- | --- |
| `moths/night.js` | What the wall offers (heights, flames on real tops, hanging where there are none), the rules, the wall's own moths and the light that hunts by itself |
| `moths/view.js` | The hand lamp with its shadows, flames, wings |
| `moths/play.js` | Who sits where, what each phone is told, the card |
| `moths/sound.js` | Wings (recorded cloth and paper, beaten as fast as wings beat), crickets that stop when the light comes near, a heartbeat when one of them is close to a flame |
| `join/moth.js` | The wall on the phone of a moth |

### Wanderers

A small door opens somewhere on the wall, and one after another they come out with their lanterns and walk along whatever is really there: the top of a frame, a shelf, the edge of a panel. They turn round where something stands in the way and walk off the end where nothing does, and a long fall puts a lantern out. Bridges, ladders, umbrellas and signs, a few of each, bring them to the warm door. One player, or everybody together with mouse, controller, hands and phones.

**What a level is.** `Land` in `wanderers/road.js` picks out every real edge one can stand on, says where each one ends and whether it ends at a wall or at a drop, and adds a few ledges of light where the wall is bare. For every end it works out what would fit there: a bridge to another ledge within reach, a ladder up or down, an umbrella. `Level.roads` then goes through every way of getting about with those, and a level is one of these roads: a door, a home, and the number of things it takes to get from one to the other. That number is the grade: one at the start, five by level ten. Spares get fewer, and wind, rising water and ledges that are only solid while somebody's light is on them come in one at a time.

**The game walks it first.** `make` tries up to ninety walls full of ledges for each level, lets a whole procession walk the best of them with everything in place, and again with nothing, and keeps only what works with help and fails without. It looks at the levels before, so that no road comes twice. The same wall always has the same levels, and remembers how far you got.

| File | Job |
| --- | --- |
| `wanderers/road.js` | Ledges, roads, levels, and those who walk them |
| `wanderers/view.js` | Cloaks and lanterns that light the relief beside them, the two doors, water and wind, the tray |
| `wanderers/play.js` | Who points where, what fits there, stars, what each phone is told |
| `wanderers/sound.js` | Small feet on wood and stone, and a note of the chord for everybody who gets home |
| `join/wander.js` | The wall as a drawing on the phone, and the things to build with |

### Swing

An aerialist on a silk, and one button. Hold it, and the silk catches a real edge ahead of her: the corner of a frame, the end of a shelf, the fold between two walls. Let go on the way up, and she flies. Hoops with a skin like a soap bubble's hang from the real edges, and an act is over when she has been through all of them, in whatever order. Each one sends light round the outline beside it, so by the end the wall has drawn itself. The mouse, any key, any button on a controller, a finger or a whole phone will do.

**What she can hold on to.** `Rig` in `swing/air.js` goes along every traced outline and keeps the corners, the ends and places along the edges, in that order of preference, plus points down the fold of a room's corner. A star hangs where there is nothing for a long way. Things that stand out are solid. A ledge doesn't stop her in passing, but it catches her when she comes down hard: she runs along it and leaps off the end. Below everything there is a net. `Flight.pick` chooses the hold, always ahead of her and above, and a small ring shows it before anybody presses.

**The game flies first.** `compose` lets somebody who knows how fly forty times from real ledges, up and down over the whole wall, and hangs the hoops where the best of those flights went. Then three who are a little late and see only a second ahead try it. What they can't get through is taken away again, and how long they take is what the stars go by. Later acts have hoops that swing on their threads, wind, a moon under which she weighs half, and hoops that only show when she is near.

| File | Job |
| --- | --- |
| `swing/air.js` | Holds, solid things, ledges and the net; how she flies (120 steps a second, the same for everybody); acts |
| `swing/body.js` | Her body: bones on springs, hands that stay on the silk, ribbons that come after |
| `swing/view.js` | Her, the silk, the skins of the hoops, and the light she leaves, which drifts off like smoke |
| `swing/play.js`, `swing/sound.js` | Acts, stars and phones; cloth in the air, and a bell for every hoop on a note of the chord |
| `join/swing.js` | The phone as one button |

### Vines

Everybody grows a climbing plant, one to eight of them, and it never stops. Grow into a vine, anybody's or your own, and yours withers from the tip to the root, and its leaves turn and come down on the real shelves. The last one growing bursts into bloom. Three flowers win. Alone, you grow against the brambles that belong to the wall, one more of them in every garden, with three lives.

**Real edges are what they climb.** `Soil` in `js/soil.js` lays a rail along every traced outline that is long or clear enough. A vine that comes close at a slant takes hold and runs along it nearly twice as fast, round the corners of a frame and up the corner of a room. There is room for three beside each other on either side; when all are taken it has to let go. What stands out from the wall it goes round, and running into it costs only a moment. Climbing also fills a vine with sap, and with that it can let go of the wall for a third of a second and cross anything. Others can go through under the arch.

**The brambles play by the same rules.** Every tenth of a second or so each of them grows a dozen vines in its head, one for each way it could steer, with the very code that moves real ones, and takes the way after which most of the wall is still open. How far it looks ahead and how often is what gets better from garden to garden.

**The plants.** Eight flowers and their leaves were modelled petal by petal in `vines/make/plants.py`, from the bud to the open flower, and drawn once with the way every point of them faces, so that they can be lit on the wall. All that grows is drawn into a picture of its own; blurred, the same picture is the light it throws on the relief and the real edges.

| File | Job |
| --- | --- |
| `vines/garden.js` | How a vine grows, holds on, leaps and withers; rounds; how a bramble makes up its mind |
| `vines/plants.js`, `vines/make/` | The eight plants and the bramble, and how their pictures are made |
| `vines/view.js` | Two lit strands wound round each other, leaves, flowers, what falls and where it lands, the light on the wall |
| `vines/play.js`, `vines/sound.js` | Who grows which and with what in their hands; a harp string for every hold, a kalimba that ticks along while a vine climbs, leaves and twigs |
| `join/vine.js` | A thumb stick wherever the thumb comes down |

### Prism

A lamp stands on a real ledge, and crystals hang from the edges. One ray of light has to wake all of them at once. Some of the real edges are silver and send the light on, what stands out from the wall stops it, small mirrors can be turned, and a prism takes white light apart: a red, a green and a blue crystal each want their own color. No clock, no score, nothing to lose.

**The way of the light comes first.** `prism/light.js` lets a ray go from a real ledge and leads it over the wall, from one straight real edge to the next, and then hangs the crystals where it went. So every puzzle can be solved. It keeps a puzzle only if the light still arrives when a hand is not quite steady and if turning the lamp once round doesn't solve it too often, begins it dark, and takes the best of some sixty: crystals far apart, on threads from real edges, and harder ones not to be had by turning one thing after the other. A few silver edges are there that nobody needs. That takes a tenth of a second, spread over the frames of the puzzle before.

**The flecks are real.** `prism/make/caustics.c` sends light through the same cut of glass that hangs on the wall, 19 faces, a little more bent for blue than for red, and writes down where it lands, for sixteen ways the crystal can hang. On the wall the crystals themselves are traced in the same way, a few bounces for each color.

| File | Job |
| --- | --- |
| `prism/light.js` | Straight edges, where light goes, making puzzles, turning things with some help for the hand, the hint |
| `prism/view.js` | Rays, silver, crystals, lamp and prism, the flecks on the relief, the colors that run along every real edge at the end |
| `prism/play.js`, `prism/sound.js` | Hands, puzzles in a row and how far you got on this wall; every crystal that is awake hums a note of the chord on the rim of a glass |
| `prism/make/` | The traced flecks |

### Downhill

A marble race down the wall, one to eight players, one phone each. Tilt to roll, tap to hop, tap again in the air to slam: that throws everybody near about, and breaks the thin glass, under which there is a short cut. Bells stand in the way, golden bars push. At the bottom a lift takes everybody up again for the next lap; in a room with a corner it runs up the corner. There is a new course after every race, and ten points win the cup. Alone, one races the wall's own marbles.

**Real edges are the track.** `downhill/track.js` takes every ledge, roof, handrail and sofa back on the wall, whatever its slope, and lays some hundreds of ways down from one to the next, with bars of light and half-pipe turns in between, and round the rims of things that stand in the way. The best have the most of the real wall in them and make use of all of it. Then each is rolled down once by a marble with nobody at its hand, and where the way forks at a corner two are picked that take the same time. At last marbles rain on it from everywhere, and a ledge on which one of them comes to rest is taken out. That is worked out during the race before, a few thousandths of a second at a time.

**The marbles** are solid balls with grip and spin, 240 small steps a second, and tilting the phone tilts gravity, for one's own marble only. Whoever is behind rolls a little more easily.

**The course is a marimba.** Every bar has a note of the chord the score is playing, high ones high up on the wall, and lights up in the color of whoever rolls over it. On a real edge one hears the rolling itself.

| File | Job |
| --- | --- |
| `downhill/track.js` | Real ledges, ways down between them, turns, loops round real things, the gutter and the lift |
| `downhill/race.js` | Touching, rolling, hopping, slamming; laps, places and points; the wall's own marbles; choosing a course |
| `downhill/view.js`, `downhill/marbles.js` | Bars, half pipes, the lift, bells, and glass marbles one can look through |
| `downhill/play.js`, `downhill/sound.js` | Hands, what comes next, what the phones hear; marimba, kalimba, glass, and something that really rolled |
| `join/tilt.js` | The phone as a tray with a marble on it |

### Low Tide

Fishing at night in front of the furniture, the calm one, for one to six players with a phone each, a mouse, a controller or the keyboard. The water stands high at first and sinks all evening, about four minutes, and the real shelves come out of it one after the other, dripping. Whoever is brought up hangs as a paper lantern from a real ledge, with its shadow going round in it. At the end the water is gone, and nothing else lights the wall.

**The wall is the sea floor.** Things and ledges are solid: a lure comes to rest on a shelf, a line bends round a clock, the water line laps at whatever stands in it, and weed grows on real tops, and hangs down from them once they are dry. The light of the surface comes down in moving nets and stops at every real shelf, so it is dark underneath. That is where the eel has its door.

**Twelve animals**, each at home somewhere else on this wall, each with a taste of its own: one follows a lure that sinks, one wants it to hang still, one picks up what lies on a ledge, one chases what is on its way up. Phones have a book of them. Late in the evening the Tidekeeper crosses the wall from one end of the light to the other, in and out between the real things, and everybody can hook on and pull together.

**What knocks at the lure knocks in the hand:** the motor of an Android phone or a controller, the tick of a switch on iPhones that still allow it (up to iOS 26.4), and always a low thump from the phone's own speaker.

| File | Job |
| --- | --- |
| `lowtide/sea.js` | The wall as a sea floor, where light from above gets to, the water line and its waves, boats, casting, lines that bend, fights, lanterns |
| `lowtide/life.js` | Where each kind is at home on this wall, what it makes of a lure, how it comes, tries, bites, pulls and flees; the eel's door; the Tidekeeper's way |
| `lowtide/fish.js`, `lowtide/ribbon.js`, `lowtide/zoo.js` | The animals. Each is a few bending ribbons and lamps worked out from how it is turned and how fast it goes; nothing is a picture |
| `lowtide/view.js` | Light nets, shafts, weed, plankton, boats, lanterns |
| `lowtide/book.js` | Who there is, and what they like: the sea, the wall and the phones read the same list |
| `lowtide/play.js`, `lowtide/sound.js` | Hands, evenings, what the phones hear; water that really lapped at a boat, and drops that fall in the chord the score is playing |
| `join/rod.js` | The phone as a fishing rod |
| `lowtide/make/page.html` | Draws the page of the book that phones show |

### Echo

Somebody lives in the clock, in the vase and in the picture frames, and they can sing. A tune goes from one of them to the next, as with hand bells, and whoever holds a baton gives it back: point at the same ones, in the same order, and press each time. What was given back goes on by itself, and one more wakes up. After six or seven tunes everybody is awake, and the wall sings the song that was made on the way. One to six players, with a phone each, the mouse, a controller or the keyboard; or in turns, where everybody repeats all of it and adds one of their own, up to twenty in a row.

**Who can sing** is whatever has room for a face: things that stand out, windows, mirrors, pictures, a panel between real edges. The face is as large as it can be there and never larger. Where too little stands on a wall, faces come out of the wall itself. The largest thing has the lowest voice and sleeps longest, so the song gets its floor last.

**The faces are reliefs**, worked out for every frame from some fifty numbers each: what bones, brows and lips somebody has, and what the voice is doing with them. A baton is a lamp, so the shadows on them move with it. Their eyes jump the way eyes do, and they go to whoever sings. That is also the hint: whoever hesitates should watch where everybody else is looking.

**The rings are sound.** Every voice sends out waves in its own color, the higher the voice the closer together, and a wave equation runs them over the wall: slower inside of things, thrown back where one ends, through each other everywhere else.

**The tunes** fall on the first two of four chords and the answer on the other two, so repeating a tune finishes the phrase. Each is chosen from some four hundred: it has to lie well for a hand that must get from one real thing to the next (Fitts's law says how long that takes), to fall between what is being sung already, and to have a shape one can keep in mind. The wall runs on the loudspeaker's clock.

| File | Job |
| --- | --- |
| `echo/cast.js` | Who can sing on this wall, how large the face is, and the outline of the thing it lives in |
| `echo/song.js` | Moods, chords for nine voices, tunes, and the round they add up to |
| `echo/choir.js` | The evening: tune, answer, who wakes when, slips, hints, taking turns, the last chord |
| `echo/face.js`, `echo/people.js` | The relief and the light on it; who the eleven of them are, and what a mouth does for a vowel |
| `echo/acting.js` | Breath, blinks, glances, feelings, and lips that are on their way to the next vowel |
| `echo/view.js` | Rings, faces, batons, beads that run round real outlines, roses that come to rest on real ledges |
| `echo/play.js`, `echo/sound.js` | Hands, what the phones hear; nine singers, the choir behind them, and people who yawn, snore and snap their fingers |
| `echo/make/page.html` | Shows the faces one by one, for drawing them |

### Fathom

What stands on the wall is a ship, held by nothing in a deep sea. Its rooms are the real things, up to seven of them, and where they don't touch, glass tubes run from one to the next. The wall stands still and the sea goes by. Three lamps have gone out at every depth: find them by the gold arrow, bring the ship close, and hold her there until they burn. At every third depth something waits that is larger than the wall.

**There is more to do than there are people.** Harpoons on up to three sides, the wheel, a bubble that shields one room at a time, and a rack of torpedoes. The crew is always four. Whoever has nobody holding a phone, a controller, the keys or the mouse plays along by itself: it decides what needs doing most, minus the way there, and it is a little slower and less exact than a person. Alone, you change from one of them to another at any time.

**The real shapes decide.** Posts are put where they can be reached and where a harpoon has open water in front of it. Shots, spit and torpedoes stop at real edges, jellyfish and eels swim round them, borers bite into them, and the kraken lays its arms round the outline of the clock or the vase and pulls. A leak opens on a real outline, water stands level in a room whatever its shape, and a full one is dark and its posts are dead until somebody has mended the leaks. Half of her full, and she goes down within half a minute.

**It is as hard as the crew is good.** The sea sends more to a ship that stays dry and less to one in trouble, on every wall and with any number of people.

| File | Job |
| --- | --- |
| `fathom/hull.js` | The wall as a ship: which things become rooms, tubes between them, where each post goes, the shortest way from anywhere to anywhere, how large a diver may be, where a leak can be reached |
| `fathom/deep.js` | The rules: the sea and its ground, divers, posts, harpoons, torpedoes, the bubble, leaks and water, lamps, depths, finds, and who comes when |
| `fathom/brood.js` | What lives down there, and the kraken |
| `fathom/mates.js` | How the crew decides and works when nobody plays them |
| `fathom/cast.js`, `fathom/folk.js` | Everybody and everything that moves, drawn from formulas and from the bending ribbons of Low Tide |
| `fathom/sea.js`, `fathom/view.js` | The ground that goes by, glass and water in the rooms, light on the real wall, words |
| `fathom/hands.js`, `fathom/play.js` | Phones, controllers, keys and mouse; what the phones hear |
| `fathom/sound.js` | A hull that groans, water that came in through something, and harpoons that play along the chord of the score |
| `join/crew.js` | The phone as a plan of the ship |

`js/things.js` finds the closed shapes on a wall that stand out and can be gone round, and `js/soil.js` adds rails along the real edges, ledges with something to stand on, and good places to start: Swing, Vines, Prism, Downhill, Low Tide, Echo and Fathom share them. `js/tones.js` is a band of recorded instruments for the games on the wall: whatever rings takes its note from the chord the score is playing.

A game on the wall is a folder with `play.js` (a `Game` that answers to what `js/arcade.js` asks of it) and `sound.js`, and one entry in `GAMES`.

## Sanguine

Draw one line; she dances it. Whatever the line crosses, she cuts, and where the blood lands a red lily opens. When one saint falls the rest turn to look at it, so where the line ends matters as much as what it crosses: end in shadow, behind the stone, or among red lilies.

| File | Job |
| --- | --- |
| `game/terrain.js` | Reads a scan as places to stand, hide and bleed on |
| `game/rules.js` | The rules, and a solver that plays by them |
| `game/pen.js` | The line itself, used by the player and by the level writer |
| `game/compose.js` | Writes four movements for this surface |
| `game/play.js` | Turns, dancing, cameras, and the light for the wall |

Everybody is as large as the wall allows. Before anything is made, `sizeFor` stands her on every ledge at eight sizes and looks where she would stick out of the light, through the shelf above or over both ends of a narrow top; she then gets the largest size that fits nearly everywhere a small one would (a sixth of the picture's height at most, half of that at least). Ledges with no room for a body don't count as ledges, and the saints only stand where they fit whole.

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

In Chrome on a computer, "Use the controller's touchpad, light and triggers" on the title screen asks for WebHID access. In Exhibit the same offer is on the Scene card. Then a finger on the touchpad draws (and stirs the light in Exhibit, where every ledge it crosses can be felt, and moves the mix puck in Stars), the light bar follows the scene, and R2 tightens as the line gets longer and snaps when she goes. With a projector running, the game's words also appear on the wall, so nobody has to look at the laptop.

## Stars

41,487 stars in their own colors, the planets, the Moon in its phase, the Milky Way and the meteor showers of the date, all placed for a latitude, longitude and time. So are the satellites: every active one above the horizon, moving as it really moves, brighter while the Sun is on it, with the space stations named. Sources and accuracy are in [stars/README.md](stars/README.md).

### What happens up there

The sky doesn't stand still for long. By itself every few minutes, or when somebody asks (**What happens** on the Sky card, V, triangle, or the phone), one of these begins (`stars/happen.js`):

- **A figure wakes up** (`stars/wake.js`): stardust runs out of the stars of a constellation and fills the shape people have always seen there. It gets up with its real stars still in it: the Hunter's in his shoulders, belt and bow, Aldebaran in the eye of the Bull. Then it comes down onto the real wall. Orion stands on the ground, takes an arrow and shoots at a real edge. The Bull paws and charges along your longest shelf, the Lion walks out on it and roars. The Swan runs over it as if it were water, and the Eagle falls on it and turns up again. What they touch rings: a circle of light runs out over every real edge. Under Ascent each of them does it exactly when the music arrives. Tap a figure on the wall to wake it, or choose one of those above your horizon. How they are made: [stars/README.md](stars/README.md#the-figures-that-wake-up).
- **Lift off** (`stars/voyage.js`): every star has its real distance, so the ship flies out among them. The constellations come apart, one great star of the season fills the wall and rakes its light over the relief, then the whole Galaxy lies below with home marked in it, and the figures close up again on the way back. Under Ascent it reaches the star exactly when the music arrives.
- **A night goes by** (`stars/turn.js`): the clock runs on to the same hour tomorrow. The stars wheel and leave trails, the Moon goes over and its light slides across the relief, and what is bright glints as it slips behind something real. The Sun comes up from behind the longest real edge on the wall, at the widest free place on it, and a day of raking light goes over, every real thing throwing its shadow. The times are the real ones for the place. Under Ascent the Sun rises exactly when the music arrives.
- **Stars that fall** (`stars/fall.js`): every bright star above your wall comes down, away from the radiant of the shower that is falling tonight, or of the next one in the calendar. Each goes out in a flash and drops into the room as a glowing grain that really falls, bounces off what is really on the wall and comes to rest on it (`js/show/pit.js`), until the sky is empty and all the light lies on your shelves. On the music's arrival they rise, go round the middle of the wall together, and each returns to its own place. On a ceiling they settle along the ribs. With a sound playing they ring where they land, in its key.

### Ambit under the stars

Sam's four ambient instruments ([Orbitakt](https://github.com/samuelling/orbitakt), and Aether, Bellweathered and Leitmotif from [Ambit](https://github.com/samuelling/aether)) play whatever sky is showing (`js/scores/ambit`, drawn by `stars/lights.js`). Their synths are carried over from Swift number for number, and they keep the app's division of labour and its mix pad.

| | In the app it hears | Here it hears | On the sky |
| --- | --- | --- | --- |
| **Orbitakt**, rhythm | the satellites over the phone | the satellites over you, with its own rhythm model | a beam goes round, and each satellite it strikes flashes |
| **Aether**, tempo and chords | nearby Bluetooth devices | the stars, since a web page can't hear Bluetooth: brightness for signal strength, twinkle for wobble | the star that is singing swells |
| **Bellweathered**, key | the weather, Sun and Moon | the same, for the night on show | seven bells are seven constellations, which light as they ring |
| **Leitmotif**, melody | the names a phone looks up | the names of satellites climbing overhead; Starlink is only whispered | the name appears by its satellite |

Two choices are made here that the app leaves to you. The weather picks the scale (clear nights are lydian, overcast dorian, rain minor, fog whole-tone) and the Moon's age picks the root, one step round the circle of fifths every two and a half days. Far from today no satellites are known, so stars take the drums and the names.

## Music chooses the light

Under Sound, "Goes with the music" gives every piece visuals of its own. Pick a scene by hand and it is yours again; stop the music and what was on the wall before comes back. The colors can follow the key even if the scene is yours.

- **Tone to color** (`js/tonal.js`, `js/tint.js`). The pieces written for FlowScape say which notes stand under them. Anything else (the other instruments, a song, a tab, the room) is listened to: the peaks of its spectrum are folded into one octave and held against how well listeners say each note sits in each key (Krumhansl and Kessler 1982). Keys go round the circle of fifths and the colors go round with them, in Scriabin's order: C red, G orange, D gold, A green, E sea green, B blue, and on through violet. Minor keys stand where the major with the same notes stands, only deeper and cooler. What is bright moves with each chord, further round the wheel the further the chord is from home; what is dark stays with the key and leans to blue, as shadows do.
- **Scenes by lot** (`js/pairing.js`). Every scene has four numbers for how it feels: how much goes on in it, how grown it is rather than built, how airy it is, how much of the wall it fills. The music has the same four, from the page it is playing or from its sound. The closer they lie, the better a scene's odds; some go with a piece more than others, and what has just been on the wall has to wait. "Surprise" decides how much the odds are allowed to spread.
- **When it changes.** A piece that says where it is gets something quiet while it drifts, something that joins in as it stirs, and one of the big scenes on the way up, in time to break loose when it arrives. A new journey is dealt new cards. With anything else, the next scene is drawn on a beat when the music has changed its nature, or after a minute or two.
- A piece that has a scene of its own keeps it all the way through, and now and then another one joins it.
- **Palettes** (`js/palettes.js`). Look has 96 of them in seven drawers, and one that you mix yourself from five pots. Mixed, One color (greyscale, silver print, cyanotype, the green and the amber of old screens, a darkroom), Two colors (teal and orange, black and white with only red left, ...), Loud, Quiet, By music and Holidays. The one-color and two-color ones are printing inks: the finished picture is printed again in them at the very end, so they hold for every scene, layer and photograph on the wall.
- **By music.** Thirty-three kinds of music, each in the colors people give it. Two studies asked them: [Whiteford, Schloss, Helwig and Palmer (2018)](https://doi.org/10.1177/2041669518808535) played pieces of 34 genres and had listeners pick the colors that went best with each, and [Holm, Aaltonen and Siirtola (2009)](https://doi.org/10.1080/09298210902940094) had people from nine countries match colors with the names of genres. (Pop is pink, blues is a dark blue that leans to green, metal is the darkest, salsa the most vivid, Irish tunes the greenest.) Where they had nothing to say, a palette goes by what the music has worn: the two inks of 1950s jazz sleeves, the black and white checks of 2 Tone, the smiley of acid house, the red, gold and green of reggae, the four colors of an old PC in synthwave, the black and white test patterns with one accent that IDM is played in front of. The second study also found that no list of this kind fits every country, so take them as a place to start. While one of FlowScape's own pieces plays, "The style" under Look gives it the palette of its kind.
- **Holidays.** Twenty, and birthdays, in the colors they are kept in: the purple, green and gold that [Rex](https://www.rexorganization.com/Tradition) gave Mardi Gras in 1872, marigolds and cut paper for the Day of the Dead, red for luck and gold for wealth at the Lunar New Year, black, red and green for Kwanzaa. The one that is on or comes next always stands first; the ones that go by the Moon are looked up in the browser's own calendars.

Scenes made together with a piece read its page (`js/show/reader.js`): which part it is in, every note as it sounds and who plays it, and the ones that are about to sound, so that whatever has to land on a note can set off in time. With any other music they go by what they hear.

| Piece | Its scene | What it does |
| --- | --- | --- |
| Ascent | Ascent (`js/dawn.js`) | Every note draws a little more of the wall. It climbs, closes to one point of light, and opens |
| Slow Weather | Weather (`js/show/weather.js`) | The same eight kinds of weather, on your wall. First light comes up behind the longest ledge and throws the shadows of your things into the haze; mist lies on the ledges and runs over their edges; rain lands on the real tops and splashes; the ledge is a shore with open water below it and light playing on the wall above; snow settles; in the evening lanterns go up; wind goes round whatever stands out; in the thaw it drips and flowers. Every voice is a lamp that lights the real relief for as long as it sings, and every note of the piano leaves something that belongs to the weather: a glint, a drop, a ring on the water, a crystal, a lantern, a flower |
| Daybreak | First light (`js/show/dawn.js`) | The music is behind a door: light creeps out round everything that really stands on your wall, and moves behind it with the tune. Then people walk out on your ledges and dance (`js/show/dancer.js`: eleven moves, worked out from the beat, nothing recorded), a mirror ball is let down and its spots slide over the real relief and round the corner of the room. Every chord is a fan of beams, cut by whatever is in their way. With the snare everybody goes down, it is dark for one breath, and then the sun comes up behind your own skyline. When it is over they sit on the edge with their legs hanging down |
| Understory | Foxfire (`js/show/foxfire.js`) | The forest floor at night. A mushroom stands on your ledges for every tongue of the two thumb pianos and lights up when it is plucked, so the tune can be seen running from one player to the other. Ferns unroll for the marimba, bells under the shelves ring with the balafon, the bass runs along the real edges as light in the threads under the ground, drums shake dust from the caps, and whoever has breath is a moth. What stands in the room stands in front of it all |
| Chaconne | Loom (`js/show/loom.js`) | Everybody in the orchestra draws a line across the wall, as high as the note and as strong as the bow, leaning toward the next note before it comes. The lines pass behind what really stands there and light its relief as they go by. Behind them stand eight columns, one for each bar of the ground, and each lights up in the color of its chord when its bar comes round, so the thing that repeats can be seen repeating. With every variation the web is let go and a new one begun; when everybody plays, the columns grow arches |
| Low Voltage | Patch bay (`js/show/patch.js`) | Sockets sit on your real edges. For every voice a cable flies in and plugs itself in on the click you hear; if a real ledge is in its way, it lies on it. Each note runs down its cable as light, lands when it sounds and goes on along the outline it is plugged into, and the shape inside answers: a scope, a dial, a ladder of lamps, ripples. When the clock is stopped the echo chases itself round in the dark. At the end the cables come out and fall |
| Snowed In | Frost (`js/show/frost.js`) | Every note of the celesta wakes a fern of ice, which grows out of a real edge, bends, and stops where it meets the next edge or another fern. Each of its thousands of strokes is a crystal that lies its own way, so it only flashes when a lamp stands right. Strings of bulbs hang from the head of one thing to the head of the next and lie on whatever they touch; the tune runs along them, low notes left and high notes right, and every bulb lights the real relief behind it. The shapes on the wall are windows with somebody at home, and the one that lies deepest has the fire. People skate on the ledges, couples turning once to the bar. When everything stops one bulb is left; when everybody plays the light runs outward from it, and northern lights come up behind it all. At the end the ice melts back and somebody goes home along the longest ledge with a lantern, a step for every step you hear |
| Midnight | Fireworks (`js/show/fireworks.js`) | A clock hangs on something round, if there is something round; its hands run up to twelve while the music does. People stand about on your ledges with a glass, bubbles rise, are held up under the ledges and slip round their ends, and a ball of mirrors throws its spots over the real relief. The last ten seconds stand on the wall in light bulbs, one number a second. The rockets are written into the music: each leaves the top of one of your real things a second early, so that it bursts behind it on the beat, lights the smoke, and draws the edges of everything that stands in front in its own color. At nought the new year is written in sparks, and paper comes down and stays on the ledges |
| Long Shadow | Shadow play (`js/show/shadows.js`) | One lamp hangs from a cord and swings, a real pendulum pushed in time, and everything that really stands out on your wall throws the shadow it would throw: long when the lamp is low, short when it is high. Between the lamp and the wall hangs a machine of cut metal: blades in a hoop, slats, rings, a punched plate, a circle and a bar. Its shadows turn, and with every stroke of the snare they stand some other way. For a few bars at a time there are shadows of people too, though nobody is there. A car draws its windows across the wall, a small red light answers the numbers, and when everything stops a match throws the longest shadows of all. Then there are three lamps, red, green and blue, and every shadow falls apart into colors. |
| Daybreak | Main stage (`js/show/rig.js`) | A stage hung on the wall, worked from a list of cues, four bars each, two colors at a time. Every real edge is a string of LEDs; moving lights stand on the ledges, pass behind what stands out and land on it; lasers sit in pairs where a fan has the most air in front of it, and each line stops at the first real thing in its way (where two walls meet, a pair sits back to back in the fold and throws one fan along each); lines that sweep the wall jump over whatever stands out by as much as it stands out; and the bare wall between things is a screen of dots, with bars standing on the ledges. Each kind of light is also there by itself: Beams, Lasers, LED edges, Dot screen, Scanner, Smoke jets. On some trips Daybreak has First light instead. |
| Any | Far out (`js/show/voyage.js`) | The wall is a window and you are flying. Four thousand stars each have a place of their own in the room beyond the wall, worked out from where the camera stood, so they stay right round a corner. They bend round what really stands out, which stays dark in front of them; the ones that come close light it as they pass, one for a note of the tune. Quiet music drifts, with a planet coming up behind the longest ledge; a climb stretches the stars into lines, each beat gives a push, and when the music breaks open it jumps and comes out somewhere else: at a world with rings, over a galaxy, in the threads of a dead star. Music that never breaks open never jumps. Under Sound, "Always fly through space behind it" lays it behind whatever the music chooses; without that it joins some trips by chance, more often in the big pieces. Star stream, Veils, Planetrise and Galaxy are there by themselves. |
| Pinhole | One point (`js/show/pinhole.js`) | A single point of light sits in one place on your wall and never leaves it. Each time the note sounds, a ring goes out from it, over the wall and over your things, and whatever stands out bends it, because over that it has further to go. Struck, the rings are made of dots, thousands of them, each at its own place on its own circle, laid out in the room and not on the picture, so in a corner they stand on both walls. The dots gather into spirals, flowers and tunnels, the real things take the other color, and bars of light break on them. Before it opens, everything goes back into the point; then it is dark for a moment. Where the drums stand still, the point is the hole of a pinhole camera, and your own things hang on the wall upside down |
| Error Bars | Square by square (`js/show/measure.js`) | Your wall is measured in squares. It begins with eight large ones, and whichever says least well what is really there is cut into four, over and over, so the bare wall keeps its large squares and along every real edge they get small: a drawing of your room that nobody drew. In the quiet parts a ruler of light lies across your things and bends over them, and a long note measures one of them from edge to edge, give or take, until it is sure. When the drums come in, each gets the squares of its own size as blocks that jump out of the wall, big ones for the big drum, striped ones for the snare, and the small dry sounds run along your real edges. Where the drums stumble, one square is cut to pieces and mended. The tune is the soft light behind it all, coming out through the cracks |
| Escape Velocity | Room after room (`js/show/flight.js`) | Your own room flies at you out of the distance, drawn in lines, again and again, and every time it lands exactly on itself, on the beat. Everything that has an edge here is a gate there, one behind another; in a corner it is a corridor with that corner in it, because the copies are taken from the room and not from the picture. Lines run from the real corners of your things to the point where it all comes from, and the tune runs along them. When the drums are taken away the gates are left behind and there is only a sun ahead. A dark disc slides over it; when it is covered everything holds its breath, and you see the fire round its rim behind your things. Then you go through it. At the end the last gate lands on your room and stays there |
| Sunday on the Moon | Low gravity (`js/show/sunday.js`) | Broad bands of color run along your wall the way they were painted on walls in 1972, and where one of your things stands in the way they part, go round it and close again behind it. A sofa is a river bank to them, a clock is a stone in the river, and in a corner they go over the picture, down into the corner and up over the door. What they go round they paint as they pass. The lines come from your scan: every thing gets a field around it, like the field of a warm stone, and a band is a line of equal value in it, so it can come as close as it likes and never cuts through. Each band belongs to one of the players, the bass sends a wave down all of them, and the tune is written on them in white dots, as if they were a staff. Then a large soft moon comes up behind your things. Dust hops off the real ledges and takes its time to come down |
| Night Shift | Orders (`js/show/sequins.js`) | The wall is sewn all over with large sequins, black on one side and shiny on the other, and they turn the way the voice in the music tells them: up, down, left, right, off, on, stop, go. What it orders stands on the wall in the signs of a tape machine, as high as the wall, and arrows keep marching the way they point. A real thing that stands in a sign shows in another color, cut out along its real edge. Between the orders the shiny side grows out of the edges of your things in rings, as far as the filter in the music is open, and closes again with it. The tune is written in blocks from left to right, fast hands draw a zigzag, the big drum sends a ripple through all of it. Near the end small tin boxes stand on your real ledges, unfold, and are robots (`js/show/robots.js`), who dance the same steps and obey the same orders. Brush over it with your hand, the mouse or the phone and the sequins turn there, too |
| Hot Work | White heat (`js/show/heat.js`) | A smithy at night with loudspeakers in it. Smoke drifts across the wall and really flows round your things: it is a small simulation of air, and what stands on your wall stands in it (`js/show/smoke.js`). Two lamps cut wedges out of the smoke, and your things throw the shadows they really would, short or long, as far as each one stands out. A point as hot as a cutting torch runs along the real edges (`js/show/edges.js` finds them in the scan), and behind it the edge glows white, then orange, then dark red, and goes out. Sparks fall from it and hop off your ledges. The small line in the music bends the wind, so the threads of smoke draw it note for note. Then the machines are switched off, only what is still hot can be seen, and somebody strikes a match on one of your ledges and holds it to the gas |
| Stoop | Night block (`js/show/block.js`) | Every real ledge is a street at night, with houses standing on it behind whatever really stands there. A note of the record lights a window, higher notes on higher floors; the kick makes the houses hop. The moon is the record: it takes the place of something round on the wall, and its arm moves in as the record plays. The train, the cars and the horn's tune, which drifts over the roofs like smoke, all go round with it, so a scratch pushes the whole street back and forth and "Flip the record" stops it |

## Music

**Ascent** was written for FlowScape (`js/scores/ascent`). It moves in long journeys: wide synth pads drift, something stirs, an arpeggio climbs, everything holds its breath, and it arrives in a major key. `compose.js` writes it a beat at a time from a seed: chord paths chosen by how far the new key lies above the old one, voicings found by searching for the smoothest way from the last chord, a bass that is often silent, and drums that are rare. `dsp.js` is the instrument, all synthesized: pads, a formant choir, plucks, glass bells, bass, a lead, a modelled drum and cymbal, and a feedback-network reverb that can fold in its own octave. The light (`js/dawn.js`) doesn't guess from the sound. It reads the same page, so each note lands on the wall as it is heard, high notes high up. Under the stars, they go out one by one as the music holds its breath, and more come back than were there. "Climb now", the C key or △ on a controller sends it up at the next beat.

More pieces are being written for the wall. Each is a folder with a `compose.js`, which writes it a beat at a time from a seed, and all of them are played by one instrument, the studio.

- **Slow Weather** (`js/scores/slow`): loops of tape, each with one phrase on it and none as long as another, so what they say to one another is never said twice. A soft grand piano at half speed, voices that hold one note each, a Rhodes in a long echo, bowed metal and glass, and real weather outside. Every few minutes the weather changes to one that shares most of its notes.
- **Understory** (`js/scores/under`): two thumb pianos that fall into each other's gaps, and a forest of wood, skin, seeds and breath that grows up around them. Twelve pulses to a phrase, which the beat counts in threes and the harmony in fours, as thumb pianos in Zimbabwe have always gone round. The marimba's pattern starts with three notes and is filled in one at a time; drops of water fall when they like, but always on a note. Every player leans a little ahead of the beat or behind it, and how hard they strike says how bright it is.
- **Daybreak** (`js/scores/day`): house music with a drop. A tune is heard through a closed door, a groove finds it, it climbs with everything low taken away, holds its breath for a bar, and then all of it is there at once. Each tune is the best of a few hundred: it has to sit well on four chords, move mostly by step, and have one place where it is highest. The machines are worked out from sines and noise (`studio/drums.js`); the cymbals, hands, piano and singers are recorded. "Build it up" starts the climb at the next bar.
- **Chaconne** (`js/scores/ground`): eight bars in the bass that come round again and again, over one of five old grounds (the lament, the chromatic lament, a circle of fifths, the folia, a rising one), and over them a tune written on the spot. Then its variations: somebody alone, broken chords, question and answer, walking, dotted, running, a long held breath, and the same tune in major, sung by everybody. The voices are led by the old rules: what is out of place goes down a step, the leading tone goes up, and no two of them walk side by side a fifth or an octave apart. Every trip has its own key, ground, tune and soloists, and ends on the chord that opens the next one.
- **Low Voltage** (`js/scores/volt`): a case of modules and a handful of cables. Shift registers remember a few numbers and now and then change one, pulses are spread as evenly over the bar as they will go, and slow voltages wander and open things. A patch starts with one voice and an echo, more is plugged in, the clock is stopped by hand and the echo runs away, and when it starts again nothing changes any more: it has found its groove. No recordings: one oscillator bends another and is folded back on itself, wires are plucked with noise, and what has just been played is taken apart into grains.
- **Snowed In** (`js/scores/snow`): a fire inside, wind outside, and a calendar. Behind each door is one little tune: a waltz, a sleigh ride, a cradle song, a carol, or bells over a falling bass. The words of music it is written in are a hundred and thirty years old: a chord borrowed from minor, a bass that slides down by half steps, a dominant on every shelf. A celesta finds the tune, a wind instrument takes it up, the strings dance to it, everything stops for one high note, and then the whole orchestra has it a key higher, with a horn that has something slower to say. From December to the sixth of January one in two is a tune everybody knows, all of them older than anybody alive: Silent Night, O Tannenbaum, Jingle Bells, Greensleeves, Good King Wenceslas, Deck the Halls, and the four notes of the Shchedryk. `studio/tune.js` writes the others: of many it keeps the one that sits best on its chords, moves mostly by step, answers itself and has one highest place.
- **Midnight** (`js/scores/midnight`): disco house, played by hands: a finger bass, two guitars damped with the palm, an electric piano, congas, strings and brass. It goes at a hundred and twenty beats to the minute, so every other beat is one second by the clock and the countdown is counted in real seconds, by thirty-odd people a side. Every trip is midnight in the next place round the world. After the big tune everybody plays Auld Lang Syne over the groove, and then a trumpet plays it again with its mute in. On December 31 it reads the real clock: in the last minutes of the year it stretches or shortens the way there so that nought falls on midnight, and earlier that day on every full hour, when it is midnight somewhere. "Count it down" starts the last ten seconds at once.
- **Long Shadow** (`js/scores/shadow`): breakbeats, dark and wide. It writes a record that never was, four bars of an old piano over an organ and a cello, and a bar for a drummer with big loose drums. That bar is cut into eighths and put back in another order, so it is always the same drummer and never the same bar. Between the drums two people read out numbers, the way shortwave stations do; a car goes by; a train passes a long way off. Everything stops for a match, and in the middle of what comes after it the drummer has the wall to himself. "Move the needle" goes on to the next part.
- **Pinhole** (`js/scores/pinhole`): organic techno, out of one note. The note is the same all evening, and every round gives it another meaning, because other chords are put under it. It is struck, then struck faster and faster, until there are as many blows in a second as the note has waves and the blows are the note. Then a big soft drum, a bass that is a little out of tune with itself, choir and strings, and a kit made of things: gravel for shakers, scissors for hats, a ratchet, ice and breaking wood for the snare. Halfway a piano is left alone with the note. "Strike it" goes on to the next part.
- **Error Bars** (`js/scores/error`): IDM. A slow, plain tune, written like a song, a phrase that goes up and comes home and a second one that stays up there asking, on an electric piano from 1987. Under it goes a kit that thinks four times as fast. Two bars of it make sense and are kept, and at the end of every second, fourth and eighth bar something is done to them: rolled, zoomed, dropped like a ball, said twice, left out, or played on what lies on a desk instead, a stopwatch, a typewriter, chalk, an adding machine, a ruler, a tape measure that snaps back on the beat. In the climb it counts in beats, then in halves, quarters and eighths of a beat; then it carries the one, the same chord again and again, each time half as long. In the middle the drums fall silent and the tune is alone with the clock. "Measure again" goes on to the next part.
- **Escape Velocity** (`js/scores/escape`): trance. There is one theme, eight bars long, with an answer that goes higher, and everything waits for it. A few dozen are written for every round and the one that is best to sing is kept. First only its four chords are there, far away, and a string of plucked notes that somebody slowly opens a window on. Then the drums are taken away and it is heard for the first time, plain, on a piano; a string section takes it over, a choir stands behind it. It is wound up, beats, halves, quarters, eighths, everything stops for a bar, and it comes back struck six times to the bar over a rolling bass. "Burn" goes on to the next part.
- **Sunday on the Moon** (`js/scores/sunday`): soft, French and in no hurry. A Wurlitzer, a drummer who hits everything as if somebody were asleep next door, and a bass with old flat strings that is really the singer: two bars that walk, over two chords or four that lean on one another. Then something large comes up behind it, a string machine and an old synthesizer that slides from note to note. For one bar the tape slows down under everybody. Then it is wide open, and somebody sings two words through a machine, up, up, and wow; after that the synthesizer takes the tune, then only the bass walks on, then everybody. The words are recordings of a person, sent through a vocoder of twenty-odd bands that takes the voice's mouth and the synthesizer's notes. "Jump" goes on to the next part.
- **Night Shift** (`js/scores/shift`): French house. There are two bars of disco on a tape, a bass, a bright guitar, violins and brass, and nothing about them is a loop: they are played anew every time, by recordings of people. But they all go through one strip of the desk, one filter, one phaser and one sampler, so it sounds like a record in the hands of a machine: the filter opens over half a minute, the tape is cut into pieces that come back in another order, and the drum pushes everything aside. A voice that knows eleven words gives orders, and the desk obeys: at left the music goes left, at down only the bottom of it is left, at stop it stops. Then the same voice is given a tune, and sings what the tune does: up, up, down, on. Two fast hands take over after the filter has closed and opened once more. "Overtime" goes on to the next part.
- **Hot Work** (`js/scores/hot`): techno, 130 beats a minute and a little more. The big drum is made in the studio, and nearly everything else was recorded in one forge by one person: a power hammer, two anvils, air hammers, chains, hoses that hiss, ratchets. Nothing is a loop. A drill with a steady note is the bass, and another one sings. Techno goes a long way on very little, so most of the time only one thing changes at once, and one small line of notes opens and closes for minutes. Then the grinder is switched off and runs down, it is dark, somebody strikes a match, and the gas catches. After that the pieces come in another order every time: the whole room, or only the smith with no drum under him, or the drill by itself, or all of it with a tune on the anvils. "Turn up the gas" goes on to the next part.
- **Stoop** (`js/scores/stoop`): hip hop. For every beat it first writes the record: eight bars of a slow soul tune that never was, for electric piano, an old upright, strings, harp or vibraphone. Then it cuts that up the way a sampler does, notes chopped off mid-ring, puts recorded drums and an upright bass under it, late in the right places, and lets a muted trumpet or a saxophone blow over the top. "Flip the record" stops it by hand and puts the next one on.

The studio (`js/scores/studio`):

| File | Job |
| --- | --- |
| `core.js` | The instrument, in an audio worklet: a desk of strips, a player for recordings, a synthesizer, a wavefolder behind a low pass gate, plucked wires, clouds of grains, a mist made of what was just played, a string ensemble, a tape echo, a large room and a small one, a limiter. It runs in Node too, so a piece can be played through and measured without a browser |
| `drums.js` | A drum machine: kick, claps, a snare to build up with, and a boom, worked out once before a piece starts |
| `page.js` | What every composer has in common: repeatable chance, a clock that may breathe, chords and voice leading, and where in its journey the music is |
| `score.js` | Runs the page two seconds ahead of the sound and tells the light about every note at the moment it is heard |

Six engines from Sam's other apps play in all three modes (`js/scores`), and Ambit plays in Stars. There the music box is pinned with the bright stars overhead.

## Credits

- Recorded instruments: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) and [Versilian Community Sample Library](https://github.com/sgossner/VCSL), both CC0.
- Recorded foley: the [FilmCow Royalty Free Sound Effects Library](https://filmcow.itch.io/filmcow-sfx), and VSCO 2 CE. Leaves, twigs and a creaking tree in Vines: elliotlp, Montacue, DSOADigital, Hjkloom11, Kinoton, SierraHWills, Glitchedtones, Adam_N, blukotek and Department64, and what rolls in Downhill: domestophonics. Water, a boat, drops, bubbles and the reel in Low Tide: pflanigan, vnss, kretopi, ssierra1202, giddster, EpicWizard, swordofkings128, Infernus2 and Samulis. The hull, the harpoons and everything that breaks, leaks and roars in Fathom: Anthousai, PureAudioNinja, SwampCommand, Zajo, batchku, celadon_noise, chripei, ecfike, epicdude959, j_p_higgins, ldezem, monotraum, morganpurkis, penetrermind, totalcult and waxsocks. All on [Freesound](https://freesound.org), by way of [FSD50K](https://zenodo.org/record/4060432), all CC0.
- The singers in Echo, and the choir behind them: [VocalSet](https://doi.org/10.5281/zenodo.1193957) by Julia Wilkins, Prem Seetharaman, Alison Wahl and Bryan Pardo ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), twenty professional singers, cut into single notes, moved by up to a few semitones and made longer or shorter. Yawns, snores, breaths, giggles, snaps, claps, a foot and the applause: SoundsForHim, JuanD20, sameerjain901, trullilulli, mattyharm, nikki bass, iokera, esperar, nitsuga94, inseedee, Reitanna, lemigoga, FunWithSound, ecfike, ehohnke, wicdz, lafashion, Kyanite_, rhythmpeople, mendihola, Macif, monte32 and Kubuzz on Freesound, all CC0, by way of FSD50K.
- [QR Code Generator](http://www.d-project.com/) by Kazuhiko Arase (MIT), in `kessler/vendor`.
- [three.js](https://threejs.org) (MIT), [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT), and the star data credited in `stars/README.md`.
- Satellite orbits from [CelesTrak](https://celestrak.org), weather from [Open-Meteo](https://open-meteo.com) (CC BY 4.0).
- Instruments in Slow Weather: VCSL (grand piano, bowed vibraphone, wine glasses, hand chimes, organ pedals) and VSCO 2 CE (contrabass, flute), all CC0. The Rhodes, there and in Stoop, is based on [jRhodes3d](https://github.com/sfzinstruments/jlearman.jRhodes3d) by Jeffrey Learman ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)): single notes, shortened and leveled. Its weather: danialarcon0698 (rain), kijjaz (the sea), kvgarlic (crickets), Maxyspb (birds) and teadrinker (a brook) on Freesound, all CC0, by way of FSD50K. Its voices are Echo's choir.
- Instruments in Chaconne: VSCO 2 CE (violins, violas, cellos, contrabass, a solo violin, oboe, clarinet, flute, horn, harp, timpani) and VCSL (grand piano), all CC0.
- Instruments in Understory: VCSL (thumb pianos, marimba, balafon, log drum, frame drums, congas, darbuka, shakers, claves, ocarina, didgeridoo), VSCO 2 CE (harp, flute) and D. Smolken's double bass, all CC0. Its leaves, twigs and drops are those of Vines and Low Tide, its birds and its brook those of Slow Weather.
- Instruments in Daybreak: Virtuosity Drums (cymbals), VCSL (grand piano, shakers, tambourines, congas), all CC0; claps by the people credited for Echo; and single notes of three singers from VocalSet (CC BY 4.0).
- Instruments in Snowed In: VCSL (glockenspiel, tubular bells, wind chimes, triangle, wood block), and Chaconne's strings, winds, harp and timpani, all CC0. Its celesta is worked out from one recorded note by pjcohen and the knock of its real hammer; its sleigh bells are Selector's, its fire FractalStudios', its wind UrsaDaBear's and its steps in the snow Ryding's, all CC0 on Freesound, by way of FSD50K. Its choir is Echo's.
- Instruments in Midnight: D. Smolken's [Pastabass](https://github.com/sfzinstruments/karoryfer.pastabass) (recorded by spacecoyote) and [Black and Green Guitars](https://github.com/sfzinstruments/karoryfer.black-and-green-guitars), VSCO 2 CE (trumpets, trombones, strings), VCSL (tubular bells), Daybreak's piano and percussion, all CC0, and Stoop's Rhodes. The people who count are from [Speech Commands](https://arxiv.org/abs/1804.03209) by Pete Warden ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)): single words said by hundreds of volunteers, laid on top of one another; ten is EnjoyPA. Rockets, bursts and crackles: johnnyguitar01, morganpurkis, fridobeck, kingsrow, j1987 and zihengc; cheers: FoolBoyMedia, qubodup, Adam_N, Stevedrums and Vesperia94; the party: SpliceSound; clock, cork and glasses: Lynx_5969, mfearnley, TheWah and lmr9; all CC0 on Freesound, by way of FSD50K.
- Instruments in Long Shadow: [Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums) and VCSL (tubular bell), CC0, with Stoop’s drums, bass and upright piano and Chaconne’s strings. The two people who read out numbers are from [Speech Commands](https://arxiv.org/abs/1804.03209) by Pete Warden ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Matches: scalywhale and kingsrow; cars: SamuelGremaud and Donmann; boots: monte32; a door: suspensiondigital; a train: simgo; all CC0 on Freesound, by way of FSD50K.
- Instruments in Pinhole: VCSL frame drums, with Echo’s choir, Daybreak’s piano and Chaconne’s strings. Its kit of things is CC0 on Freesound, by way of FSD50K: gravel by KieranKeegan; scissors by StarTowerStudio, GallerShades and DJames619; ratchets by ldezem and Samulis; cracks, sticks and ice by payattention, Glitchedtones, worthahep88, LampEight, j_p_higgins and ecfike; shells by Anthousai; camera shutters by hmilleo, ZhorbE and TOMPARSONS; a coin by greenvwbeetle; torn paper by nickyg11p.
- Instruments in Error Bars: [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums), VCSL (a Yamaha TX81Z’s electric piano, and wine glasses) and D. Smolken’s [double bass](https://github.com/sfzinstruments/dsmolken.double-bass), all CC0, with Chaconne’s strings. What lies on the desk is CC0 on Freesound, by way of FSD50K: a stopwatch by DavidJGurney; typewriters by cabled_mess, mincedbeats and NHumphrey; a tape measure by metrostock99; an adding machine by weaveofkev; chalk by Anthousai; a ruler by payattention; a light switch by hintringer.
- Instruments in Escape Velocity: Daybreak’s piano, hats and cymbals, Echo’s choir and Chaconne’s strings. The rest is made by the synthesizer in `js/scores/studio`.
- Instruments in Sunday on the Moon: Wurlitzer EP200 by Greg Sullivan ([sfzinstruments/GregSullivan.E-Pianos](https://github.com/sfzinstruments/GregSullivan.E-Pianos), CC BY 3.0, cut and leveled); bass from Pastabass, a Squier Bass VI recorded by spacecoyote and edited by D. Smolken (CC0); archtop guitar from Karoryfer Shinyguitar by D. Smolken (CC0); drums from Big Rusty Drums by Karoryfer and Virtuosity Drums by Versilian Studios (CC0); tambourine from VCSL and flute from VSCO 2 CE by Versilian Studios (CC0). The two sung words are single recordings from Speech Commands v0.02 by Pete Warden and its contributors ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), changed by a vocoder. Strings, lead and the small blips are made by the synthesizer in `js/scores/studio`.
- Instruments in Night Shift: bass from [Growlybass](https://github.com/sfzinstruments/karoryfer.growlybass) and guitar from [Black and Green Guitars](https://github.com/sfzinstruments/karoryfer.black-and-green-guitars) by Karoryfer Lecolds; trumpet, trombone and violins from VSCO 2 CE and tenor saxophone from VCSL by Versilian Studios, all CC0; hats, congas, tambourine and hands from Daybreak. The eleven words are single recordings from Speech Commands v0.02 by Pete Warden and its contributors ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), changed by a vocoder. The drum, the clap and the lead are made in `js/scores/studio`.
- Instruments in Hot Work: a forge, recorded piece by piece by ldezem and given away on Freesound (CC0), by way of FSD50K: power hammer, anvils, air hammers, drills, grinders, chains, hoses, ratchets, belts, a match and a gas furnace. Ride, hats and cymbal are from Daybreak. The big drum, the small line and the pads are made in `js/scores/studio`.
- Instruments in Stoop: [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums), [Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums), D. Smolken's [double bass](https://github.com/sfzinstruments/dsmolken.double-bass), VCSL (upright piano, vibraphone, tenor saxophone) and VSCO 2 CE (strings, harp, flute, trumpets, trombone), all CC0, and a few notes sung in VocalSet (CC BY 4.0).
- What cuts things out: [SlimSAM](https://github.com/czg1225/SlimSAM) by Zigeng Chen, Gongfan Fang, Xinyin Ma and Xinchao Wang, after Segment Anything by Meta (both Apache 2.0), in the small version that [Xenova](https://huggingface.co/Xenova/slimsam-77-uniform) prepared for the web, run by [ONNX Runtime Web](https://onnxruntime.ai) (MIT).
- Music engines: see `js/scores/vendor/README.md`.

## How it works

1. **Light.** `projector.html` opens as a second window, goes full screen on the projector, and owns the drawing engine (`js/engine.js`).
2. **Scan.** `js/scan.js` measures the camera lag, waits for a still picture to stand really still, then shows Gray-code stripes, each followed by its inverse. Comparing the pair makes every camera pixel its own control, so auto-exposure and surface color mostly cancel. Real cameras are late, so no picture is taken on trust: frames count once they stop changing, every lit part of the view has to flip between a pattern and its inverse, and a pair that fails is shown again with a longer wait.
   **A phone as the camera:** choose "My phone" in the camera step and scan the code there. The phone runs the very same `js/scan.js` in its own browser (`join/eye.js`), so the timing is measured where the pictures are taken and no video crosses the network. It asks the computer to put up each pattern and hears back when it is up (`js/afar.js`), over a second, reliable data channel of the direct connection in `kessler/wire.js`. The finished shape comes back packed in one piece (`js/parcel.js`). It holds the picture upright by gravity, or, looking straight up, by which way the projector's picture runs, and it stays on one lens, because an iPhone's combined ones change over by themselves.
3. **Decode.** `js/decode.js` turns the stripes into a projector position for every camera pixel, drops stripe sizes the camera couldn't resolve, and inverts the map so pictures look right from where the camera stood. On a flat wall `closeUp` first cuts everything down to the part the light reaches: outlines are traced finer there, and every scene and game is laid out to fill the light instead of the camera's view.
4. **Waves.** `js/deep.js` places every camera pixel to a fraction of a projector pixel, where stripes stop at the width of a stripe. A wave of light slides across in even steps, and its phase says exactly where on a wave a pixel sits. Which wave it is comes from wider waves shown in the same breath, and only then from the stripes. That matters on a real wall: a lens that refocuses while the first stripes run shifts the picture a few pixels, and if the stripes had the last word, a column of patches would land one wave off along every wide stripe's edge, and a torn band wherever the picture is too soft for fine stripes. What is still out of line afterwards is found and put back: a patch that sits a whole number of waves from the wall around it with nothing to see along its edge, or one that some early stripe never lit. A quick scan slides one wave each way. A deep scan slides a finer one in eight steps, plus the wider ones, and lays each square of four camera pixels on the projector's grid whole, so the map breaks cleanly at an edge. Waves in red, green and blue show how the camera mixes colors, which lets "Cancel color" undo the wall's own. The first waves are shown once more at the end. If they land somewhere else, the scan looks again, and if that fails too it says that something moved.
5. **Relief.** A flat surface maps camera to projector by a homography. The best homography is fitted and whatever it can't explain is parallax, so depth comes without calibration. It is relative depth, not millimetres. After a deep scan, what is left over is measured along the line it must follow (toward the camera's own image in the projector's eye), and the slant of the main wall says which side is raised.
6. **Halo.** `findHero` picks the most central compact piece that stands proud of its surroundings. The Halo tool overrides it.
7. **Flow.** Scenes run in the camera's picture (in a corner, in the flattened one, see 15), using relief, edges and the mask.
8. **Contours.** `js/contours.js` traces the relief into lines: ledges and outlines ("curves"), and the middles of columns, rails and rims ("limbs"), found by standing on one edge and looking across the raised side for the other. `journey()` strings them into a path that crawls along curves and winds round limbs, hidden on the far side.
9. **Figures.** `js/figures.js` draws the snakes, ivy, striders, shoal and sparks that use those paths. Red, green and blue mean pearl, main color and accent. The engine adds smoke that bends along edges, and the light a figure casts on the relief. Everything else stays black.
10. **Structure.** `js/structure.js` reads the traced lines as a building: towers (pairs of uprights with something raised between them, followed down to their footing), ledges, closed forms, and a growth field whose arrival times are slowed by edges. `js/builds.js` animates them: Pillars, Overgrowth, Rosettes, Cascade, Drafting, and Opus, a piece of about 90 seconds that runs through all of them. The overgrowth patterns are in `growth()` in the engine. See `test/structure.html`.
11. **Music.** `js/ear.js` turns a microphone, file, tab or Code Red into bass, mid, high, level and beats. Every scene in Exhibit follows them, mostly shape by shape: each lantern, stone, pane and tunnel listens to one part of the sound, and beats leave the real edges and travel (`EASE` in the engine).

12. **The lie of the wall.** `js/lay.js` works out, for every point, which real edge is nearest, how far off it is and how far along that edge, and which of the shapes between the edges the point is in: a door panel, a clock face, the gap beside a vase. (Water is poured from the deepest places outward, so a gap in a traced outline doesn't let one shape run into the next.) Every wash and fractal, and several of the big scenes, are laid out in those terms, so they can't help fitting: tunnels open inside each panel (Cortex), lines and beats leave every outline (Tide lines), every outline is a string that the music shakes (Afterglow), lace is sewn along the edges (Filigree), and circles fill each shape and touch its outline (Infinite stone, packed by `js/packing.js`). `js/show/doors.js` finds what could be a door the same way: closed outlines of any form, and the largest box in every shape whose sides run along real edges, moved out onto them however they lean.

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
