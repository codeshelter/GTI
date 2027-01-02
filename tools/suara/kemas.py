"""Packs everything for the game: kemas.py MATERIAL OUT.  Short sounds go into one file per pack (a click at the start shows where the
browser's decoder begins), loops get a bit of themselves before and after so they can turn without a seam, songs are balanced. Writes isi.json."""
import sys, json, pathlib, shutil
from alat import *
B, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); what = sys.argv[3:] or ['paket', 'mesin', 'alam', 'radio']; (OUT / 'radio').mkdir(parents=True, exist_ok=True); (OUT / 'alam').mkdir(exist_ok=True)
J = json.load(open(OUT / 'isi.json')) if (OUT / 'isi.json').exists() else {}; G = .06; r3 = lambda v: round(float(v), 4)
def tanda(ch=1): x = np.zeros(sec(.08)); x[sec(.03):sec(.03) + 8] = .9; return x if ch == 1 else np.stack([x, x], 1)      # click at 0.03 s
def nada(x, k=.6, lim=7):      # bring a mix to the usual balance of finished records: 2 dB less per octave
    m = x.mean(1); N_ = 1 << 15; P = np.mean([np.abs(np.fft.rfft(m[i:i + N_] * np.hanning(N_))) ** 2 for i in range(0, len(m) - N_, N_)], 0); f = np.fft.rfftfreq(N_, 1 / SR); c = 31.5 * 2 ** (np.arange(0, 28) / 3); L = np.array([10 * np.log10(P[(f > a / 1.122) & (f <= a * 1.122)].sum() + 1e-9) for a in c]); o = np.log2(c / 100); T = np.where(o < 0, 4 * o, -2 * np.minimum(o, 5.3) - 4.5 * np.maximum(o - 5.3, 0)); d = T - L; d -= np.average(d, weights=np.where((c > 80) & (c < 8000), 1, 0)); d = np.convolve(np.pad(d, 2, 'edge'), np.ones(5) / 5, 'valid'); d = np.clip(d * k, -lim, lim)
    h = signal.firwin2(2049, np.concatenate([[0], c[c < 21000], [SR / 2]]), db(np.concatenate([[d[0]], d[c < 21000], [d[-1]]])), fs=SR); return signal.fftconvolve(x, h[:, None], mode='same', axes=0), d
