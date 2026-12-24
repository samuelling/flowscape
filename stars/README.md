# Where the sky comes from

- **Stars:** HYG 4.0 by David Nash ([astronexus/HYG-Database](https://github.com/astronexus/HYG-Database), CC BY-SA 4.0): the 41,487 stars down to magnitude 8, with their colors.
- **How far away the stars are:** the distances in HYG 4.0 (mostly Hipparcos and Gaia), in `data/far.bin`, with newer values for the Pleiades, Betelgeuse and Aldebaran. **Lift off** flies through them at their real distances: the light-years it counts are true, and so is the way the constellations come apart. For 1,631 of the 41,487 no distance is known; those are put 450 to 1,300 parsecs out.
- **Milky Way:** the added-up light of 2.5 million fainter stars from AT-HYG 3.2 ([astronexus/ATHYG-Database](https://github.com/astronexus/ATHYG-Database), CC BY-SA 4.0; Tycho-2 and Gaia), shaped by the brightness outlines in d3-celestial.
- **The colors of dawn and day:** computed for FlowScape, not photographed (`make/day.c`, `make/day.py`, result in `data/day.png`): sunlight in 17 wavelengths scattered by air and haze and dimmed by ozone, for 48 heights of the Sun, following S. Hillaire, *A Scalable and Production Ready Sky and Atmosphere Rendering Technique* (2020). The Earth's own shadow and the pink band above it come out by themselves. The colors are then made richer and the day much darker than it is, because a wall should stay a wall.
- **Constellation lines, names and Milky Way outlines:** [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD 3-Clause).
- **Sun, Moon, planets, precession and refraction:** [Astronomy Engine](https://github.com/cosinekitty/astronomy) by Don Cross (MIT), in `vendor/astronomy.js`.
- **Satellites:** orbital elements for every active satellite from [CelesTrak](https://celestrak.org), moved with Orbitakt's SGP4 (`overhead-worker.js`). The page asks once in 12 hours at most, waits 12 hours after any refusal, and shares its copy with linglab.org/orbitakt. Until the first copy arrives, Orbitakt's simulated sky stands in. Satellites are only drawn within 45 days of today.
- **Meteor showers:** dates, radiants and rates follow the International Meteor Organization's working list.

`make/build.py` rebuilds `data/` from those sources. `data/stars.bin`, `data/far.bin` and `data/milkyway.jpg` are derived from CC BY-SA 4.0 data and carry the same license.

Checked against astropy on three dates, including the night of the Moon landing: stars, and the Moon and planets above the horizon, land within 0.6 arcminutes. Satellites were checked against Skyfield on 1,060 real ones above the horizon: half were within 0.001 degrees and the worst was 0.08. Which are in sunlight agreed with PyEphem for 99%.

What is not real in the night that goes by: the window turns to where the Sun will come up, the Sun is drawn nine times its size, and the clouds are invented.

What is not real in the flight: nothing can go that fast. The stars it rounds are drawn after what is known of them (color, size, companions, how flat they are), but no telescope has seen their faces that close, and the picture of the Galaxy from above is a model, not a photograph.

What is not real: faint stars and shooting stars are easier to see than outdoors, showers run about nine times their true rate, and the Moon is drawn three times its size unless the view is life size. The hills on the horizon are invented.
