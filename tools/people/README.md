# The nineteen people

These scripts make the thirteen Indonesians and six visitors in `people/`: body, face, clothes, weights for 27 bones, six moving expressions and the painted pictures.

Bodies, skin photographs, hair and the basic clothes start from [MakeHuman](http://www.makehumancommunity.org) data, released as **CC0** (section C of its licence). Characters, proportions, colours,
batik prints, hijab, peci, caping, udeng, caps, skirt and everything the visitors wear or grow are our own. Nobody here is a real person or comes from another game.

Needs Python with `numpy`, `scipy` and `Pillow`, Node with `sharp` and `meshoptimizer`, and the MakeHuman data folder (Debian and Ubuntu: package `makehuman-data`).

```bash
MH_DATA=/usr/share/makehuman/data python tools/people/make.py all out
```

```bash
node tools/people/pack.mjs out people raka ayu budi siti yosua sri joko rahman agus putri maria wayan dewi lintang segara rimbun bara kunang besi
```

`body.py` reads and shapes the body, `art.py` paints cloth and batik, `wear.py` models hats, scarf and the visitors' parts, `make.py` holds the list of characters, and `pack.mjs` makes the three levels of detail.
The scarf in `wear.py` is a square one worn the usual Indonesian way: an inner cap (ciput), close around the face, closed under the chin, one side laid over the other, shoulders and chest covered.
