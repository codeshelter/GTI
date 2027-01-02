# MuJoCo sample

A trial, not part of the game: people who fall are calculated by [MuJoCo](https://github.com/google-deepmind/mujoco) 4.2.0
(`@mujoco/mujoco`, Apache-2.0) instead of by `src/fall.js`. `compare.jpg` shows the same push with both.

`fall.js` has the same interface as `src/fall.js`, so nothing else in the game changes. A body is twelve parts with real
joint limits and muscles: hands go out and the back rounds before the ground, then the muscles let go. Ground, walls and
nearby vehicles are copied in when somebody falls.

To try it in a copy of the project: rename `src/fall.js` to `src/fall0.js`, put this `fall.js` in its place, copy
`mujoco.js` from the package into `src/` and `mujoco.wasm` next to `index.html` as `mj.wasm`. In `build.mjs` use
`format: 'esm'`, `target: 'es2022'` and `external: ['module', 'node:*', 'worker_threads']`, and make the script tag in
`src/template.html` a `type="module"`. In the page: `await loadMJ(); useMJ = true`.

Measured in Chromium on the build machine (January 2027). Times are milliseconds per picture at 60 pictures a second:

| | `src/fall.js` | MuJoCo | Rapier 0.21 |
| --- | --- | --- | --- |
| Download, compressed (gzip) | nothing | 1.8 MB | 1.2 MB |
| 5 falling people | 0.1 | 0.7 to 1.2 | 0.5 to 0.9 |
| 20 falling people | 0.4 | 3.6 | 2.3 |
| 1 person, processor slowed 4 times | 0.07 | 0.6 | not measured |
| Forearm inside the chest (within 8.5 cm of its middle line), 24 falls in the game | 34% of the time | 0.2% | not measured |
| Largest error in the length of a limb | 19% | 0% | not measured |

Starting a fall costs 3 to 11 ms, the first one about 100 ms, so a real version should prepare this beforehand.
Not tested: Safari, real phones, and the hosted page.
