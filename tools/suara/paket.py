"""Cuts, cleans and layers the recordings into packs of short sounds. paket.py OUT PACK...   Each sound becomes OUT/<pack>/<key>_<n>.wav.
Sources: ESC (ESC-50 clips marked CC0), KEN (Kenney, CC0), FSD (Freesound CC0 clips), MAV (CC0 recordings), VCSL and Sonic Pi samples (CC0), SPK (spoken lines).
What no recording exists for (elephant, tokek, bedug, telolet, food cart bells) is built here. README lists every source."""
import sys, os, shutil
from alat import *
OUT = pathlib.Path(sys.argv[1]) if (pathlib := __import__('pathlib')) else None; E = os.environ; D = {k: pathlib.Path(E[k]) for k in ('ESC', 'KEN', 'FSD', 'MAV', 'VCSL', 'HITS', 'SPK', 'ENG')}
def esc(f): return hp(load(next(D['ESC'].glob(f + '-*.wav') if not f.endswith('.wav') else [D['ESC'] / f])), 35)
def ken(f): return load(next(D['KEN'].glob(f'*/{f}.mp3')))
def fsd(f): return hp(load(D['FSD'] / f'{f}.mp3'), 35)
def mav(f): return hp(load(next(D['MAV'].rglob(f + '.ogg'))), 30)
def smp(f): return load(D['HITS'] / f'{f}.flac')
def spk(f): return trim(load(D['SPK'] / f'{f}.wav'), -38, .01, .06)
def cut(x, a, b, i=.006, o=.04): return fade(x[sec(a):sec(b)], i, o)
def bersih(x, k=1.0, floor=.12):       # takes away a steady background: every band falls where it is not above its own quiet level
    f, t, Z = signal.stft(x, SR, nperseg=1024, noverlap=768); M = np.abs(Z); q = np.quantile(M, .12, axis=1, keepdims=True) * 1.6 * k; G = np.clip(1 - (q / (M + 1e-9)) ** 1.5, floor, 1); G = signal.medfilt2d(G, (1, 5)); _, y = signal.istft(Z * G, SR, nperseg=1024, noverlap=768); return y[:len(x)]
def mixs(*L):                  # [(sound, start, gain), ...] on one line
    n = max(sec(t) + len(x) for x, t, g in L); y = np.zeros(n)
    for x, t, g in L: add(y, x, t, g)
    return y
def ruang(x, t60=.5, m=.25, bright=4500): y = np.concatenate([x, np.zeros(sec(t60 * .8))]); h = room(t60, bright, ch=1, seed=5); return fade(y * (1 - m * .3) + signal.fftconvolve(y, h)[:len(y)] * m, .001, .1)
K = {}
def put(pack, key, x, loud=-16, pk=.92, a=.002, b=.03, t=-46): x = trim(x, t, .004, .04); x = fade(level(x, loud, pk), a, b); L = K.setdefault(pack, {}).setdefault(key, []); L.append(x)
def onsets(x, th=.25, gap=.18):
    e = np.convolve(np.abs(hp(x, 120)), np.ones(441) / 441, 'same'); e /= e.max(); o = []; i = 0
    while i < len(e):
        if e[i] > th: o.append(i); i += sec(gap)
        i += 88
    return o

def langkah():
    p = 'langkah'
    for i in range(5):
        c = ken(f'footstep_concrete_00{i}'); put(p, 'beton', peak(hp(c, 70), 2400, 1, 2), -20); put(p, 'rumput', mixs((ken(f'footstep_grass_00{i}'), 0, 1), (lp(ken(f'impactSoft_medium_00{i}'), 300), 0, .35)), -22); put(p, 'kayu', ken(f'footstep_wood_00{i}'), -20); put(p, 'ubin', mixs((ken(f'footstep_carpet_00{i}'), 0, .6), (hp(c, 900), 0, .35)), -22)
        s = ken(f'footstep_snow_00{i}'); put(p, 'pasir', lp(s, 5200, 1), -22); put(p, 'logam', mixs((ken(f'impactMetal_light_00{i}'), 0, .45), (c, 0, .8), (lp(ken(f'impactPlate_light_00{i}'), 2500), .002, .4)), -20)
        g = bersih(esc('4-218304-B' if i > 2 else '4-218304-A')) if (D['ESC'] / '4-218304-B-25.wav').exists() else bersih(esc('4-218304-A')); o = onsets(g, .22, .3); q = o[min(i, len(o) - 1)]; put(p, 'kerikil', mixs((cut(g, max(0, q / SR - .03), q / SR + .30), 0, 1), (lp(c, 500), .01, .5)), -21)
        w = bersih(esc('3-164593-A'), .6); n = len(w); z = [0.25, 1.1, 1.9, 2.8, 3.6][i]; v = lp(noise(sec(.25), i), 1800) * env(sec(.25), [(0, 0), (.03, 1), (.25, 0)]); put(p, 'air', mixs((hp(pitch(cut(w, z, z + .42), .9 + .07 * i), 250), 0, 1), (lp(v, 900), 0, .5)), -19)