if 'paket' in what:
    J['paket'] = {}; import naskah as N; J['wanita'] = {}        # which lines are spoken by a higher voice
    for k, v in N.JALAN.items(): J['wanita'].setdefault(k.rstrip('0123456789'), []).append(int(v[0] < 5))
    for p, kb in (('langkah', 72), ('tabrak', 88), ('hewan', 72), ('orang', 64), ('jalan', 80), ('tanda', 80)):
        L = [tanda()]; t = .08; S = {}
        for f in sorted((B / 'paket' / p).glob('*.wav')):
            k = f.stem.rpartition('_')[0]; x = load(f); S.setdefault(k, []).append([r3(t), r3(len(x) / SR)]); L += [x, np.zeros(sec(G))]; t += len(x) / SR + sec(G) / SR
        save(OUT / f'{p}.mp3', np.concatenate(L + [np.zeros(sec(.1))]), kb); J['paket'][p] = S; print(p, round(t, 1), 's', (OUT / f'{p}.mp3').stat().st_size // 1024, 'kB')
def tahan(x, T=.3):           # a horn that is held: the steady middle, cut where the wave meets itself again
    e = signal.fftconvolve(np.abs(x), np.ones(1323) / 1323, 'same'); on = e > .45 * np.percentile(e, 80); i0 = int(np.argmax(on)); i1 = int(len(x) - np.argmax(on[::-1])); D = i1 - i0; w = min(sec(.03), D // 8); best = (-9, 0, 0)
    for a in range(i0 + D // 6, i0 + D // 6 + sec(.02), 40):
        r = x[a:a + w]; lo = min(sec(T), (i1 - a) // 2 - w); seg = x[a + lo:i1]; q = signal.correlate(seg, r, 'valid') / (np.sqrt(np.convolve(seg ** 2, np.ones(w), 'valid') * (r ** 2).sum()) + 1e-9); k = int(np.argmax(q))
        if q[k] > best[0]: best = (float(q[k]), a, lo + k)
    q, a, n = best; y = x[a:a + n].copy(); v = np.linspace(0, 1, w); y[:w] = x[a:a + w] * v + x[a + n:a + n + w] * (1 - v); print('  held horn', round(q, 2), round(n / SR, 3), 's'); return y / rms(y) * db(-15)
if 'mesin' in what:
    M = json.load(open(B / 'mesin/mesin.json')); L = [tanda()]; t = len(L[0]); S = {}
    for k, R in M.items():
        for i, rpm in enumerate(R): x = load(B / 'mesin' / f'{k}_{i}.wav'); p = sec(G); L += [np.tile(x, p // len(x) + 1)[-p:], x, x[:p], np.zeros(sec(.02))]; S.setdefault(k, []).append([rpm, r3((t + p) / SR), round(len(x) / SR, 5)]); t += 2 * p + len(x) + sec(.02)
    for k, f in (('klakson', 'klakson_0'), ('klakson2', 'klakson_2'), ('klmotor', 'klmotor_0'), ('kltruk', 'kltruk_0'), ('klbemo', 'klbemo_0')):
        x = tahan(load(B / 'paket/jalan' / f'{f}.wav')); p = sec(G); L += [np.tile(x, p // len(x) + 1)[-p:], x, np.tile(x, p // len(x) + 1)[:p], np.zeros(sec(.02))]; S[k] = [[1, r3((t + p) / SR), round(len(x) / SR, 5)]]; t += 2 * p + len(x) + sec(.02)
    save(OUT / 'mesin.mp3', np.concatenate(L), 88); J['mesin'] = S; print('mesin', round(t / SR, 1), 's', (OUT / 'mesin.mp3').stat().st_size // 1024, 'kB')
if 'alam' in what:
    J['alam'] = {}; p = sec(G)
    terang = {'kota': 7, 'pasar': 9, 'badai': 3, 'pelabuhan': 4}        # dB more above 2 kHz where many layers together became dull
    def atas(x, g): h = signal.firwin2(1025, [0, 900, 2600, SR / 2], [1, 1, db(g), db(g)], fs=SR); n = len(x); return signal.fftconvolve(np.concatenate([x[-2048:], x, x[:2048]]), h[:, None], mode='same', axes=0)[2048:2048 + n]
    for f in sorted((B / 'tempat').glob('*.wav')): x = load(f, 2); x = atas(x, terang[f.stem]) if f.stem in terang else x; save(OUT / 'alam' / f'{f.stem}.mp3', np.concatenate([tanda(2), x[-p:], x, x[:p], np.zeros((400, 2))]), 80); J['alam'][f.stem] = round(len(x) / SR, 5)
    print('alam', len(J['alam']), sum(f.stat().st_size for f in (OUT / 'alam').glob('*')) // 1024, 'kB')
if 'radio' in what:
    J['radio'] = {}; pop = ('veteran', 'payung', 'cicilan', 'berlubang', 'kacagetar', 'jembatan')
    for f in sorted((B / 'lagu').glob('*.wav')):
        x = load(f, 2); d = None
        if f.stem == 'kabar': continue
        if f.stem in pop: x, d = nada(x); x = limit(x / rms(x) * db(-13.5), .89)
        else: x = limit(x / rms(x) * db(-16), .89)
        save(OUT / 'radio' / f'{f.stem}.mp3', x, 96); J['radio'][f.stem] = round(len(x) / SR, 2)
        if d is not None: print(f.stem, 'eq', ' '.join(f'{v:.0f}' for v in d[::3]))
    for f in sorted((B / 'siaran').glob('*.wav')): x = load(f, 2); save(OUT / 'radio' / f'{f.stem}.mp3', x, 72); J['radio'][f.stem] = round(len(x) / SR, 2)
    print('radio', len(J['radio']), sum(f.stat().st_size for f in (OUT / 'radio').glob('*')) // 1024, 'kB')
json.dump(J, open(OUT / 'isi.json', 'w'), separators=(',', ':')); print('isi.json', (OUT / 'isi.json').stat().st_size, 'bytes')
