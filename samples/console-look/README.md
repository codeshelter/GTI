# Console look sample

One street corner that shows how close the game could get to a modern console game in a browser. It is separate from the
game and not connected to it yet.

What gives it the look:

- **Scanned objects and walls.** Every prop, plant, wall and road surface is a photo-scan. Trees and props are thinned for the web.
- **Bounced light.** `src/bake.js` works out how light bounces around the street once, while building. `src/gi.js` reads
  it back in every material, so walls tint what is near them and corners go dark.
- **Real skies** light the scene. The sun is lifted out of the picture and becomes a light with shadows.
- **Mirror pass** for the wet road, contact shading (n8ao), glow, and film colour in `src/main.js`.

## Build

Needs Node, Python with Pillow, and about 1 GB of free space. Run in this folder:

    npm install --ignore-scripts
    npm run assets
    npm run build && npm run bake && npm run build
    npm test

The page is then in `dist/`. Serve that folder with any web server.

## Credits

- Models, materials and skies: [Poly Haven](https://polyhaven.com), all CC0. Model authors: Alexander Shulha, Amal Kumar, Benny Weimer, Ethan Place, GurJas Studios, James Ray Cock, Joe Seabuhr, Josh Dean, Jurita Burger, Kirill Sannikov, Kuutti Siitonen, Monsta3D, Pacific Penguin, PierreB3D, Rahul Chaudhary, Raunox, Rico Cilliers, Riley Queen, Rob Tuytel, SV Garip, Ulan Cabanilla, Yann Kervran and others.
- [three.js](https://threejs.org) (MIT), [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) (MIT), [n8ao](https://github.com/N8python/n8ao) (CC0).
- Shop names and signs are invented for this game and drawn in `src/paint.js`.
