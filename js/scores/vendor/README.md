Music engines from Sam's other apps, copied unchanged except where noted.

| Folder | From | Commit | Used for |
| --- | --- | --- | --- |
| mutt | github.com/samuelling/the-mutt | ac68ba6 | the composer (mixing tables replaced by empty stubs) |
| frisky | github.com/samuelling/musicbox | 9425bde | the music box: worklet, model builder, arranger |
| glasshouse | github.com/samuelling/glasshouse | 2449d3e | the glass voice; modes.json is precomputed with its shell model |
| acoustic | github.com/samuelling/acoustic | a400863 | the guitar and its strumming hand, through its MEGAjam adapter |
| orbitakt | github.com/samuelling/orbitakt | d1265d3 | the radar-sweep sequencer, its drums and plate; its satellite catalogue, orbits and rhythm model, for Stars |
| nematone | github.com/samuelling/nematone | 8dba64d | the worms and their eurorack voices |

Changes made to the copies: `orbitakt/catalog.js`, `sgp4.js` and `model.js` are modules (their first and last lines); `nematone/audio.js` can be given an AudioContext instead of making one; `acoustic/acoustic.js` decides 50 ms ahead instead of 15 and lets the browser cache its files; `mutt/mixes.js`, `mixes_studio.js` and `sound.js` are stubs.

`../ambit` is not a copy but a port, from the Swift in github.com/samuelling/aether at 48b694d (`Ambit/Aether`, `Ambit/Bell`, `Ambit/Motif`, `Ambit/LeitmotifName`, `Ambit/Core/Ensemble.swift`).
