"""Makes the computer voice sing: a spoken line is cut into syllables (Indonesian has one vowel per syllable), every vowel is stretched
to its note and the pitch is drawn anew, with glides, vibrato and the small turns (cengkok) of Indonesian singing. Uses the WORLD vocoder."""
import re, warnings, numpy as np
warnings.filterwarnings('ignore')
import pyworld as pw
from alat import *
FP = 5.0                       # ms per frame
V = 'aiueo'
def syllables(text):           # di ja lan -> how many; 'ai' and 'au' at the end of a word are one sound
    n = 0
    for w in re.findall('[a-z]+', text.lower()): n += len(re.findall('ai$|au$|[aiueo]', w))
    return n
def nuclei(x, n, f0):          # the n places where the vowels are
    hop = int(SR * FP / 1000); m = len(f0); b = bp(x, 250, 3200); e = np.array([rms(b[i * hop:(i + 2) * hop + 1]) for i in range(m)]); k = np.hanning(9); k /= k.sum(); e = np.convolve(e, k, 'same'); d = 20 * np.log10(e / e.max() + 1e-4); d[f0 <= 0] -= 9
    d = np.maximum(d, -45); pk = [i for i in range(1, m - 1) if d[i] >= d[i - 1] and d[i] > d[i + 1]]; flat = np.convolve(d, np.ones(61) / 61, 'same')
    for i in range(4, m - 4, 4): pk.append(i)
    pk = sorted(set(pk)); S = [[-1e9] * len(pk) for _ in range(n)]; B = [[-1] * len(pk) for _ in range(n)]; on = np.where(d > -30)[0]; a, z = on[0], on[-1]; gap = (z - a) / n
    val = [(d[i] - flat[i]) * 1.0 + d[i] * 0.25 for i in pk]
    for j, i in enumerate(pk): S[0][j] = val[j] - 30 * max(0, (i - a) / gap - 1.0) ** 2
    for c in range(1, n):
        for j, i in enumerate(pk):
            for q in range(j - 1, -1, -1):
                g = (i - pk[q]) / gap
                if g < 0.35: continue
                if g > 2.6: break
                lo = d[pk[q]:i].min(); s = S[c - 1][q] + val[j] - 9 * np.log(g) ** 2 + 0.35 * (min(d[i], d[pk[q]]) - lo)
                if s > S[c][j]: S[c][j] = s; B[c][j] = q
    j = int(np.argmax([S[-1][j] - 30 * max(0, (z - i) / gap - 1.0) ** 2 for j, i in enumerate(pk)])); o = []
    for c in range(n - 1, -1, -1): o.append(pk[j]); j = B[c][j]
    return o[::-1], d
