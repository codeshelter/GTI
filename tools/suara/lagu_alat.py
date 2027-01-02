"""Bronze: the keys, kettles and the big gong of a gamelan, built from their partial tones."""
from alat import *
def bilah(f, d=2.5, hard=0.5, beat=0.0, tab=0.0, seed=0):      # a bronze key over its tube; beat: two keys slightly apart (ombak)
    n = sec(d); t = np.arange(n) / SR; y = np.zeros(n); r = np.random.default_rng(seed)
    for df in ((-beat / 2, beat / 2) if beat else (0,)):
        for m, a, q in ((1, 1, 1), (2.71, .33 * hard, .38), (5.15, .18 * hard, .2), (8.3, .09 * hard, .12), (2.0, .05, .6)):
            fr = f * m + df
            if fr < 16000: y += a * np.sin(2 * np.pi * fr * t + r.uniform(0, .6)) * np.exp(-t / (d * .32 * q * (440 / f) ** .25))
    k = lp(hp(r.standard_normal(n), 900), 5200) * np.exp(-t / .006) * .5 * hard; y += k
    if tab: y += tab * np.sin(2 * np.pi * f * t) * np.exp(-t / (d * .5)) * (1 - np.exp(-t / .05))
    return fade(y * np.clip(t / .0008, 0, 1), .0003, .15)
def pencon(f, d=2.2, seed=0):  # a small kettle gong (bonang, kenong)
    n = sec(d); t = np.arange(n) / SR; r = np.random.default_rng(seed); y = np.zeros(n)
    for m, a, q in ((1, 1, 1), (1.52, .22, .5), (2.02, .30, .5), (2.97, .28, .3), (4.1, .2, .2), (5.4, .12, .14)): y += a * np.sin(2 * np.pi * f * m * t + r.uniform(0, 6)) * np.exp(-t / (d * .3 * q)) * (1 + .15 * np.sin(2 * np.pi * (3 + m) * t))
    return fade(y + bp(r.standard_normal(n), 700, 4000) * np.exp(-t / .005) * .5, .0004, .15)
def gong(f=48, d=9, rec=None, seed=0):        # gong ageng: a deep wave you feel, with the shimmer of a recorded gong over it
    n = sec(d); t = np.arange(n) / SR; r = np.random.default_rng(seed); y = np.zeros(n)
    for m, a, q in ((1, 1, 1), (1.008, .9, .95), (1.49, .3, .6), (2.0, .55, .7), (2.02, .4, .6), (2.74, .2, .4), (3.42, .16, .3), (4.05, .14, .3)): y += a * np.sin(2 * np.pi * f * m * t + r.uniform(0, 6)) * np.exp(-t / (d * .36 * q)) * np.clip(t / (.012 * m ** .5), 0, 1)
    if rec is not None: g = pitch(rec, .55); g = g[:n] if len(g) >= n else np.pad(g, (0, n - len(g))); y = y / np.abs(y).max() + lp(g, 1800) / np.abs(g).max() * .5
    return fade(y / np.abs(y).max(), .003, 1.2)
