# Where the sky comes from

- **Stars:** HYG 4.0 by David Nash ([astronexus/HYG-Database](https://github.com/astronexus/HYG-Database), CC BY-SA 4.0): the 41,487 stars down to magnitude 8, with their colors.
- **Milky Way:** the added-up light of 2.5 million fainter stars from AT-HYG 3.2 ([astronexus/ATHYG-Database](https://github.com/astronexus/ATHYG-Database), CC BY-SA 4.0; Tycho-2 and Gaia), shaped by the brightness outlines in d3-celestial.
- **Constellation lines, names and Milky Way outlines:** [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD 3-Clause).
- **Sun, Moon, planets, precession and refraction:** [Astronomy Engine](https://github.com/cosinekitty/astronomy) by Don Cross (MIT), in `vendor/astronomy.js`.
- **Satellites:** orbital elements for every active satellite from [CelesTrak](https://celestrak.org), moved with Orbitakt's SGP4 (`overhead-worker.js`). The page asks once in 12 hours at most, waits 12 hours after any refusal, and shares its copy with linglab.org/orbitakt. Until the first copy arrives, Orbitakt's simulated sky stands in. Satellites are only drawn within 45 days of today.
- **Meteor showers:** dates, radiants and rates follow the International Meteor Organization's working list.

`make/build.py` rebuilds `data/` from those sources. `data/stars.bin` and `data/milkyway.jpg` are derived from CC BY-SA 4.0 data and carry the same license.

Checked against astropy on three dates, including the night of the Moon landing: stars, and the Moon and planets above the horizon, land within 0.6 arcminutes. Satellites were checked against Skyfield on 1,060 real ones above the horizon: half were within 0.001 degrees and the worst was 0.08. Which are in sunlight agreed with PyEphem for 99%.

What is not real: faint stars and shooting stars are easier to see than outdoors, showers run about nine times their true rate, and the Moon is drawn three times its size unless the view is life size. The hills on the horizon are invented.
