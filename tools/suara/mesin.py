"""Engine loops: every firing of every cylinder is placed in time, sent down an exhaust pipe with a silencer, and mixed
with intake, valve and diesel knock noise. Done with circular filters over whole engine cycles, so each loop is seamless.
The colour of the idling loops is matched to CC0 recordings of real engines (see README)."""
import sys, json, pathlib, numpy as np
from alat import *
OUT = pathlib.Path(sys.argv[1]); REC = pathlib.Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
def third(x):                  # smoothed spectrum in third-octave steps
    X = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); c = 31.5 * 2 ** (np.arange(0, 28) / 3); v = [np.log10(X[(f > a / 1.12) & (f <= a * 1.12)].mean() + 1e-9) * 10 for a in c]; return c, np.array(v)
def match(x, rec, k=0.7, lim=14):
    c, a = third(x); _, b = third(load(REC / rec)); d = (b - b.mean()) - (a - a.mean()); d = np.clip(d * k, -lim, lim); return c, d
def eq(x, m): c, d = m; return cfilt(x, lambda f: db(np.interp(np.log(np.maximum(f, 20)), np.log(c), d)))
def engine(rpm, cyl=1, stroke=4, load=1.0, L=0.9, r=0.72, muf=900, seed=1, jit=0.10, tj=0.006, gap=None, flow=0.25, knock=0.0, kf=(1400, 3200), tick=0.05, tf=(2500, 7000), intake=0.3, inf=(90, 420), body=(), whine=(), bright=1.0, secs=1.3, uneven=0.0):
    r_ = np.random.default_rng(seed); cyc = 60 / rpm * (2 if stroke == 4 else 1); N = max(4, int(round(secs / cyc))); N += N % 2; n = int(round(N * cyc * SR)); cyc = n / SR / N; t = np.arange(n) / SR
    fire = np.array(gap) if gap is not None else np.arange(cyl) / cyl; out = np.zeros(n); E = np.zeros(n); K = np.zeros(n); I = np.zeros(n); T = np.zeros(n)
    tau = np.clip(0.0016 * (1500 / rpm) ** 0.35, 0.0005, 0.0025); ln = min(n, sec(0.05)); tt = np.arange(ln) / SR
    pulse = (tt / tau) * np.exp(1 - tt / tau) - 0.45 * (tt / (3.2 * tau)) * np.exp(1 - tt / (3.2 * tau)); cylv = 1 + r_.normal(0, 0.10 + uneven, len(fire)); drift = 1 + 0.06 * np.sin(2 * np.pi * np.arange(N) / N * 2 + 1)
    def put(buf, at, sig):
        i = int(at * SR) % n; m = len(sig); k = min(m, n - i); buf[i:i + k] += sig[:k]
        if k < m: buf[:m - k] += sig[k:]
    for c in range(N):
        for j, p in enumerate(fire):
            a = max(0.15, cylv[j] * drift[c] * (1 + r_.normal(0, jit))); at = (c + p + r_.normal(0, tj) / max(1, len(fire) ** .5)) * cyc; put(out, at, pulse * a); put(E, at, np.exp(-tt / (tau * 2.2)) * a)
            if knock: kn = np.exp(-tt / 0.0016) * r_.standard_normal(ln) * (0.6 + 0.8 * r_.random()); put(K, at - 0.0012, kn * a)
            put(I, at + cyc * 0.45, np.exp(-((tt - 0.008) / 0.0035) ** 2) * a)
            for v in (0.12, 0.62): put(T, at + cyc * v, np.exp(-tt / 0.0006) * r_.standard_normal(ln) * r_.uniform(0.4, 1))
    w = lambda f: 2j * np.pi * f; c0 = 480
    def pipe(f):
        R = -r / (1 + (f / 1800) ** 2) ** .5; H = 1 / (1 - R * np.exp(-w(f) * 2 * L / c0)) * (1 / (1 + 1j * f / muf)) * (1 / (1 + 1j * f / (muf * 3.2 * bright)))
        for bf, q, g in body: H = H * (1 + g / (1 + 1j * q * (np.maximum(f, 1) / bf - bf / np.maximum(f, 1))))
        return H * (f > 18)
    y = cfilt(out, pipe); y /= rms(y); nz = r_.standard_normal(n); nf = cfilt(nz * E, lambda f: ((f > 250) & (f < 9000 * bright)) * 1 / (1 + (f / (2200 * bright)) ** 2) ** .5); nf /= rms(nf)
    iq = cfilt(I + 0.05 * nz * (I + .02), lambda f: 1 / (1 + 1j * 1.2 * (np.maximum(f, 1) / 190 - 190 / np.maximum(f, 1))) * (f < 2500)); iq /= rms(iq)
    z = y * (0.55 + 0.45 * load) + nf * flow * (0.35 + 0.65 * load) + iq * intake * load
    if knock: k = cfilt(K, lambda f: np.exp(-((np.log(np.maximum(f, 1)) - np.log((kf[0] * kf[1]) ** .5)) / 0.55) ** 2)); z += k / rms(k) * knock
    if tick: k = cfilt(T, lambda f: (f > tf[0]) & (f < tf[1])); z += k / rms(k) * tick
    for ratio, g in whine: fq = round(ratio * rpm / 60 * n / SR) * SR / n; z += g * np.sin(2 * np.pi * fq * t + 0.4 * np.sin(2 * np.pi * t * SR / n * 3)) * (0.8 + 0.2 * np.sin(2 * np.pi * t * SR / n * 5))
    return z / rms(z)
