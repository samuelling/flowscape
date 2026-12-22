# FlowScape

Scan a real surface with a camera and a projector, then let things made of light crawl its contours, in time with music. Live at https://linglab.org/flowscape/

No build step and no dependencies: plain ES modules and WebGL 2. Nothing leaves the browser.

## How it works

1. **Light.** `projector.html` opens as a second window, goes full screen on the projector, and owns the drawing engine (`js/engine.js`).
2. **Scan.** `js/scan.js` measures the camera lag, then shows Gray-code stripes, each followed by its inverse. Comparing the pair makes every camera pixel its own control, so auto-exposure and surface colour mostly cancel.
3. **Decode.** `js/decode.js` turns the stripes into a projector position for every camera pixel, drops stripe sizes the camera couldn't resolve, and inverts the map so pictures look right from where the camera stood.
4. **Relief.** A flat surface maps camera to projector by a homography. The best homography is fitted and whatever it can't explain is parallax, so depth comes without calibration. It is relative depth, not millimetres.
5. **Halo.** `findHero` picks the most central compact piece that stands proud of its surroundings. The Halo tool overrides it.
6. **Flow.** Scenes run in camera space, using relief, edges and the mask.

7. **Contours.** `js/contours.js` traces the relief into lines: ledges and outlines ("curves"), and the middles of columns, rails and rims ("limbs"), found by standing on one edge and looking across the raised side for the other. `journey()` strings them into a path that crawls along curves and winds round limbs, hidden on the far side.
8. **Figures.** `js/figures.js` draws the snakes, ivy, striders, shoal and sparks that use those paths. Red, green and blue mean pearl, main colour and accent. The engine adds smoke that bends along edges, and the light a figure casts on the relief. Everything else stays black.
9. **Structure.** `js/structure.js` reads the traced lines as a building: towers (pairs of uprights with something raised between them, followed down to their footing), ledges, closed forms, and a growth field whose arrival times are slowed by edges. `js/builds.js` animates them: Pillars, Overgrowth, Rosettes, Cascade, Drafting, and Opus, a piece of about 90 seconds that runs through all of them. The overgrowth patterns are in `growth()` in the engine. See `test/structure.html`.
10. **Music.** `js/ear.js` turns a microphone, file, tab or Code Red into bass, mid, high, level and beats.

11. **Fractals.** Afterglow redraws its own last frame slightly moved, like the old music visualizers, but the relief steers the movement and bends the rings. Filigree is a Julia set whose plane is pushed around by the surface normals. Infinite stone runs a solid Apollonian fractal and shows where the scanned surface cuts through it.

12. **Layers.** Any number of scenes run together, each with its own level (`layers: { sceneId: 0..1 }`), summed as light in linear space with a soft ceiling that keeps the hue.

**Code Red.** `js/codered.js` ports the music engine of https://linglab.org/codered/ and `js/codered-cams.js` is its camera collage (public Caltrans cameras, nothing recorded). Feeds are simulated except the Doomsday Clock, as in that draft.

Scenes are listed in `SCENES`; shaders are in the same file. Vespers is a 96-second cycle: stars and halo, dark, wisps descend, hover, swoop, gone.

`js/sim.js` is a pretend chapel (and shelf) with a pretend projector and camera, running the same scan code.

## Testing

Serve the folder and open `test/harness.html` (`?set=1` for the shelf). `await runScan()` in the console reports error in projector pixels against the exact answer. `fig(scene, seconds)` renders a figure scene on a made-up beat. `test/contours.html` shows the traced lines.