def tabrak():
    p = 'tabrak'; gl = [esc('4-204777-A'), esc('4-204777-B'), esc('4-204777-C'), esc('2-112213-A')]; gl = [cut(g, max(0, onsets(g, .3, 1)[0] / SR - .01), min(5, onsets(g, .3, 1)[0] / SR + 1.8), .002, .5) for g in gl]; rub = mav('Rubble-Debris-Crash'); skid = fsd('tire_skid-3')
    def sobek(d, seed):        # sheet metal that buckles and tears: many small resonances struck by grains of noise
        n = sec(d); q = np.random.default_rng(seed); y = np.zeros(n); ex = q.standard_normal(n) * (q.random(n) < .05) * 3 + .35 * q.standard_normal(n); ex *= env(n, [(0, 1), (.05, .8), (d * .4, .35), (d, 0)]) * (1 + .7 * np.sign(lp(q.standard_normal(n), 45)))
        for f in np.geomspace(330, 7200, 26) * q.uniform(.93, 1.07, 26): y += bp(ex, f * .985, f * 1.015, 1) * q.uniform(.4, 1.2) * (f / 1000) ** -.1
        return norm(sat(norm(y) * 2.2, 1.8), .9)
    for i in range(4):
        m = [ken(f'impactMetal_heavy_00{(i + j) % 5}') for j in range(3)]; pl = [ken(f'impactPlate_heavy_00{(i + j) % 5}') for j in range(3)]; b = norm(hp(lp(ken(f'impactPunch_heavy_00{i}'), 900), 60)) * .5; so = sobek(1.1, i); m = [norm(hp(z, 160)) for z in m]; pl = [norm(hp(z, 200)) for z in pl]
        tk = env(sec(.5), [(0, 0), (.004, 1), (.06, .5), (.5, 0)]) * np.sin(sweep(95 * np.exp(-np.arange(sec(.5)) / SR * 5) + 38)); g = norm(gl[i], .9)
        big = mixs((b, 0, 1.0), (tk, 0, .35), (so, .004, .9), (pitch(m[0], .72), 0, .9), (pitch(pl[0], .7), .018, .9), (pitch(m[1], .8), .07, .6), (g, .05, .75), (pitch(pl[1], .95), .19, .4), (pitch(m[2], 1.1), .31, .28), (cut(rub, .2, 2.2, .05, .9), .05, .30), (pitch(pl[2], 1.3), .52, .16)); put(p, 'berat', ruang(sat(norm(big) * 1.8, 1.6), .7, .2), -11, b=.5)
        mid = mixs((b, 0, .9), (tk, 0, .18), (so[:sec(.5)] * np.linspace(1, 0, sec(.5)), .003, .8), (pitch(m[1], .9), 0, .9), (pitch(pl[1], 1.0), .015, .6), (g, .05, .28 if i % 2 else 0), (pitch(pl[2], 1.25), .13, .3), (ken(f'impactTin_medium_00{i}'), .2, .15)); put(p, 'sedang', ruang(sat(norm(mid) * 1.5, 1.5), .5, .16), -13, b=.3)
        lig = mixs((lp(b, 400), 0, .4), (so[:sec(.16)] * np.linspace(1, 0, sec(.16)), .002, .5), (pitch(ken(f'impactMetal_medium_00{i}'), 1.0), 0, .7), (ken(f'impactPlate_medium_00{i}'), .01, .5), (ken(f'impactGeneric_light_00{i}'), .05, .4)); put(p, 'ringan', ruang(norm(lig), .35, .14), -16, b=.2)
        put(p, 'badan', mixs((norm(hp(ken(f'impactPunch_heavy_00{i}'), 90)), 0, .7), (norm(hp(ken(f'impactSoft_heavy_00{i}'), 110)), 0, .6), (bp(noise(sec(.09), i), 300, 2600, 1) * np.linspace(1, 0, sec(.09)) ** 2 * .5, 0, 1), (norm(ken(f'cloth{i + 1}')), .02, .35)), -16); put(p, 'jatuh', mixs((norm(hp(ken(f'impactSoft_heavy_00{i}'), 90)), 0, .8), (norm(ken(f'footstep_concrete_00{i}')), .015, .5), (norm(ken(f'cloth{i + 1}')), .04, .45)), -17)
        put(p, 'kayu', mixs((norm(hp(ken(f'impactWood_heavy_00{i}'), 110)), 0, .8), (norm(ken(f'impactPlank_medium_00{i}')), .01, .7), (cut(mav('Wood-Crack'), .0, .9, 0, .4), .0, .5 if i % 2 else .2)), -15); put(p, 'logam', mixs((ken(f'impactMetal_medium_00{i}'), 0, 1), (pitch(ken(f'impactPlate_medium_00{i}'), .8), 0, .5)), -16); put(p, 'seng', mixs((pitch(ken(f'impactTin_medium_00{i}'), .8), 0, 1), (pitch(ken(f'impactPlate_heavy_00{i}'), .75), .0, .6), (pitch(ken(f'impactTin_medium_00{(i + 1) % 5}'), 1.0), .11, .4)), -16)
        put(p, 'plastik', mixs((lp(ken(f'impactGeneric_light_00{i}'), 3000), 0, 1), (pitch(ken(f'impactPlank_medium_00{i}'), 1.4), 0, .5), (ken(f'impactWood_light_00{i}'), .07, .35)), -18); put(p, 'batu', mixs((norm(hp(ken(f'impactMining_00{i}'), 150)), 0, .9), (norm(hp(cut(rub, .9 + .5 * i, 1.5 + .5 * i, .01, .3), 350)), .01, .6)), -16)
        put(p, 'lubang', mixs((lp(pitch(ken(f'impactSoft_heavy_00{i}'), .7), 700), 0, 1.2), (pitch(ken(f'impactPlate_light_00{i}'), .6), .02, .35), (pitch(ken(f'impactGeneric_light_00{i}'), .8), .06, .3)), -17)
    for g in gl: put(p, 'kaca', g, -17, b=.3, t=-36)
    for i, (r, q) in enumerate(((1, .9), (.8, 1.2))):       # an explosion: push of air, body, rubble, far echo
        n = sec(3.4); t = np.arange(n) / SR; w = lp(noise(n, 20 + i), 260) * np.exp(-t / .5) * 4 + lp(noise(n, 30 + i), 1400) * np.exp(-t / .16) * 1.6 + hp(noise(n, 40 + i), 1500) * np.exp(-t / .03); sb = np.sin(sweep(70 * np.exp(-t * 3) + 28)) * np.exp(-t / .7) * 1.4; x = mixs((sat(w + sb, 1.4), 0, 1), (pitch(rub, r), .12, 1.0), (norm(fsd('firework-3')), .0, .35), (lp(norm(mav('Thunder-Close-Strike'))[:sec(4)], 900), .25, .35)); put(p, 'ledak', ruang(x, 1.8, .3, 2200), -10, b=1.2)
    s = loop(hp(skid, 300), sec(.9), .25) if len(skid) > sec(1.3) else None
    x = fsd('tire_skid-4'); i0 = int(np.argmax(signal.fftconvolve(bp(x, 700, 2500) ** 2, np.ones(sec(.9)), 'same'))) / SR; put(p, 'rem', cut(x, max(0, i0 - .8), i0 + .9, .1, .4), -17, b=.3); put(p, 'rem', fsd('tire_skid-3'), -17, b=.2)
    for i in range(2):         # rubber: a stuttering whistle with a hiss
        d = .8 + .5 * i; n = sec(d); t = np.arange(n) / SR; q = np.random.default_rng(200 + i); f = 980 * (1 + .1 * np.sin(2 * np.pi * 1.3 * t + i) + .03 * lp(q.standard_normal(n), 25) * 20); z = sum(np.sin(h * sweep(f) + h) / h ** .8 for h in (1, 2, 3, 4)) * (1 + .6 * lp(q.standard_normal(n), 70) * 12) + sum(np.sin(h * sweep(f * 1.27) + h) / h for h in (1, 2, 3)) * .6; z = .55 * z * (1 + .5 * np.sign(lp(q.standard_normal(n), 35))) + 2.6 * bp(q.standard_normal(n), 800, 4200, 1) * (1 + .5 * lp(q.standard_normal(n), 30) * 20); put(p, 'rem', bp(z, 500, 6000, 1) * env(n, [(0, 0), (.05, 1), (d * .7, .8), (d, 0)]), -17, b=.2)
    for i in range(3): put(p, 'gores', mixs(*[(pitch(ken(f'impactMetal_light_00{(i + j) % 5}'), .7 + .1 * (j % 4)), j * .055, .5 + .5 * np.random.default_rng(i * 9 + j).random()) for j in range(9)]), -18, b=.15)
    for i in range(2): put(p, 'pohon', mixs((pitch(mav('Wood-Crack'), .7 + .15 * i), 0, 1), (pitch(mav('Wood-Crack'), .5), .35, .8), (lp(noise(sec(1.6), i), 3500) * env(sec(1.6), [(0, 0), (.9, .5), (1.2, 1), (1.6, 0)]) * .25, .5, 1), (pitch(mav('Thud-Heavy-Dirt'), .8), 1.65, 1.3)), -14, b=.3)
