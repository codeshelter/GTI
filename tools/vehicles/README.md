# The twenty-two detailed vehicles

These scripts model the family car, taxi, police car, ambulance, angkot, bemo, becak, motorbike, timber truck, sports car, bentor, delman, ox cart, bicycle, automatic scooter, pickup, tourist bus, fire engine, sound truck, fishing boat (perahu ketinting), helicopter and bush plane from scratch and write the files in `vehicles/`.
Designs, names and painted panels are our own; nothing is taken from another game or a car maker. Size, proportions, kind of lamps and windows, paint style and stickers follow what drives on Indonesian roads, without any maker's name or badge and with our own lines in the details.

Needs Python with `bpy`, `numpy`, `scipy` and `scikit-image`, Node with `sharp` and `meshoptimizer`, and any bold sans-serif font
(`PLATE_FONT=/path/to/font.ttf`, or save it as `tex/plate.ttf`).

```bash
mkdir -p tex && node art.mjs tex && node atlas.mjs tex/panel.png tex/name.png ../../vehicles/becak.webp
```

```bash
for n in car taxi police ambulance angkot bemo becak motor matic pikap truck damkar horeg bus sport bentor delman pedati onthel perahu heli pesawat; do python make.py $n && python parts.py $n; done
```

```bash
node pack.mjs out ../../vehicles car taxi police ambulance angkot bemo becak motor matic pikap truck damkar horeg bus sport bentor delman pedati onthel perahu heli pesawat
```

`sedan.py` is the saloon behind both the taxi and the police car. `lorry.py` is the forward cab and the chassis of the timber truck, the fire engine and the sound truck. `beast.py` holds the horse and the ox (their legs are separate pieces, so the game can walk them) and `cart.py` the wooden wheels, turned posts and plaited bamboo. `air.py` holds what the boat and the aircraft share: bodies drawn from a few curves, wing sections, blades and lettering that follows the skin. `kit.py` holds the modelling tools, `driver.py` the driver, `parts.py` splits a model into moving parts, and `pack.mjs` makes the three levels of detail.

The taxi is a people carrier and no longer a saloon: the large taxi fleets retired their last saloons in 2025. Nine out of ten motorbikes sold in 2025 were automatic scooters, so most motorbikes in the game's traffic are, too. The sources are in the main README.
