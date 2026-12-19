# Custom vehicle models

No model files ship with the game; every vehicle has a built-in procedural model that is used as the fallback.
To replace one, supply a `.glb` named after its type:

`sedan` `taksi` `sport` `angkot` `polisi` `motor` `pedati` `delman` `onthel` `becak` `bemo` `bentor`

## Two ways to load

- Drag and drop `sedan.glb` (or several files) onto the game window. Lasts until the page is reloaded.
- When the game is served over http, put the files in this folder and list them in `models/manifest.json`:

```json
{ "sedan": "sedan.glb", "becak": "becak.glb" }
```

## Conventions

- +Z is forward, +Y is up. The model is centred and dropped onto the ground automatically.
  The model is scaled to the game's length for that type.
- Optional named nodes, animated by the game when present:
  - `wheel_fl`, `wheel_fr`, `wheel_rl`, `wheel_rr` — spin about their local X axis; front wheels also steer
  - `door_r` — the driver's door (right side), pivot at the hinge
  - `rider` — hidden while the player is the one riding
- A material whose name contains `paint` takes the car's colour (respray garage, traffic colours).

## Getting a template

Open the browser console in the game and run:

```js
__game.downloadModel('sedan')
```

This saves the built-in model as `sedan.glb` with all part names in place, ready to open in Blender.