def hewan():
    p = 'hewan'; C = lambda f, a, b, k=1., l=-16, **q: (bersih(cut(esc(f), a, b), k), l)
    for k, L in {'jago': [('4-164859-A', .3, 3.0), ('5-200339-A', 1.2, 3.3), ('5-233160-A', .1, 2.2), ('3-163288-A', 2.1, 4.1)], 'ayam': [('3-187549-A', 2.3, 3.6), ('4-232495-A', 0, 1.3), ('4-232495-A', 2.6, 4.0), ('3-187549-B', 1.5, 2.3)], 'kucing': [('5-177614-A', .3, 1.1), ('4-120160-A', 0, .95), ('2-110011-A', 0, 1.1), ('5-256452-A', 0, .9), ('5-214759-A', 0, .9)], 'anjing': [('1-32318-A', .02, .5), ('2-114587-A', 1.85, 2.4), ('2-118072-A', .1, .9), ('2-122104-A', .3, 1.2), ('5-203128-A', 3.3, 3.95)], 'kambing': [('3-140199-C', 0, 1.3), ('3-140199-D', .1, 1.3), ('3-140199-A', 2.3, 3.6)], 'sapi': [('3-163727-A', 0, 2.0), ('5-194899-B', .1, 2.4)], 'gagak': [('1-75162-A', .05, .95), ('1-75162-A', 1.1, 1.85)], 'kodok': [('5-187201-B', 1.0, 2.2), ('5-187201-A', .6, 1.8)]}.items():
        for f, a, b in L: put(p, k, *C(f, a, b, .8 if k in ('jago', 'ayam', 'sapi', 'kodok') else .3), b=.12)
    for i in (1, 2): put(p, 'hantu', fsd(f'owl-{i}')[:sec(3)], -18, b=.3)
    for i in (2, 3): put(p, 'bebek', fsd(f'duck-{i}'), -17)
    b = bersih(esc('4-187769-B')); [put(p, 'burung', hp(cut(b, a, a + 1.3), 900), -19, b=.15) for a in (.2, 1.8, 3.3)]; b = bersih(esc('2-122616-A')) if list(D['ESC'].glob('2-122616-A-*.wav')) else b; [put(p, 'burung', hp(cut(b, a, a + 1.2), 900), -19, b=.15) for a in (.3, 2.2)]
    x = bersih(fsd('monkey-1'), .5); put(p, 'monyet', pitch(x, 1.55), -16); put(p, 'monyet', pitch(x, 1.9), -16)
    # a tiger: a roar is a low, rough, breathing tone
    for i in range(3):
        n = sec(1.7 + .3 * i); t = np.arange(n) / SR; r = np.random.default_rng(60 + i); T = n / SR; f = (62 + 30 * np.sin(np.pi * t / T) ** .7) * (1 + .03 * lp(r.standard_normal(n), 30) * 20); ph = np.cumsum(f) / SR; s = np.sign(np.sin(2 * np.pi * ph)) * .4 + 2 * (ph % 1) - 1; am = 1 + .5 * np.sin(2 * np.pi * np.cumsum(23 + 5 * lp(r.standard_normal(n), 4) * 60) / SR); s = s * am + lp(r.standard_normal(n), 1800) * .5 * am; o = np.zeros(n)
        for fr, q, g in ((230, 3, 1), (480, 3.5, 1), (950, 4, .6), (2100, 4, .25)): o += bp(s, fr * (1 - .5 / q), fr * (1 + .5 / q), 1) * g * 2
        o = norm(o * env(n, [(0, 0), (.15, .8), (T * .5, 1), (T * .8, .5), (T, 0)])); z = pitch(bersih(fsd('monkey-1'), .5), .62 + .06 * i); z = norm(cut(z, .25 * i, min(len(z) / SR, .25 * i + T), .08, .5)); put(p, 'harimau', ruang(sat(mixs((o, 0, .45), (z, .02, 1.0)) * 1.6, 1.6), 1.1, .25), -13, b=.3)
    for i in range(2):         # an elephant: brass-like, with a broken voice
        n = sec(1.5 + .4 * i); t = np.arange(n) / SR; T = n / SR; r = np.random.default_rng(70 + i); f = np.interp(t / T, [0, .12, .35, .7, 1], [260, 520, 610, 560, 300]) * (1 + .012 * np.sin(2 * np.pi * 27 * t) + .02 * lp(r.standard_normal(n), 60) * 12); ph = 2 * np.pi * np.cumsum(f) / SR; s = np.tanh(3.2 * np.sin(ph) + 1.2 * np.sin(ph * .5) * (np.sin(2 * np.pi * 1.4 * t) > .2)) + .25 * r.standard_normal(n); o = bp(s, 400, 1500, 1) + .8 * bp(s, 1700, 3600, 1) + .3 * lp(s, 300)
        put(p, 'gajah', ruang(sat(o * env(n, [(0, 0), (.06, 1), (T * .75, .9), (T, 0)]) * 1.6, 1.6), 1.2, .25), -13, b=.3)
    for i in range(2):         # the long call of an orangutan
        L = []; r = np.random.default_rng(80 + i); t0 = 0
        for k in range(6): n = sec(.42); t = np.arange(n) / SR; f = np.interp(t, [0, .15, .42], [150, 270 + 20 * k, 140]); ph = np.cumsum(f) / SR; s = (2 * (ph % 1) - 1) + .35 * r.standard_normal(n); o = bp(s, 250, 520, 1) * 1.4 + bp(s, 800, 1300, 1) * .7; L.append((o * env(n, [(0, 0), (.08, 1), (.3, .8), (.42, 0)]), t0, .5 + .1 * k)); t0 += .48 - .02 * k
        put(p, 'orangutan', ruang(mixs(*L), 1.3, .35), -16, b=.3)
    for i in range(2):         # tokek: the gecko that says its name
        L = []; r = np.random.default_rng(90 + i); t0 = 0
        for k in range(5 + i):
            for f0, d, g, dt in ((930, .10, .8, 0), (640, .24, 1, .16)):      # two hard syllables, a tone broken up by a fast rattle
                n = sec(d); t = np.arange(n) / SR; f = f0 * (1 + .03 * lp(r.standard_normal(n), 60) * 10 - .2 * t / d); c = sweep(f); z = np.sin(c) + .6 * np.sin(2 * c + 1) + .45 * np.sin(3 * c + 2) + .25 * np.sin(4 * c); m = np.clip(np.sin(2 * np.pi * 88 * t + r.uniform(0, 6)) * 1.6 + .5, 0, 1); z = z * m + 1.1 * bp(r.standard_normal(n), f0 * .9, f0 * 3.4, 1) * m; L.append((z * env(n, [(0, 0), (.01, 1), (d * .6, .7), (d, 0)]), t0 + dt, g * (1 - .07 * k)))
            t0 += .72 + .03 * k
        put(p, 'tokek', ruang(mixs(*L), .5, .2), -17, b=.1)
    for i in range(2): n = sec(.9); t = np.arange(n) / SR; w = bp(noise(n, 95 + i), 250, 3800, 1) * env(n, [(0, 0), (.1, 1), (.5, .7), (.9, 0)]); put(p, 'desis', w, -18, b=.2)
    for i in range(3):         # hooves: a hard shell on the road
        L = [(mixs((pitch(norm(trim(load(D['VCSL'] / f'Idiophones/Struck Idiophones/Woodblock/wood_click_{["f_rr1", "f_rr2", "mp"][i]}.wav'), -40)), .42 + .05 * i)[:sec(.25)], 0, 1), (norm(ken(f'footstep_concrete_00{(i + j) % 5}')), 0, .35)), j * .23 + (.05 if j % 2 else 0), .8 + .2 * (j % 2 == 0)) for j in range(1)]; put(p, 'kuku', mixs(*L), -18)
    for i in range(3): n = sec(.5); t = np.arange(n) / SR; w = lp(noise(n, 97 + i), 2500) * np.abs(np.sin(2 * np.pi * 9 * t)) ** 2 * env(n, [(0, .3), (.1, 1), (.5, 0)]); put(p, 'sayap', w, -20, b=.1)
