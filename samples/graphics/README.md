# Graphics sample

A trial of four upgrades, not part of the game yet: surface detail (PBR normal and roughness maps), glowing lights
(emissive bloom), light shafts (volumetric light) and colour grading.

- `fx.js`: the four effects, each with its own switch.
- `demo.js`: the sample page's places, times of day and buttons.
- `sample.patch`: the small changes to `src/` that connect them.

To build the sample in a copy of the project: apply the patch, copy both scripts into `src/`, then `npm run build`.
