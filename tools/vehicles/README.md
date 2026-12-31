# The seventeen detailed vehicles

These scripts model the family car, taxi, police car, ambulance, angkot, bemo, becak, motorbike, timber truck, sports car, bentor, delman, ox cart, bicycle, fishing boat (perahu ketinting), helicopter and bush plane from scratch and write the files in `vehicles/`.
Designs, names and painted panels are our own; nothing is taken from another game or a car maker.

Needs Python with `bpy`, `numpy`, `scipy` and `scikit-image`, Node with `sharp` and `meshoptimizer`, and any bold sans-serif font
(`PLATE_FONT=/path/to/font.ttf`, or save it as `tex/plate.ttf`).

```bash
mkdir -p tex && node art.mjs tex && node atlas.mjs tex/panel.png tex/name.png ../../vehicles/becak.webp
```

```bash
for n in car taxi police ambulance angkot bemo becak motor truck sport bentor delman pedati onthel perahu heli pesawat; do python make.py $n && python parts.py $n; done
```

```bash
node pack.mjs out ../../vehicles car taxi police ambulance angkot bemo becak motor truck sport bentor delman pedati onthel perahu heli pesawat
```

`sedan.py` is the saloon behind both the taxi and the police car. `beast.py` holds the horse and the ox (their legs are separate pieces, so the game can walk them) and `cart.py` the wooden wheels, turned posts and plaited bamboo. `air.py` holds what the boat and the aircraft share: bodies drawn from a few curves, wing sections, blades and lettering that follows the skin. `kit.py` holds the modelling tools, `driver.py` the driver, `parts.py` splits a model into moving parts, and `pack.mjs` makes the three levels of detail.