def orang():
    p = 'orang'; import naskah as N; grp = {}
    for k in N.JALAN: q = k.rstrip('0123456789'); grp.setdefault(q, []).append(k)
    for g, L in grp.items():
        for k in L:
            x = hp(spk(f'jalan_{k}'), 110); far = g in ('sate', 'bakso', 'sayur', 'roti', 'nasgor', 'tahu', 'rongsok', 'buah', 'ikan', 'murah', 'esdoger', 'angkot', 'telolet', 'kiri', 'tolong', 'maling', 'sorak'); x = comp(x / rms(x) * .1, -22, 3)
            if g == 'pol' and k in ('pol3', 'pol4', 'pol5'):   # over the police radio
                x = sat(bp(x, 420, 2900, 3) * 5, 2.2); x = x + bp(noise(len(x), 5), 800, 3200) * .05; bip = np.sin(sweep(1350, sec(.09))) * .35; x = mixs((bip, 0, 1), (x / np.abs(x).max(), .14, 1), (bp(noise(sec(.16), 6), 700, 3500) * .5, .16 + len(x) / SR, 1))
            elif g in ('kapal', 'bandara'):                    # loudspeakers over a hall
                L_ = [(np.sin(sweep(f, sec(1.1))) * np.exp(-np.arange(sec(1.1)) / SR / .35), i * .32, .5) for i, f in enumerate((523, 659, 784))]; x = ruang(mixs(*L_, (sat(bp(x, 300, 4200, 2) * 3, 1.6), 1.5, .8)), 1.6, .5, 3000)
            elif far: x = ruang(peak(x, 1800, .8, 4), .45, .18, 3500)
            else: x = ruang(x, .25, .08)
            put(p, g, x, -16, b=.06)
    for f, a, b in (('1-63679-A', 0, .55), ('4-155650-A', .1, .8), ('3-125418-A', 0, 1.0)): put(p, 'batuk', bersih(cut(esc(f), a, b)), -17)
    for f, a, b in (('5-263775-A', 0, 1.1), ('3-119459-A', 0, 1.6), ('1-36164-B', 0, 1.6)): put(p, 'tawa', bersih(cut(esc(f), a, b)), -18, b=.2)
    x = esc('5-221567-A'); put(p, 'tepuk', cut(x, .2, 3.6, .1, 1.2), -17, b=.5); x = esc('3-138114-A'); put(p, 'tepuk', cut(x, .2, 3.6, .1, 1.2), -17, b=.5)
    for f in ('gasp-1', 'gasp-2'): put(p, 'kaget', bersih(fsd(f)), -19)
