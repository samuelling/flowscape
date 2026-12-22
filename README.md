# FlowScape

Scan a real surface with a camera and a projector, then let slow light move over it. Live at https://linglab.org/flowscape/

No build step and no dependencies: plain ES modules and WebGL 2. Nothing leaves the browser.

## How it works

1. **Light.** `projector.html` opens as a second window, goes full screen on the projector, and owns the drawing engine (`js/engine.js`).
2. **Scan.** `js/scan.js` measures the camera lag, then shows Gray-code stripes, each followed by its inverse. Comparing the pair makes every camera pixel its own control, so auto-exposure and surface colour mostly cancel.
3. **Decode.** `js/decode.js` turns the stripes into a projector position for every camera pixel, drops stripe sizes the camera couldn't resolve, and inverts the map so pictures look right from where the camera stood.
4. **Relief.** A flat surface maps camera to projector by a homography. The best homography is fitted and whatever it can't explain is parallax, so depth comes without calibration. It is relative depth, not millimetres.
5. **Halo.** `findHero` picks the most central compact piece that stands proud of its surroundings. The Halo tool overrides it.
6. **Flow.** Scenes run in camera space, using relief, edges and the mask.

Scenes are listed in `SCENES`; shaders are in the same file. Vespers is a 96-second cycle: stars and halo, dark, wisps descend, hover, swoop, gone.

`js/sim.js` is a pretend chapel (and shelf) with a pretend projector and camera, running the same scan code.

## Testing

Serve the folder and open `test/harness.html` (`?set=1` for the shelf). `await runScan()` in the console reports error in projector pixels against the exact answer.