def sing(x, n, notes, total, vib=0.35, turn=0.0, seed=1, lead=0.03, bright=0.0):
    """x: the spoken line, n syllables; notes: [(start s, length s, midi), ...], a syllable may hold several notes (the same syllable index): [(start, length, midi, syl)]"""
    r = np.random.default_rng(seed); x = np.concatenate([np.zeros(sec(0.05)), trim(x, -40, 0.01, 0.05), np.zeros(sec(0.1))]); f0, t = pw.harvest(x, SR, f0_floor=70, f0_ceil=520, frame_period=FP); sp = pw.cheaptrick(x, f0, t, SR); ap = pw.d4c(x, f0, t, SR); nu, d = nuclei(x, n, f0); m = len(f0); cut = []
    for a, b in zip(nu, nu[1:]): cut.append(a + int(np.argmin(d[a:b + 1])))
    on = np.where(d > -32)[0]; cut = [max(0, on[0] - 2)] + cut + [min(m - 1, on[-1] + 3)]
    up = []                     # where each vowel opens, where it starts to close
    for i, p in enumerate(nu):
        a = p
        while a > cut[i] + 1 and d[a - 1] > d[p] - 5: a -= 1
        b = p
        while b < cut[i + 1] - 1 and d[b + 1] > d[p] - 5: b += 1
        up.append((a, max(b, a + 1)))
    first = {}; last = {}
    for s, l, k, y in notes: first.setdefault(y, s); last[y] = s + l
    src, dst = [cut[0]], [max(0, first[0] * 1000 / FP - min(up[0][0] - cut[0], 24))]
    for i in range(n):
        s = first[i] * 1000 / FP; nx = first[i + 1] * 1000 / FP if i + 1 < n else None; e = last[i] * 1000 / FP; a, b = up[i]; src.append(a); dst.append(s)
        tail = min(cut[i + 1] - b, 26); head = min(up[i + 1][0] - cut[i + 1], 24) if nx is not None else 0; room_ = (nx - s) if nx is not None else 1e9
        if nx is not None and e > nx - 8: end = nx - head
        else: end = e
        k = min(1, 0.55 * (end - s) / max(1, tail)) if end - s > 2 else 0.5; src.append(b); dst.append(max(s + 1, end - tail * k)); src.append(cut[i + 1]); dst.append(max(s + 2, end))
        if nx is not None: src.append(cut[i + 1] + 0.01); dst.append(max(dst[-1] + 0.01, nx - head))
    dst = np.maximum.accumulate(np.array(dst) + np.arange(len(dst)) * 1e-3); N = int(total * 1000 / FP); T = np.arange(N); q = np.interp(T, dst, src, left=-1, right=-1); ok = q >= 0
    i0 = np.clip(q.astype(int), 0, m - 1); i1 = np.minimum(i0 + 1, m - 1); w = (q - i0)[:, None]; jit = np.clip(r.normal(0, 1.2, N), -2, 2); LS = np.log(sp + 1e-16); SP = np.exp(LS[i0] * (1 - w) + LS[i1] * w); AP = ap[i0] * (1 - w) + ap[i1] * w; vo = (f0[i0] > 0)
    for i in range(n): a = int(first[i] * 1000 / FP); b = int(last[i] * 1000 / FP) - 8; vo[a:max(a, b)] = True
    gapm = np.zeros(N, bool)   # silence between phrases
    for i in range(n - 1):
        if first[i + 1] - last[i] > 0.12: gapm[int(last[i] * 1000 / FP) + 6:int(first[i + 1] * 1000 / FP) - 26] = True
    P = np.zeros(N); cur = notes[0][2]; tt = T * FP / 1000; P[:] = cur
    for j, (s, l, k, y) in enumerate(notes):
        a = int(s * 1000 / FP); P[a:] = k
        if turn and l > 0.3 and r.random() < turn:      # a quick turn above the note, before it settles
            z = int(0.07 * 1000 / FP); P[a + z:a + 2 * z] = k + 2; P[a + 2 * z:a + 3 * z] = k; P[a + 3 * z:a + 4 * z] = k - (1 if r.random() < .5 else 2)
    g = np.hanning(17); g /= g.sum(); P = np.convolve(np.pad(P, 8, 'edge'), g, 'valid'); viba = np.zeros(N)
    for s, l, k, y in notes:
        a, b = int(s * 1000 / FP), int((s + l) * 1000 / FP)
        if l > 0.32: u = np.arange(max(0, min(b, N) - a)) * FP / 1000; viba[a:a + len(u)] = np.clip((u - 0.2) / 0.3, 0, 1) * vib
        z = min(N - a, 14)
        if z > 0: P[a:a + z] -= np.linspace(0.55, 0, z) * (0.4 + r.random() * 0.6)
    vr = np.cumsum(5.4 + 0.4 * np.sin(tt * 1.3)) * FP / 1000; drift = np.convolve(r.normal(0, 1, N), np.hanning(81) / 40, 'same') * 0.10
    F = 440 * 2 ** ((P + viba * np.sin(2 * np.pi * vr) + drift - 69) / 12); F[~vo | ~ok | gapm] = 0; amp = np.where(ok & ~gapm, 1.0, 0.0); amp = np.convolve(amp, np.hanning(9) / 4, 'same') * (1 + 0.10 * viba / max(vib, .01) * np.sin(2 * np.pi * vr + 0.6))
    f = np.arange(SP.shape[1]) * SR / 2 / (SP.shape[1] - 1)
    SP = SP * (1 + 0.5 * np.exp(-((f - 3000) / 700) ** 2)) ** 2      # the ring of a trained voice
    SP = SP * (amp ** 2)[:, None] + 1e-14; y = pw.synthesize(F.astype(np.float64), np.ascontiguousarray(SP), np.clip(np.ascontiguousarray(AP), 0, 1), SR, FP); return y, dict(nu=nu, cut=cut, d=d, F=F, P=P)

class Singer:
    """One singer: speaks each phrase once (kept in a cache folder), then sings it to the given notes."""
    def __init__(s, sid, cache, model, speed=0.92, **kw): s.sid, s.c, s.m, s.sp, s.kw = sid, cache, model, speed, kw; s.t = None; s.k = 0
    def speak(s, text):
        import hashlib, pathlib, sherpa_onnx
        f = pathlib.Path(s.c) / (hashlib.md5(f'{s.sid}|{s.sp}|{text}'.encode()).hexdigest() + '.npy')
        if f.exists(): return np.load(f)
        p = lambda q: f'{s.m}/{q}'
        if not s.t: s.t = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=p('duration_predictor.int8.onnx'), text_encoder=p('text_encoder.int8.onnx'), vector_estimator=p('vector_estimator.int8.onnx'), vocoder=p('vocoder.int8.onnx'), tts_json=p('tts.json'), unicode_indexer=p('unicode_indexer.bin'), voice_style=p('voice.bin')), num_threads=2)))
        g = sherpa_onnx.GenerationConfig(); g.sid = s.sid; g.num_steps = 16; g.speed = s.sp; g.extra = {'lang': 'id'}; x = np.array(s.t.generate(text, g).samples, np.float32); f.parent.mkdir(parents=True, exist_ok=True); np.save(f, x); return x
    def sing(s, song, text, notes, double=True, **kw):
        """notes: from jianpu(..., ties=True). -> (audio, start second)"""
        y, L = -1, []
        for b, d, m, tie in notes: y += 0 if tie else 1; a = song.sec(b); L.append([a, song.sec(b + d) - a, m, y])
        n = syllables(text); assert n == y + 1, f'{text}: {n} syllables, {y + 1} notes'
        t0 = L[0][0] - 0.35; N = [(a - t0, l * 0.97, m, q) for a, l, m, q in L]; s.k += 1; k = {**s.kw, **kw}; x = s.speak(text); tot = N[-1][0] + N[-1][1] + 0.35; v, info = sing(x.astype(np.float64), n, N, tot, seed=s.k, **k); s.info = info
        v = norm(v, 0.8); o = np.stack([v, v], 1)
        if double: w, _ = sing(x.astype(np.float64), n, [(a + 0.012, l, m + 0.07, q) for a, l, m, q in N], tot, seed=s.k + 500, **k); w = norm(w, 0.8); z = np.zeros(sec(0.017)); o += 0.32 * np.stack([w, np.concatenate([z, w])[:len(w)]], 1)
        return o, max(0, t0)