def telo(notes, unit=.17):     # a row of air horns playing a tune of our own
    y = np.zeros(sec(sum(d for _, d in notes) * unit + .5)); t0 = 0
    for m, d in notes:
        if m:
            n = sec(d * unit * .96); t = np.arange(n) / SR; f = 440 * 2 ** ((m - 69) / 12); g = f * (1 - .03 * np.exp(-t / .02)); s = sum(np.sin(h * sweep(g)) / h ** .55 * (1 if h < 12 else .5) for h in range(1, 16)) ; s2 = sum(np.sin(h * sweep(g * 1.498) + 1) / h ** .6 for h in range(1, 12)); x = bp(s + .55 * s2, 350, 5200, 1) * env(n, [(0, 0), (.018, 1), (d * unit * .9, .95), (d * unit * .96, 0)]); x += hp(noise(n, int(m)), 2500) * .25 * np.exp(-t / .03); add(y, x, t0)
        t0 += d * unit
    return ruang(sat(norm(y) * 1.6, 1.6), .8, .22)
def horn(fs, d, kind='mobil'):
    n = sec(d); t = np.arange(n) / SR; y = np.zeros(n)
    for f in fs: y += sum(np.sin(h * sweep(f * (1 + .002 * np.sin(2 * np.pi * 3 * t) - .02 * np.exp(-t / .012))) + h) * a for h, a in zip(range(1, 18), [1, .9, 1.1, .9, .8, .7, .75, .5, .5, .4, .35, .3, .25, .2, .16, .12, .1]))
    return y * env(n, [(0, 0), (.012, 1), (d - .03, .95), (d, 0)])