M = {}
def put(kind, rpms, loud, **kw):
    fn = kw.pop('fn', None); M[kind] = []; m = kw.pop('match', None); mk = kw.pop('mk', 0.7); cv = None
    for i, rpm in enumerate(rpms):
        k = {a: (v[i] if isinstance(v, list) and a != 'gap' and len(v) == len(rpms) and not isinstance(v[0], tuple) else v) for a, v in kw.items()}; x = engine(rpm, seed=11 + i, **k)
        if m:
            if cv is None: cv = match(x, m, mk)
            x = eq(x, cv)
        x = sat(x / (np.abs(x).max()) * 1.6, 1.2); x = x / rms(x) * db(loud); x *= min(1, 0.95 / np.abs(x).max()); save(OUT / f'{kind}_{i}.wav', x); M[kind].append(rpm)
# ------------------------------------------------ the engines of the game
put('matic', [1700, 3600, 6200, 8600], -15, cyl=1, L=0.75, r=0.55, muf=[620, 760, 980, 1200], flow=0.30, tick=0.07, intake=0.35, jit=[0.16, 0.08, 0.05, 0.04], body=[(210, 3, 1.4), (680, 4, 0.9)], whine=[(6.3, 0.05), (11.7, 0.03)], match='3-119455-A-44.wav', mk=0.45)
put('bebek', [1400, 3200, 5600, 8600], -14, cyl=1, L=1.05, r=0.72, muf=[900, 1000, 1250, 1600], flow=0.28, tick=0.10, intake=0.3, jit=[0.18, 0.08, 0.05, 0.04], body=[(170, 3, 1.2), (520, 5, 1.3), (1150, 6, 0.7)], whine=[(17, 0.02)], match='3-119455-A-44.wav', mk=0.6)
put('duatak', [1100, 2600, 4200, 6000], -13, cyl=1, stroke=2, L=0.62, r=0.84, muf=[1700, 1900, 2200, 2600], flow=0.45, tick=0.04, intake=0.35, jit=[0.45, 0.22, 0.10, 0.07], tj=[0.05, 0.015, 0.006, 0.004], uneven=0.2, body=[(430, 6, 1.6), (980, 7, 1.5), (1900, 6, 1.0)], bright=1.3)
put('bensin', [820, 1900, 3500, 5600], -17, cyl=4, L=1.9, r=0.5, muf=[300, 360, 480, 700], flow=0.16, tick=0.06, intake=0.4, jit=0.07, body=[(95, 2, 1.0), (260, 4, 0.5)], whine=[(9, 0.02)], match='3-154758-A-44.wav', mk=0.55)
put('sport', [950, 2400, 4600, 7400], -13, cyl=6, L=1.3, r=0.74, muf=[520, 700, 1100, 1700], flow=0.25, tick=0.03, intake=0.55, jit=0.06, body=[(140, 3, 1.3), (430, 4, 1.0), (900, 5, 0.6)], gap=[0, .15, .333, .483, .667, .817], bright=1.2)
put('angkot', [850, 1900, 3300, 5000], -14, cyl=4, L=1.5, r=0.7, muf=[620, 720, 900, 1150], flow=0.35, tick=0.12, intake=0.4, jit=[0.16, 0.1, 0.07, 0.06], uneven=0.10, body=[(120, 3, 1.3), (350, 4, 1.0), (760, 6, 0.8)], whine=[(13, 0.03)], match='3-154758-A-44.wav', mk=0.4)
put('diesel', [620, 1100, 1700, 2500], -13, cyl=6, L=2.6, r=0.62, muf=[300, 360, 430, 560], flow=0.28, knock=[0.55, 0.42, 0.34, 0.28], tick=0.06, intake=0.35, jit=0.10, uneven=0.08, body=[(62, 2, 1.5), (115, 3, 1.1), (300, 4, 0.6)], whine=[(23, 0.025), (41, 0.02)], match='3-128160-A-44.wav', mk=0.55, secs=1.8)
put('klotok', [520, 950, 1500, 2200], -12, cyl=1, L=0.5, r=0.6, muf=[1100, 1200, 1300, 1500], flow=0.4, knock=[0.5, 0.45, 0.4, 0.35], kf=(900, 2600), tick=0.05, intake=0.2, jit=0.10, body=[(95, 2, 1.4), (240, 4, 1.4), (620, 5, 1.0)], secs=2.0)
def prop():                    # a twin turboprop: three blades on each side, not quite in step
    n = sec(2.0); t = np.arange(n) / SR; z = np.zeros(n); r_ = np.random.default_rng(6)
    for f0, g in ((88.0, 1.0), (89.5, 0.9)):
        for h in range(1, 15): z += g * np.sin(2 * np.pi * f0 * h * t + r_.uniform(0, 6.28)) / h ** (1.05 if h < 5 else 1.4)
    w = cfilt(r_.standard_normal(n), lambda f: np.exp(-((np.log(np.maximum(f, 1)) - np.log(500)) / 1.0) ** 2)); z = z / rms(z) + 0.5 * w / rms(w); q = lambda f, g: g * np.sin(2 * np.pi * round(f * n / SR) * SR / n * t); z += q(3120, 0.03) + q(5210, 0.018); return z / rms(z)
