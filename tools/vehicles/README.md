# The four detailed vehicles

These scripts model the family car, angkot, bemo and becak from scratch and write the files in `vehicles/`.
Designs, names and painted panels are our own; nothing is taken from another game or a car maker.

Needs Python with `bpy`, `numpy`, `scipy` and `scikit-image`, Node with `sharp` and `meshoptimizer`, and any bold sans-serif font
(`PLATE_FONT=/path/to/font.ttf`, or save it as `tex/plate.ttf`).

```bash
mkdir -p tex && node art.mjs tex && node atlas.mjs tex/panel.png tex/name.png ../../vehicles/becak.webp
```

```bash
for n in car angkot bemo becak; do python make.py $n && python parts.py $n; done
```

```bash
node pack.mjs out ../../vehicles car angkot bemo becak
```

`kit.py` holds the modelling tools, `driver.py` the driver, `parts.py` splits a model into moving parts, and `pack.mjs` makes the three levels of detail.