def jalan():
    p = 'jalan'; V = D['VCSL']
    for f, a, b in (('1-17124-A', 0, 1.0), ('2-125520-A', 1.05, 1.75), ('4-175855-A', .15, .9), ('5-179863-A', .1, .9), ('4-178402-A', .05, .6)): put(p, 'klakson', cut(esc(f), a, b), -14, b=.08)
    put(p, 'kltruk', ruang(bp(horn((196, 247, 294), .9), 120, 3800, 1), .6, .18), -13); put(p, 'kltruk', bersih(cut(esc('2-54086-A'), 1.4, 2.8), .5), -13, b=.15)
    for f, d in (((415,), .22), ((466,), .16), ((392, 494), .20)): x = bp(horn(f, d), 500, 5000, 1); put(p, 'klmotor', mixs((x, 0, 1), (x, d + .09, .9)) if d < .2 else x, -16)
    x = bp(horn((330, 415), .35), 300, 4200, 1); put(p, 'klbemo', mixs((x, 0, 1)), -15)
    for tune in ([(69, 1), (73, 1), (76, 1), (81, 2), (76, 1), (78, 3)], [(76, 1), (74, 1), (71, 1), (74, 1), (76, 2), (79, 2), (78, 1), (76, 2)], [(69, 1), (69, 1), (76, 1), (74, 1), (73, 1), (71, 1), (69, 3)], [(81, 1), (78, 1), (74, 1), (78, 1), (81, 1), (83, 1), (81, 3)]): put(p, 'telolet', telo(tune), -13, b=.2)
    b = [load(f) for f in sorted((V / 'Idiophones/Struck Idiophones/Hand Bells, Nepalese').glob('HB_*.wav'))]
    for i in range(2): x = norm(b[i])[:sec(1.2)]; tr = mixs(*[(norm(b[0])[:sec(.5)] * .9, j * .055, .5 + .5 * (j % 2)) for j in range(9)]); put(p, 'bel', mixs((tr, 0, .6), (x, .5, 1)) if i else tr, -18, b=.3)
    put(p, 'belandong', mixs((norm(b[2 % len(b)]), 0, 1), (norm(b[1]), .28, .7), (norm(b[2 % len(b)]), .55, .8)), -19, b=.4)
    w = V / 'Aerophones/Edge-blown Aerophones/Ball Whistle'; x = trim(load(w / 'Main_BallWhistle_Long-001.wav'), -30); put(p, 'prit', cut(x, 0, min(1.1, len(x) / SR), .003, .1), -17); put(p, 'prit', trim(load(w / 'Main_BallWhistle_Short-001.wav'), -32), -17)
    x = hp(mav('Train-Horn-Locomotive'), 180); i0 = int(np.argmax(signal.fftconvolve(x ** 2, np.ones(sec(3)), 'same'))) / SR; put(p, 'kereta', cut(x, max(0, i0 - 2.1), i0 + 2.1, .05, 1.2), -14, b=1)
    for i in range(3): put(p, 'pintumobil', mixs((pitch(ken(f'doorClose_{i + 1}'), .85), 0, .9), (lp(ken(f'impactSoft_heavy_00{i}'), 600), .01, 1.0), (pitch(ken(f'metalLatch'), 1.1), .0, .35), (pitch(ken(f'impactPlate_light_00{i}'), .55), .012, .30)), -16, b=.1)
    for i in range(2): put(p, 'bukamobil', mixs((ken('metalLatch'), 0, 1), (pitch(ken(f'doorOpen_{i + 1}'), 1.15), .04, .6)), -19, b=.1); put(p, 'pintu', ken(f'doorOpen_{i + 1}'), -18); put(p, 'tutup', ken(f'doorClose_{i + 2}'), -17)
    d = mav('Door-Metal-Slam'); put(p, 'pintubesi', d, -14, b=.3); x = bersih(esc('1-51805-A') if list(D['ESC'].glob('1-51805-A-*')) else mav('Door-Creak-Short')); put(p, 'derit', x[:sec(1.6)], -21, b=.2)
    st = lambda: [(lp(pitch(ken('impactGeneric_light_001'), .6), 1400), 0, .3)]
    for i, k in enumerate(('bensin', 'diesel', 'bebek', 'duatak')):       # starter motor, then the engine catches
        n = sec(.75 + .25 * (k == 'diesel')); t = np.arange(n) / SR; f = 150 if k != 'bebek' else 210; cy = 7.5 if k == 'diesel' else 9.5; s = (bp(signal.sawtooth(sweep(f * (1 - .16 * np.abs(np.sin(np.pi * cy * t))))), 250, 3600, 1) + .5 * bp(noise(n, 3 + i), 500, 4000)) * (.55 + .45 * np.abs(np.sin(np.pi * cy * t))) * env(n, [(0, 0), (.03, 1), (n / SR - .05, 1), (n / SR, 0)]); e = load(D['ENG'] / f'{k}_1.wav'); e2 = load(D['ENG'] / f'{k}_0.wav'); m = sec(1.1); e = np.tile(e, 3)[:m]; rr = np.interp(np.arange(m) / SR, [0, .12, .4, 1.1], [.35, 1.05, .8, .5]); ph = np.cumsum(rr); e = np.interp(ph, np.arange(m), e) * env(m, [(0, 0), (.05, 1), (.5, .7), (1.1, 0)]); put(p, 'starter', mixs((norm(s), 0, .55), (norm(e), n / SR - .06, 1)), -17, b=.3)
        if i < 2: put(p, 'mogok', mixs((norm(s), 0, .6), (norm(s)[:sec(.4)], n / SR + .25, .5), (np.interp(np.cumsum(np.interp(np.arange(m) / SR, [0, .15, .5, .8], [.3, .5, .15, .02])), np.arange(m), np.tile(load(D['ENG'] / f'{k}_1.wav'), 3)[:m]) * env(m, [(0, 0), (.05, .8), (.7, 0)]), n / SR - .08, .8)), -18, b=.2)
    for i, (d, g) in enumerate(((.7, 1), (1.3, 1))): n = sec(d); t = np.arange(n) / SR; x = bp(noise(n, 50 + i), 1200, 9000, 1) * env(n, [(0, 0), (.008, 1), (.1, .55), (d, 0)]) + .15 * bp(noise(n, 51), 300, 900) * np.exp(-t / .1); put(p, 'angin', x, -19, b=.2)
    for i in range(3): put(p, 'gigi', mixs((pitch(ken('metalClick'), .8 + .1 * i), 0, 1), (lp(ken(f'impactGeneric_light_00{i}'), 1500), .01, .5)), -22)
    L = D['ESC']; x = bersih(esc('3-118972-A'), .5); put(p, 'gergaji', cut(x, .3, 3.2, .1, .4), -14, b=.3); x = bersih(esc('4-169127-A'), .5); put(p, 'gergaji', cut(x, .3, 3.2, .1, .4), -14, b=.3); x = esc('4-169127-B'); put(p, 'gergaji', cut(x, .3, 3.2, .1, .4), -14, b=.3)
    for i in range(3): put(p, 'palu', mixs((ken(f'impactMetal_light_00{i}'), 0, 1), (ken(f'impactWood_heavy_00{i}'), 0, .7)), -17, b=.1); put(p, 'kapak', mixs((ken('chop'), 0, 1), (ken(f'impactWood_heavy_00{i + 1}'), .005, .8)), -16, b=.1)
    for i, f in enumerate(('handleCoins', 'handleCoins2')): put(p, 'uang', mixs((ken(f), 0, 1), (ken(f'bookFlip{i + 1}'), .02, .5)), -19, b=.1)
    bowl = lambda r: pitch(ken('impactGlass_light_002'), r)
    put(p, 'mangkok', mixs(*[(bowl(.95 if j % 2 else 1.0), j * .17 + (.05 if j == 3 else 0), .8) for j in range(4)]), -20, b=.2)            # bakso: a spoon on the bowl
    wb = trim(load(sorted((V / 'Idiophones/Struck Idiophones/Woodblock').rglob('*.wav'))[0]), -40)[:sec(.3)]; put(p, 'tektek', mixs(*[(pitch(norm(wb), .8 + .06 * (j % 2)), t, .9) for j, t in enumerate((0, .16, .32, .56, .72, .88))]), -19, b=.1)      # mie tek-tek
    n = sec(3.2); t = np.arange(n) / SR; f = 2050 * (1 + .012 * np.sin(2 * np.pi * 1.1 * t) + .004 * lp(noise(n, 8), 8) * 30); x = np.sin(sweep(f)) + .12 * np.sin(2 * sweep(f)) + bp(noise(n, 9), 1700, 4500, 1) * .30; put(p, 'putu', x * env(n, [(0, 0), (.3, 1), (2.9, .9), (3.2, 0)]), -21, b=.2)            # kue putu: steam through a bamboo pipe
    hb = [(0, 72), (1, 76), (2, 79), (3, 76), (4, 81), (5, 79), (6, 76), (7.5, 74), (8, 72)]; mb = lambda m: np.sin(sweep(440 * 2 ** ((m - 69) / 12), sec(.7))) * np.exp(-np.arange(sec(.7)) / SR / .22) + .35 * np.sin(sweep(440 * 2 ** ((m - 69) / 12) * 3.01, sec(.7))) * np.exp(-np.arange(sec(.7)) / SR / .07); put(p, 'esdung', peak(mixs(*[(mb(m), b_ * .24, .8) for b_, m in hb]), 2000, 1, 4), -20, b=.2)
    put(p, 'dungdung', mixs(*[(pitch(norm(trim(load(sorted((V / 'Idiophones/Struck Idiophones/Gong 1').glob('gong_2_mp.wav'))[0]), -40))[:sec(1.1)], 2.6), j * .42, .8 - .2 * (j % 2)) for j in range(3)]), -19, b=.3)
    for i, k in enumerate(('firework-1', 'firework-2', 'firework-4')): put(p, 'kembangapi', ruang(fsd(k), 1.2, .3, 2500), -14, b=.4)
    x = esc('2-117617-A') if list(D['ESC'].glob('2-117617-A-*')) else fsd('firework-3'); put(p, 'petasan', x[:sec(2.2)], -14, b=.2)
    for f, a, b in (('3-144891-A', 0, 5), ('4-156993-A', 0, 5), ('4-161519-A', 0, 5)):
        L = list(D['ESC'].glob(f + '-*.wav'));
        if L: put(p, 'petir', fade(hp(load(L[0]), 28), .01, 1.2), -13, b=1.2)
    x = mav('Thunder-Close-Strike'); i0 = onsets(x, .4, 1)[0] / SR; put(p, 'petirdekat', cut(x, max(0, i0 - .1), min(len(x) / SR, i0 + 6.5), .01, 2.5), -10, b=2); x = mav('Thunder-Distant-Rumble'); m = int(np.argmax(signal.fftconvolve(x ** 2, np.ones(SR * 5), 'same')[::100])) * 100 / SR; put(p, 'petirjauh', cut(x, max(0, m - 3), m + 3.5, .8, 2), -17, b=2)
    g = load(V / 'Idiophones/Struck Idiophones/Gong 1/gong_f.wav'); put(p, 'gong', pitch(g, .62)[:sec(5)], -14, b=2)
    n = sec(2.2); t = np.arange(n) / SR; bd = (np.sin(sweep(88 * np.exp(-t * 3) * .35 + 66)) * np.exp(-t / .5) + .4 * np.sin(sweep(150, n)) * np.exp(-t / .16) + lp(noise(n, 12), 900) * np.exp(-t / .02) * .7); put(p, 'bedug', ruang(bd, 1.4, .25, 1800), -14, b=.5)
    put(p, 'kentongan', mixs(*[(pitch(norm(trim(load(sorted((V / 'Idiophones/Struck Idiophones/Slit Drum').rglob('*.wav'))[1]), -40))[:sec(.5)], .8 + .05 * (j % 2)), t_, .9) for j, t_ in enumerate((0, .18, .36, .72, .9, 1.08))]), -16, b=.2)
    w = esc('3-164594-A'); w2 = esc('3-164593-A')
    for i, (q, r) in enumerate(((w, .8), (w2, .75), (w, 1.0))): z = bersih(q, .5); a = onsets(z, .3, .5)[0] / SR; sp = cut(z, max(0, a - .03), min(5, a + 1.5), .004, .5); put(p, 'cebur', mixs((pitch(sp, r), 0, 1), (lp(noise(sec(.7), i), 900) * np.exp(-np.arange(sec(.7)) / SR / .15) * 1.2 * np.abs(sp).max(), .0, .6)), -15, b=.4)
    for i in range(3): z = bersih(w2 if i % 2 else w, .5); put(p, 'renang', hp(cut(z, .8 + i * .7, 1.5 + i * .7, .06, .25), 200), -20, b=.2)
    for i in range(2): n = sec(.35); put(p, 'ayun', bp(noise(n, 77 + i), 350, 2600, 1) * env(n, [(0, 0), (.12 + .05 * i, 1), (.35, 0)]), -22, b=.1)
    put(p, 'jepret', mixs((ken('metalClick'), 0, .8), (pitch(ken('metalClick'), 1.3), .05, .7), (hp(noise(sec(.05), 4), 2500) * .15, .01, 1)), -20)
    for i, f in enumerate(('1-52290-A', '2-118624-A')):
        if list(D['ESC'].glob(f + '-*')): z = bersih(esc(f)); a = onsets(z, .3, 1)[0] / SR; put(p, 'ketuk', cut(z, max(0, a - .02), a + 1.0), -18, b=.15)
    for i in range(3): put(p, 'gergajitangan', cut(bersih(esc('3-96606-A' if i < 2 else '2-59321-A')), .2 + i * .9, 1.0 + i * .9, .03, .1), -19, b=.1)
    for i in range(2): put(p, 'ranting', cut(mav('Wood-Crack'), .1 * i, .5 + .1 * i, .001, .2), -19); put(p, 'semak', mixs((ken(f'footstep_grass_00{i}'), 0, 1), (ken(f'footstep_grass_00{i + 2}'), .12, .8)), -22)
    for i in range(3): put(p, 'layangan', mixs((ken(f'bookFlip{i + 1}'), 0, 1)), -22)
