"""The background of each kind of place, as seamless stereo loops. tempat.py OUT NAME...   Same folders as paket.py.
Recordings (CC0) are laid side by side with different starting points left and right, so a mono recording becomes wide; on top come single
sounds from the packs, far away and with the echo of the place. The talk in the market is the computer voice, thirty lines over each other."""
import sys, os, pathlib
from alat import *
OUT = pathlib.Path(sys.argv[1]); E = os.environ; D = {k: pathlib.Path(E[k]) for k in ('ESC', 'FSD', 'MAV', 'SPK', 'PAK', 'ENG')}
def esc(f): return load(next(D['ESC'].glob(f + '-*.wav')))
def mav(f): return load(next(D['MAV'].rglob(f + '.ogg')))
def fsd(f): return load(D['FSD'] / f'{f}.mp3')
def pak(p, k): return load(D['PAK'] / p / f'{k}.wav')
def lama(x, n, cross=.8, start=0):      # make a long even stretch from a short recording
    x = x[sec(.05):len(x) - sec(.05)]; c = min(sec(cross), len(x) // 3); x = np.roll(x, -int(start)); y = np.zeros(n + len(x)); w = np.sqrt(np.linspace(0, 1, c)); i = 0; k = 0; r = np.random.default_rng(int(start) + 3)
    while i < n:
        z = np.roll(x, r.integers(0, len(x) // 2)) if False else x.copy(); z[:c] *= w if i else 1; z[-c:] *= w[::-1]; y[i:i + len(z)] += z; i += len(z) - c; k += 1
    return y[:n]
def lebar(x, T, lo=40, hi=14000, seed=1):       # wide: another moment of the same recording in each ear
    n = sec(T); r = np.random.default_rng(seed); L = lama(x, n + sec(1.5), start=r.integers(0, len(x))); R = lama(x, n + sec(1.5), start=r.integers(0, len(x))); y = np.stack([L * .86 + R * .36, R * .86 + L * .36], 1); y = hp(y, lo)
    return loop(lp(y, hi) if hi < 14000 else y, n, 1.4)
def taruh(y, x, t, g, p=0, far=.5, hi=6000):    # one sound somewhere in the place; what runs over the end goes on at the start
    n = len(y); z = lp(x, hi); z = z / (np.abs(z).max() + 1e-9) * g; z = np.concatenate([z, np.zeros(sec(1.6))]); z = pan(z, p) / 1.2; z = z * (1 - far * .6) + conv(z, HALL) * far * 1.1; i = sec(t) % n; m = len(z)
    for a in range(0, m, n): q = z[a:a + n]; idx = (i + np.arange(len(q))) % n; y[idx] += q
HALL = room(1.5, 3200, seed=8, size=2)
G = lambda x, d: x / rms(x) * db(d)
def selesai(name, y, d): y = comp(y / rms(y) * .1, -14, 2, .01, .2); y = y / rms(y) * db(d); y = limit(np.concatenate([y[-4000:], y, y[:4000]]), .9)[4000:-4000]; save(OUT / f'{name}.wav', y); print(name, round(len(y) / SR, 1), 's', flush=True)
def mesinlewat(kind, i, dur, seed, d=14):       # a vehicle that goes past: louder, brighter, higher, then lower
    x = load(D['ENG'] / f'{kind}_{i}.wav'); n = sec(dur); t = np.arange(n) / SR - dur / 2; v = 9 + seed % 5; dist = np.sqrt((v * t) ** 2 + d * d); dop = 1 / (1 + v * v * t / dist / 340); ph = np.cumsum(dop) % len(x); k = ph.astype(int); s = x[k]; g = (d / dist) ** 1.3; far = lp(s, 700); return (far * (1 - g) + s * g) * g * env(n, [(0, 0), (dur * .25, 1), (dur * .75, 1), (dur, 0)]), np.clip(v * t / dist * .8, -1, 1)
def lewat(y, kind, i, t, g, seed, left=1, dur=6):
    s, p = mesinlewat(kind, i, dur, seed); a = (p * left + 1) * np.pi / 4; z = np.stack([s * np.cos(a), s * np.sin(a)], 1); z = z / np.abs(z).max() * g; idx = (sec(t) + np.arange(len(z))) % len(y); y[idx] += z
def kerumunan(T, n_=46, seed=3, speed=1.0):     # many people talking
    r = np.random.default_rng(seed); y = np.zeros((sec(T), 2)); V = [trim(load(f), -38) for f in sorted(D['SPK'].glob('ramai_*.wav'))]
    for k in range(n_): x = V[r.integers(len(V))]; x = pitch(x, r.uniform(.88, 1.16)); near_ = r.random() ** 2; taruh(y, hp(x, 160), r.uniform(0, T), .18 + .5 * near_, r.uniform(-1, 1), .75 - .5 * near_, 2200 + 3200 * near_)
    return y
def kota():
    T = 24; y = G(lebar(np.concatenate([fsd('traffic-1'), fsd('traffic-3'), fsd('traffic-4')]), T, 45, 5200), -22) + G(lebar(fsd('traffic-2'), T, 120, 7000, 2), -28) + G(kerumunan(T, 16, 4), -36)
    for i, (k, j) in enumerate((('matic', 1), ('bebek', 1), ('angkot', 1), ('matic', 2), ('bebek', 2), ('bensin', 1))): lewat(y, k, j, 1 + i * 3.9, .17, i * 3, 1 if i % 2 else -1)
    for t, k, g, p in ((3.2, 'klmotor_1', .07, -.7), (3.9, 'klmotor_1', .05, -.7), (9.5, 'klakson_0', .07, .6), (15.1, 'klbemo_0', .05, -.2), (19.3, 'klakson_3', .05, .9), (21, 'prit_1', .035, .3)): taruh(y, pak('jalan', k), t, g, p, .8, 2600)
    selesai('kota', y, -23)
def kotamalam():
    T = 24; y = G(lebar(np.concatenate([fsd('traffic-5'), fsd('traffic-4')]), T, 45, 1700, 5), -27) + G(lebar(esc('4-195707-A'), T, 1500, 9000, 6), -35); lewat(y, 'bebek', 1, 3, .10, 2); lewat(y, 'matic', 1, 14, .08, 5, -1)
    for t, k, g, p in ((1.5, 'anjing_3', .05, .7), (2.4, 'anjing_3', .05, .7), (11, 'tokek_0', .045, -.6), (18, 'anjing_1', .035, -.8)): taruh(y, pak('hewan', k), t, g, p, .8, 2400)
    taruh(y, pak('jalan', 'tektek_0'), 7.5, .05, .4, .7, 3500); selesai('kotamalam', y, -27)
def pasar():
    T = 24; y = G(kerumunan(T, 90, 7), -21) + G(lebar(fsd('traffic-2'), T, 60, 1500, 9), -33); r = np.random.default_rng(5)
    for i in range(16): taruh(y, pak('tabrak', f'{["plastik", "kayu", "plastik", "seng"][i % 4]}_{i % 4}'), r.uniform(0, T), r.uniform(.03, .09), r.uniform(-1, 1), .5, 4500)
    for t, k, g, p in ((2, 'murah_0', .16, -.6), (7.5, 'ikan_0', .15, .7), (13, 'buah_0', .15, .2), (18.5, 'sayur_0', .13, -.3)): taruh(y, pak('orang', k), t, g, p, .45, 5000)
    for t, k, p in ((5, 'ayam_1', .8), (11, 'ayam_2', -.9), (20.5, 'ayam_0', .5)): taruh(y, pak('hewan', k), t, .09, p, .5, 4500)
    selesai('pasar', y, -20)
def kampung():
    T = 24; y = G(lebar(mav('Bed-Forest-Birds-Wind'), T, 300, 11000, 3), -31) + G(lebar(esc('5-198278-B'), T, 1500, 9000, 4), -42) + G(lebar(fsd('traffic-4'), T, 50, 700, 5), -36)
    for t, k, g, p in ((1, 'jago_0', .13, -.8), (8.6, 'jago_2', .07, .8), (14, 'ayam_0', .10, .5), (16.2, 'ayam_2', .09, .6), (19, 'burung_0', .10, -.4), (5, 'burung_2', .09, .3), (11.8, 'kambing_0', .05, -.9), (22, 'burung_1', .08, .7)): taruh(y, pak('hewan', k), t, g, p, .6, 5500)
    r = np.random.default_rng(3)           # somebody sweeps the yard
    for i in range(9): z = bp(noise(sec(.42), i), 1500, 7000, 1) * env(sec(.42), [(0, 0), (.16, 1), (.42, 0)]); taruh(y, z, 9.5 + i * .66 + r.normal(0, .02), .035, .55, .35, 7000)
    lewat(y, 'bebek', 1, 17, .09, 7); taruh(y, pak('orang', 'halo_3'), 12.4, .05, -.5, .7, 3000); selesai('kampung', y, -27)
def kampungmalam():
    T = 24; y = G(lebar(mav('Bed-Crickets-Night'), T, 900, 12000, 3), -27) + G(lebar(esc('4-163697-A') if list(D['ESC'].glob('4-163697-A-*')) else esc('4-195707-A'), T, 1800, 9000, 4), -36) + G(lebar(esc('5-187201-A'), T, 300, 5000, 8), -37)
    for t, p, k, g, q in ((4, 'hewan', 'tokek_1', .12, .5), (12.5, 'hewan', 'anjing_2', .05, -.8), (17, 'hewan', 'hantu_1', .05, .8), (20.5, 'jalan', 'kentongan_0', .05, -.3)): taruh(y, pak(p, k), t, g, q, .75, 3600)
    selesai('kampungmalam', y, -28)
def pantai():
    T = 26; y = G(lebar(np.concatenate([esc('4-182613-A'), esc('5-208810-A'), esc('4-182613-B'), esc('5-208810-B')]), T, 45, 14000, 2), -23); n = len(y); t = np.arange(n) / n; w = .62 + .38 * (np.sin(2 * np.pi * 4 * t) * .6 + np.sin(2 * np.pi * 3 * t + 1) * .4); y *= w[:, None]; z = G(lebar(mav('Bed-Wind'), T, 200, 6000, 3), -36); y += z
    for a, g, p in ((6, .05, .6), (17, .04, -.7)): taruh(y, pak('hewan', 'burung_3'), a, g, p, .7, 5000)
    selesai('pantai', y, -24)
def pelabuhan():
    T = 24; x = np.concatenate([esc('2-133863-A'), esc('5-208810-B')]); y = G(lebar(x, T, 120, 5000, 5), -29) + G(lebar(mav('Bed-Stream'), T, 250, 4000, 6), -35) + G(lebar(fsd('traffic-4'), T, 50, 600, 7), -34); lewat(y, 'klotok', 1, 4, .10, 1, 1, 9); r = np.random.default_rng(8)
    for i in range(7): taruh(y, pak('tabrak', f'{["logam", "kayu", "seng"][i % 3]}_{i % 4}'), r.uniform(0, T), r.uniform(.03, .07), r.uniform(-1, 1), .7, 3000)
    hn = pitch(pak('jalan', 'kereta_0'), .42); taruh(y, hn, 15, .07, -.3, .9, 900); taruh(y, pak('orang', 'sorak_2'), 10, .04, .6, .7, 3000); selesai('pelabuhan', y, -26)
def hutan():
    T = 26; y = G(lebar(mav('Bed-Forest-Birds-Wind'), T, 250, 12000, 5), -27) + G(lebar(esc('5-198278-B'), T, 1800, 10000, 6), -34) + G(lebar(mav('Bed-Wind'), T, 250, 7000, 7), -37) + G(lebar(mav('Bed-Crickets-Night'), T, 3000, 12000, 9), -40)
    for t, k, g, p in ((2, 'burung_1', .16, .6), (6.5, 'burung_3', .12, -.7), (10, 'monyet_0', .06, .8), (14, 'burung_4', .13, .2), (19, 'burung_0', .12, -.4), (22.5, 'burung_2', .1, .9), (16.5, 'monyet_1', .04, -.9)): taruh(y, pak('hewan', k), t, g, p, .7, 7000)
    selesai('hutan', y, -26)
def hutanmalam():
    T = 24; y = G(lebar(mav('Bed-Crickets-Night'), T, 500, 12000, 11), -25) + G(lebar(esc('5-187201-B'), T, 300, 6000, 12), -34) + G(lebar(esc('4-195707-A'), T, 2000, 10000, 13), -34)
    for t, k, g, p in ((3, 'hantu_0', .09, .7), (10.5, 'hantu_2', .07, -.7), (15, 'kodok_0', .1, .3), (18.5, 'tokek_0', .07, -.4)): taruh(y, pak('hewan', k), t, g, p, .75, 4500)
    selesai('hutanmalam', y, -26)
def sawah():
    T = 22; y = G(lebar(mav('Bed-Wind'), T, 200, 9000, 2), -31) + G(lebar(esc('5-198278-B'), T, 1500, 10000, 3), -37) + G(lebar(esc('5-187201-A'), T, 300, 5000, 4), -37) + G(lebar(mav('Bed-Forest-Birds-Wind'), T, 500, 11000, 8), -34)
    for t, k, g, p in ((4, 'sapi_0', .05, -.8), (9, 'burung_2', .1, .5), (13, 'bebek_0', .05, .8), (13.5, 'bebek_1', .05, .8), (17, 'burung_0', .1, -.5)): taruh(y, pak('hewan', k), t, g, p, .6, 5000)
    selesai('sawah', y, -29)
def sungai(): y = G(lebar(mav('Bed-Stream'), 20, 120, 14000, 2), -24); selesai('sungai', y, -25)
def hujan(): y = G(lebar(mav('Mid-Rain-Steady-Close'), 24, 80, 14000, 2), -22) + G(lebar(mav('Mid-Rain-On-Canopy'), 24, 300, 14000, 3), -28); selesai('hujan', y, -23)
def badai(): y = G(lebar(mav('Bed-Storm-Rain-Thunder')[sec(0):sec(40)], 26, 60, 14000, 4), -24) + G(lebar(mav('Mid-Rain-Steady-Close'), 26, 100, 14000, 5), -23) + G(lebar(esc('2-73027-A') if list(D['ESC'].glob('2-73027-A-*')) else esc('1-21189-A'), 26, 400, 12000, 6), -28); selesai('badai', y, -21)
def atap(): x = esc('2-82367-A'); y = G(lebar(mav('Mid-Rain-Indoor-Cabin-Roof'), 20, 70, 6000, 2), -25) + G(lebar(x, 20, 250, 5000, 3), -30); selesai('atap', y, -25)
def angin():
    x = np.concatenate([esc(f) for f in ('3-117504-A', '5-179496-A', '1-29532-A', '5-117773-A')]); y = G(lebar(x, 22, 190, 7000, 2), -25); n = len(y); q = noise(n + sec(2), 21); t = np.arange(n + sec(2)) / SR; w = bp(q, 520, 760, 2) * (1 + np.sin(2 * np.pi * t / 11)) + bp(q, 900, 1200, 2) * .5 * (1 + np.sin(2 * np.pi * t / 7.33 + 2)); w = loop(w, n, 1.5); y += np.stack([w, np.roll(w, 7000)], 1) / rms(w) * db(-35); selesai('angin', y, -27)
def api():
    T = 16; y = G(lebar(np.concatenate([esc(f) for f in ('5-186924-A', '5-213802-A', '4-164661-A', '1-17808-A')]), T, 60, 14000, 2), -24) + G(lebar(mav('Detail-Fire-Crackles'), T, 400, 14000, 3), -32); n = len(y); w = loop(lp(noise(n + sec(2), 5), 300), n, 1.5); y += np.stack([w, np.roll(w, 5000)], 1) / rms(w) * db(-31); selesai('api', y, -23)
def dalam(): y = G(lebar(mav('Mid-Ventilation-Hum'), 14, 50, 900, 2), -28) + G(lebar(mav('Detail-Tube-Buzz'), 14, 90, 3000, 3), -40); selesai('dalam', y, -32)
def bawahair():
    n = sec(14); x = lp(noise(n + sec(2), 3), 260, 2); y = np.stack([loop(x, n, 1.4), loop(np.roll(x, 40000), n, 1.4)], 1); r = np.random.default_rng(3); y = y / rms(y) * db(-24)
    for i in range(16): m = sec(.09); f = r.uniform(300, 900); b = np.sin(sweep(np.linspace(f, f * 1.7, m))) * np.hanning(m); taruh(y, b, r.uniform(0, 14), .05, r.uniform(-1, 1), .5, 1500)
    selesai('bawahair', y, -26)
def massa():                   # a large crowd that calls and claps
    T = 20; y = G(kerumunan(T, 120, 11), -21); r = np.random.default_rng(9); q = [pak('orang', f'sorak_{i}') for i in range(3)]
    for i in range(34): taruh(y, pitch(q[i % 3], r.uniform(.85, 1.2)), (i % 6) * 3.33 + r.normal(0, .22), r.uniform(.08, .2), r.uniform(-1, 1), .7, 3500)
    y += G(lebar(esc('3-138114-A'), T, 200, 9000, 4), -30); selesai('massa', y, -20)
def udara():                   # high above everything
    y = G(lebar(np.concatenate([esc(f) for f in ('3-117504-B', '5-179496-B', '5-117773-A')]), 18, 40, 5000, 5), -25); selesai('udara', y, -25)
if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for n in sys.argv[2:]: globals()[n]()
