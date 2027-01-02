"""Everything between the songs: station signs, the announcers, the news and the adverts, each mixed with its own music bed.
siaran.py OUT   (environment as for lagu.py, plus SPK: the folder of bicara.py and LAG: the folder with the finished songs)"""
import sys
from musik import *
from lagu_alat import bilah, pencon, gong
from lagu import tua, petik, gendang, grid, GD, ROLL, KOPLO
import naskah as N
OUT = pathlib.Path(sys.argv[1]); E = os.environ; SPK = pathlib.Path(E['SPK']); LAG = pathlib.Path(E['LAG']); OUT.mkdir(parents=True, exist_ok=True)
F = lambda m: 440 * 2 ** ((m - 69) / 12)
def studio(x, warm=3):         # a close microphone and the heavy hand of a radio station
    x = hp(x, 85); x = peak(x, 180, 1, warm); x = peak(x, 3400, .9, 4); x = comp(x / rms(x) * .1, -26, 4, .003, .08); x = x + .35 * hp(x, 7000); x = limit(x / rms(x) * .16, .9); r = room(.25, 5000, ch=2, seed=2); return wet(x, r, .10)
def logo(st):                  # the musical signature of each station
    if st == 'arcade':
        y = np.zeros(sec(3)); 
        for i, m in enumerate((60, 64, 67, 72, 76, 79, 84, 79, 84, 88)): x = square(F(m), sec(.1), .25) * np.linspace(1, .3, sec(.1)); add(y, x, i * .085, .35)
        return np.stack([y, y], 1)
    if st == 'jedag':
        s = lambda d: np.arange(sec(d)) / SR; k = np.sin(2 * np.pi * np.cumsum(46 + 210 * np.exp(-s(.3) / .018)) / SR) * np.exp(-s(.3) / .14); y = np.zeros((sec(4), 2)); [add(y, sat(k * 1.5, 1.6), t, .8) for t in (0, .33, .66, .88, 1.1)]; [add(y, hit('sn_dolf'), t, .35) for t in (.44, .99, 1.21, 1.32)]; x = sum(saw(F(m), sec(1.6), (-.1, 0, .1)) for m in (57, 64, 69, 76)) * np.linspace(1, 0, sec(1.6)) ** 1.5; add(y, lp(x, 5000), 1.43, .22); return y
    s = Song(100, 5); R = dict(t60=1.4, bright=5000)
    if st in ('senja', 'lofi'): s.inst('ep', 4 if st == 'lofi' else 5, .8, rev=.3, hpf=120); s.inst('mel', 11 if st == 'lofi' else 66, .5, rev=.4, bend=12); [s.n('ep', 0 + j * .05, 2.2, p, 76) for j, p in enumerate(voicing('FM9', 55))]; [s.n('ep', 2 + j * .05, 3.5, p, 76) for j, p in enumerate(voicing('CM9', 55))]; l, _ = jianpu("0:.5 5:.5 6:.5 1':.5 2':.5 1':.5 5':3" if st == 'senja' else "5':.5 3':.5 1':.5 6:.5 5:.5 7:.5 3':3", 60); s.line('mel', l, 84, vib=.2)
    elif st == 'koplo':
        s.bpm = 130; s.inst('gd', vol=1.1, rev=.15); s.inst('sul', 73, .8, rev=.35, bend=12); s.inst('org', 16, .5, rev=.2); gendang(s, 0, ROLL[0]); gendang(s, 1, 'D...D...........'); l, _ = jianpu("6:.25 1':.25 2':.25 3':.25 5':.5 3':.25 2':.25 3':.5 6':2", 60); s.line('sul', l, 100, turn=.5, vib=.4); [s.n('org', 4, 2, p, 92) for p in voicing('Am', 57, 4)]
    elif st == 'gamelan':
        y = np.zeros((sec(7), 2)); add(y, gong(48, 7, load(VCSL / 'Idiophones/Struck Idiophones/Gong 1/gong_mf.wav')), 0, .6)
        for i, n in enumerate((1, 2, 3, 5, 6, 5, 3)): c = {1: 0, 2: 235, 3: 482, 5: 718, 6: 955}[n]; add(y, pan(bilah(262 * 2 ** (c / 1200), 2.5, .5, 0, .2), (-1) ** i * .3), .25 + i * .28, .24)
        return wet(y, room(2.2, 4500), .35)
    elif st == 'keroncong':
        s.bpm = 84; s.inst('c', vol=.6, pan=.3, rev=.15); s.inst('fl', 73, .7, rev=.35, bend=12); s.inst('ce', 45, .8, rev=.1); [s.raw('c', petik(F(p + 12), .5, .5, p), s.sec(q * .5) + j * .02, .5) for q in range(8) for j, p in enumerate(voicing('C' if q < 4 else 'G7', 60, 3))]; [s.n('ce', q, .4, p, 90) for q, p in enumerate((48, 43, 47, 43))]; l, _ = jianpu("5:.25 6:.25 7:.25 1':.25 3':.5 2':.5 1':.5 7:.5 1':2", 60); s.line('fl', l, 86, turn=.5, vib=.3)
    else: y = load(LAG / 'kabar.wav', 2)[:sec(4.4)]; return fade(y, .002, .8)
    return s.mix(room_=R, loud=-16, tail=1.5)