def tanda():                   # short musical signs: bronze keys, bamboo, a gong
    p = 'tanda'; from lagu_alat import bilah, pencon, gong; F = lambda m: 440 * 2 ** ((m - 69) / 12); B = lambda m, d=1.6, h=.8: bilah(F(m), d, h, beat=5); seq = lambda L, g=.8: mixs(*[(B(m, d), t, g) for t, m, d in L]); G = gong(52, 4, load(D['VCSL'] / 'Idiophones/Struck Idiophones/Gong 1/gong_mf.wav'))
    put(p, 'ambil', seq([(0, 79, .8), (.07, 84, 1.1)]), -19, b=.3); put(p, 'token', seq([(0, 74, .7), (.06, 79, .7), (.12, 86, 1.2)]), -18, b=.3); put(p, 'bintang', seq([(0, 81, .6), (.05, 86, .6), (.10, 88, .6), (.15, 93, 1.4)]), -18, b=.3)
    put(p, 'sukses', mixs((seq([(0, 67, 1), (.13, 72, 1), (.26, 74, 1), (.39, 79, 1), (.52, 74, 1), (.65, 79, 1), (.78, 84, 2.6)]), 0, .9), (seq([(0, 55, 2), (.78, 60, 3)]), 0, .7), (G, .78, .8)), -14, b=.8); put(p, 'gagal', mixs((seq([(0, 69, 1.2), (.24, 67, 1.2), (.48, 62, 1.2), (.78, 57, 3)]), 0, .8), (pitch(G, .85), .8, .8)), -15, b=.8)
    put(p, 'aman', seq([(0, 76, 1), (.14, 79, 1), (.3, 72, 2)]), -17, b=.4); put(p, 'kabar', seq([(0, 79, .5), (.11, 79, .5), (.22, 86, 1.2)]), -18, b=.3); put(p, 'klik', bilah(F(91), .12, 1), -24); put(p, 'klik', pitch(ken('click1') if list(D['KEN'].glob('*/click1.mp3')) else ken('metalClick'), 1), -24); put(p, 'pilih', B(84, .35), -22)
    put(p, 'waspada', mixs((pencon(F(55), 1.4), 0, .9), (pencon(F(56), 1.6), .16, .9), (G, 0, .5)), -15, b=.5)
if __name__ == '__main__':
    for q in sys.argv[2:]:
        globals()[q](); f = OUT / q; shutil.rmtree(f, ignore_errors=True); f.mkdir(parents=True)
        for k, L in K[q].items():
            for i, x in enumerate(L): save(f / f'{k}_{i}.wav', x)
        print(q, sum(len(L) for L in K[q].values()), 'sounds', round(sum(len(x) for L in K[q].values() for x in L) / SR, 1), 's')