def steady(x, n, hop=0.05):   # the calmest stretch of a recording: least change in level and colour
    h = sec(hop); F = np.log10(np.abs(np.fft.rfft(x[:len(x) // h * h].reshape(-1, h) * np.hanning(h), axis=1)) + 1e-4); m = int(n / h); best = min(range(0, len(F) - m + 1), key=lambda i: F[i:i + m].std(0).mean()); return x[best * h:best * h + m * h]
def rec(kind, i, rpm, f, secs, loud, r=1.0, cross=0.35, under=None, hpf=30):      # a loop cut from a CC0 recording, with a little of the made sound under it
    x = hp(load(REC / f), hpf); x = pitch(x, r) if r != 1 else x; n = sec(secs); x = steady(x, min(len(x), n + sec(cross) + sec(0.06))); n = min(n, len(x) - sec(cross)); x = loop(x, n, cross)
    if under: y = load(OUT / f'{kind}_{i}.wav'); y = np.tile(y, n // len(y) + 2)[:n + sec(0.2)]; y = loop(y, n, 0.2); x = x / rms(x) + y / rms(y) * under
    x = sat(x / np.abs(x).max() * 1.4, 1.2); x = x / rms(x) * db(loud); save(OUT / f'{kind}_{i}.wav', x * min(1, 0.95 / np.abs(x).max())); M.setdefault(kind, [rpm]); M[kind][i] = rpm
x = prop(); x = sat(x / np.abs(x).max() * 1.7, 1.2); x = x / rms(x) * db(-13); save(OUT / 'baling_0.wav', x * min(1, 0.95 / np.abs(x).max())); M['baling'] = [1]
def bilah(kind, f, loud, cross=.16, least=3.6):      # rotor blades: nothing is flattened, and the loop turns where the blades fall together again
    x = hp(load(REC / f), 30); w = sec(cross); best = (-9, 0, 0)
    for a in range(sec(.02), sec(.5), sec(.02)):
        r, seg = x[a:a + w], x[sec(least):len(x) - w]; q = signal.fftconvolve(seg, r[::-1], 'valid') / (np.sqrt(signal.fftconvolve(seg ** 2, np.ones(w), 'valid').clip(1e-9) * (r ** 2).sum()) + 1e-9); k = int(np.argmax(q))
        if q[k] > best[0]: best = (float(q[k]), a, sec(least) + k)
    _, a, b = best; y = x[a:b].copy(); v = np.sin(np.linspace(0, np.pi / 2, w)) ** 2; y[:w] = y[:w] * v + x[b:b + w] * (1 - v); y = y / rms(y) * db(loud); save(OUT / f'{kind}_0.wav', y * min(1, .95 / np.abs(y).max())); M[kind] = [1]; return y
bilah('heli', '2-188822-D-40.wav', -15)
rec('bebek', 0, 1400, '3-119455-A-44.wav', 2.2, -15, under=0.25); rec('matic', 0, 1700, '3-119455-A-44.wav', 1.8, -17, r=1.18, under=0.25, hpf=60)
rec('diesel', 0, 620, '3-128160-A-44.wav', 2.4, -14, r=0.92, under=0.35); rec('bensin', 0, 820, '3-154758-A-44.wav', 2.4, -20, under=0.3); rec('angkot', 0, 850, '5-243773-A-44.wav', 2.2, -16, under=0.5)
rec('duatak', 0, 1100, '4-157611-A-41.wav', 1.6, -15, r=0.55, under=0.6)
for i, (rpm, r) in enumerate(((520, 1), (950, 1), (1500, 1), (2200, 1))):      # the long-tail boat: one big cylinder over open water
    x = load(OUT / f'klotok_{i}.wav'); k = 3; X = np.tile(x, k); h = np.zeros(sec(0.5)); h[0] = 1; q = np.random.default_rng(9)
    for _ in range(26): h[int(q.uniform(0.01, 0.45) * SR)] += q.choice([-1, 1]) * 0.35 * np.exp(-q.uniform(0, 2.2))
    y = signal.fftconvolve(X, h)[len(x):2 * len(x)]; w = cfilt(q.standard_normal(len(y)), lambda f: np.exp(-((np.log(np.maximum(f, 1)) - np.log(900)) / 0.9) ** 2)); y = y / rms(y) + 0.33 * w / rms(w); y = sat(y / np.abs(y).max() * 1.5, 1.2); y = y / rms(y) * db(-13); save(OUT / f'klotok_{i}.wav', y * min(1, 0.95 / np.abs(y).max()))
json.dump(M, open(OUT / 'mesin.json', 'w')); print(M)