def alas(st):                  # the bed under the talk: a quiet stretch of the station's own music without a singer
    f, a = {'senja': ('veteran', 1), 'koplo': ('cicilan', 1), 'gamelan': ('lintang', 20), 'lofi': ('mirebus', 2), 'keroncong': ('melati', 8), 'jedag': ('kacagetar', 44), 'kabar': ('kabar', 4.5), 'arcade': (None, 0)}[st]
    if not f: y = np.zeros(sec(20)); [add(y, square(F(m - 12), sec(.14), .25) * np.linspace(1, 0, sec(.14)), i * .15, .25) for i, m in enumerate([60, 67, 72, 67, 58, 65, 70, 65, 56, 63, 68, 63, 55, 62, 67, 71] * 8)]; return np.stack([y, y], 1)
    return load(LAG / f'{f}.wav', 2)[sec(a):]
def susun(st, x, sign=True, t0=None, bed=.16, post=1.1, style=None):
    L = logo(st) if sign else np.zeros((1, 2)); d = len(x) / SR; t0 = t0 if t0 is not None else ({'kabar': 3.4, 'gamelan': 2.2, 'jedag': 1.5, 'koplo': 1.2}.get(st, 1.3) if sign else .35); n = sec(t0 + d + post); y = np.zeros((n, 2)); B = alas(st); B = np.concatenate([B] * (n // len(B) + 1))[:n]; B = B / rms(B) * db(-17); v = np.interp(np.arange(n) / SR, [0, .3, t0, t0 + .25, t0 + d, n / SR - .25, n / SR], [0 if sign else 1, 0 if sign else 1, 1, 1, 1, .9, 0])
    y += B * (v * bed)[:, None] * (1.6 if not sign else 1); add(y, L / (rms(L) + 1e-9) * db(-17) if sign else L, 0, 1); add(y, x if x.ndim > 1 else np.stack([x, x], 1), t0, 1); return fade(limit(y, .9), .005, .25)
def gaya(st, x, k):            # how the voice of each station is treated
    if st == 'arcade': x = pitch(x, 1.22); q = 9; x = np.repeat(x[::q], q)[:len(x)]; x = np.round(x * 20) / 20; return studio(x, 0)
    if st == 'jedag':
        x = studio(x, 5); p = sec(.11); z = np.concatenate([x[:p] * .9, x[:p] * .9, x]) if k.startswith('id') else x; e = np.zeros((len(z) + sec(1.2), 2)); e[:len(z)] = z
        for i in range(1, 4): add(e, lp(z, 3000)[:, ::-1 if i % 2 else 1], i * .22, .32 ** i * (1.3 if k.startswith('id') else .5))
        return e
    if st == 'gamelan': return wet(studio(x, 4), room(1.6, 3500, seed=4), .16)
    return studio(x, 4 if st in ('kabar', 'lofi') else 3)
def simpan(name, y, mono=False):
    if 'keroncong' in name: y = tua(y)
    y = y / rms(y) * db(-16.5); y = limit(y, .9); save(OUT / f'{name}.wav', y); print(name, round(len(y) / SR, 1), end=' | ', flush=True)
spk = lambda k: trim(load(SPK / f'{k}.wav'), -40, .01, .05)
if __name__ == '__main__':
    only = sys.argv[2:]
    for st, (v, sp, L) in N.RADIO.items():
        if only and st not in only: continue
        for k in L: simpan(f'{st}_{k}', susun(st, gaya(st, spk(f'{st}_{k}'), k), sign=k.startswith('id') or k in ('buka', 'tutup') or (st == 'kabar')))
    if not only or 'berita' in only:
        for k in N.KABAR: simpan(f'kabar_{k}', susun('kabar', studio(spk(f'kabar_{k}'), 4), sign=False, t0=.6, post=.9))
    if not only or 'iklan' in only:
        for k, L in N.IKLAN.items():
            b = {'kopi': 'koplo', 'bengkel': 'koplo', 'jashujan': 'senja', 'kerupuk': 'keroncong', 'judi': 'kabar', 'helm': 'kabar', 'sampah': 'lofi'}[k]; P = []; t = 0
            for i in range(len(L)):
                x = studio(spk(f'iklan_{k}_{i}')); P.append((x, t)); t += len(x) / SR + .25
                if k == 'kerupuk' and i == 0:       # the crunch of a cracker
                    for c in range(3): r = np.random.default_rng(c); n = sec(.28); z = hp(r.standard_normal(n) * (r.random(n) < .03) * 4, 900) * np.exp(-np.arange(n) / SR / .09); z = norm(lp(z, 9000), .5); P.append((np.stack([z, z], 1), t + c * .34)); 
                    t += 1.2
            y = np.zeros((sec(t), 2)); [add(y, x, a) for x, a in P]; z = susun(b, y, sign=False, t0=.7, bed=.2); simpan(f'iklan_{k}', z)
    print()
