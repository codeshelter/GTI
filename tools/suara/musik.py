"""A small music desk: parts written as notes, played by the FluidR3 GM instruments (MIT) through fluidsynth, by CC0 drum and tabla
hits, or by plain numpy synths; then equaliser, echo, mix and master. Used by lagu.py."""
import os, subprocess, tempfile, pathlib, numpy as np, mido
from alat import *
SF = os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2')
HITS = pathlib.Path(os.environ.get('HITS', '.'))          # folder with the Sonic Pi CC0 samples
VCSL = pathlib.Path(os.environ.get('VCSL', '.'))
SCALE = [0, 2, 4, 5, 7, 9, 11]
def jianpu(s, key, mode=SCALE, beat=1.0, start=0.0, ties=False):
    """Number notation as Indonesian song sheets use it: 1-7, 0 = rest, ' up, , down, # b, ~ the same syllable goes on, :beats; | is only for the eye. -> [(beat, len, midi)]"""
    o, t = [], start
    for w in s.replace('|', ' ').split():
        n, _, l = w.partition(':'); L = float(eval(l)) if l else beat; k = n.strip("',#b~")
        if k != '0': m = key + mode[(int(k) - 1) % 7] + 12 * ((int(k) - 1) // 7) + 12 * n.count("'") - 12 * n.count(',') + n.count('#') - n.count('b'); o.append((t, L, m, '~' in n) if ties else (t, L, m))
        t += L
    return o, t
CH = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'M7': [0, 4, 7, 11], 'M9': [0, 4, 7, 11, 14], 'm9': [0, 3, 7, 10, 14], '9': [0, 4, 7, 10, 14], 'sus': [0, 5, 7], 'dim': [0, 3, 6], 'm7b5': [0, 3, 6, 10], '6': [0, 4, 7, 9], 'add9': [0, 4, 7, 14], 'm6': [0, 3, 7, 9], '13': [0, 4, 10, 14, 21], '7b9': [0, 4, 7, 10, 13]}
NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
def chord(c):                  # 'F#m7/B' -> (bass pitch class, root pc, intervals)
    c, _, b = c.partition('/'); r = c[:2] if len(c) > 1 and c[1] in '#b' else c[:1]; return NOTE[b or r], NOTE[r], CH[c[len(r):]]
def near(pc, lo): return lo + (pc - lo) % 12
def voicing(c, lo=52, n=4):    # a close voicing around lo, moving little from chord to chord
    _, r, iv = chord(c); ps = sorted({near((r + i) % 12, lo) for i in iv}); 
    if len(iv) > 4: ps = [p for p in ps if p % 12 != r]      # the bass plays the root
    while len(ps) < n: ps.append(ps[len(ps) - len({near((r + i) % 12, lo) for i in iv})] + 12)
    return ps[:n]
class Song:
    def __init__(s, bpm, seed=1, swing=0.0, human=0.007): s.bpm, s.sw, s.h = bpm, swing, human; s.r = np.random.default_rng(seed); s.T = {}; s.end = 0; s.warp = None
    def sec(s, b):
        if s.sw:               # late off-beat sixteenths or eighths
            g = s.sg if hasattr(s, 'sg') else 0.25; i = np.floor(b / (2 * g)); f = b / (2 * g) - i; f = f * (1 + s.sw) if f < 0.5 else 0.5 + s.sw / 2 + (f - 0.5) * (1 - s.sw); b = (i + f) * 2 * g
        return float(np.interp(b, *s.warp)) if s.warp else b * 60 / s.bpm
    def inst(s, name, prog=0, vol=1.0, pan=0.0, rev=0.15, hpf=60, lpf=18000, drum=False, kit=None, fx=None, bend=2, eq=()): s.T[name] = dict(prog=prog, vol=vol, pan=pan, rev=rev, hp=hpf, lp=lpf, drum=drum, kit=kit, fx=fx, ev=[], bend=bend, eq=eq, raw=None, mute=[])
    def n(s, name, b, d, p, v=90, loose=1.0, bends=None, cc=None):
        t = s.sec(b) + s.r.normal(0, s.h) * loose; e = s.sec(b + d); s.T[name]['ev'].append((max(0, t), max(0.03, e - s.sec(b)), p, int(np.clip(v + s.r.normal(0, 4), 1, 127)), bends, cc)); s.end = max(s.end, e)
    def raw(s, name, x, t=0.0, g=1.0):      # a ready piece of sound (voice, sample) on a part
        T = s.T[name]; T['raw'] = T['raw'] or []; T['raw'].append((t, x, g)); s.end = max(s.end, t + len(x) / SR)
    def line(s, name, notes, v=90, leg=0.95, turn=0.0, vib=0.0, loose=1.0, scoop=0.0):      # a melody, with turns and vibrato
        for b, d, p in notes:
            L = s.sec(b + d) - s.sec(b); bd = []
            if scoop: bd += [(0, -scoop), (0.07, 0)]
            if turn and L > 0.32 and s.r.random() < turn: bd += [(0.09, 0), (0.12, 2), (0.19, 2), (0.21, 0), (0.28, 0), (0.30, -2 if s.r.random() < .4 else -1), (0.36, 0)]
            if vib and L > 0.45: t0 = 0.42; bd += [(t0 + i * 0.03, vib * min(1, i / 8) * np.sin(i * 0.03 * 2 * np.pi * 5.6)) for i in range(int((L - t0) / 0.03))]
            s.n(name, b, d * leg, p, v, loose, bd or None)
    def play(s, T, total):     # one part through fluidsynth
        N = sec(total)
        if T['raw'] is not None:
            y = np.zeros((N, 2))
            for t, x, g in T['raw']: add(y, x, t, g)
            return y
        if not T['ev']: return np.zeros((N, 2))
        tpb = 960; mid = mido.MidiFile(ticks_per_beat=tpb); tr = mido.MidiTrack(); mid.tracks.append(tr); tk = lambda t: int(round(t * tpb * 2)); ev = []; c = 9 if T['drum'] else 0      # 120 bpm: 2 beats a second
        if T['drum']: ev.append((0, 0, mido.Message('program_change', channel=9, program=T['kit'] or 0)))
        else:
            ev += [(0, 0, mido.Message('program_change', channel=c, program=T['prog']))] + [(0, 1, mido.Message('control_change', channel=c, control=a, value=b)) for a, b in ((101, 0), (100, 0), (6, 12), (38, 0))]
        for t, d, p, v, bd, cc in T['ev']:
            fl = p - np.floor(p); pi = int(np.floor(p)); base = fl; pw_ = lambda x: int(np.clip(x / 12 * 8192, -8192, 8191))
            if not T['drum'] and (fl or bd or T['bend'] > 2): ev.append((tk(t), 2, mido.Message('pitchwheel', channel=c, pitch=pw_(base))))
            ev.append((tk(t), 3, mido.Message('note_on', channel=c, note=pi, velocity=v))); ev.append((tk(t + d), 1 if False else 0.5, mido.Message('note_off', channel=c, note=pi, velocity=0)))
            if bd:
                for bt, bv in bd: ev.append((tk(t + bt), 2.5, mido.Message('pitchwheel', channel=c, pitch=pw_(base + bv))))
                ev.append((tk(t + d + 0.005), 0.6, mido.Message('pitchwheel', channel=c, pitch=pw_(base))))
        ev.sort(key=lambda e: (e[0], e[1])); last = 0
        for t, _, m in ev: m.time = max(0, t - last); last = max(last, t); tr.append(m)
        tr.append(mido.MetaMessage('end_of_track', time=tpb * 6))
        with tempfile.TemporaryDirectory() as d:
            mid.save(d + '/a.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.7', '-r', str(SR), '-o', 'synth.polyphony=200', '-F', d + '/a.wav', SF, d + '/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); x = load(d + '/a.wav', 2)
        y = np.zeros((N, 2)); add(y, x, 0); return y
    def mix(s, tail=2.2, room_=dict(t60=1.5, bright=5200), loud=-14.0, duck=None, glue=True, tone=None, only=None, lead=()):
        total = s.end + tail; N = sec(total); M = np.zeros((N, 2)); S_ = np.zeros((N, 2)); stems = {}
        for k, T in s.T.items():
            if only and k not in only: continue
            x = s.play(T, total); a = np.abs(x).max()
            if a < 1e-6: continue
            m = np.sqrt(np.mean(np.square(x[np.abs(x).max(1) > a * 0.02]))); x = x * (0.1 / m)      # every part to one level first, then its own fader
            if T['hp']: x = hp(x, T['hp'])
            if T['lp'] < 17000: x = lp(x, T['lp'])
            for f, q, g in T['eq']: x = peak(x, f, q, g)
            if T['fx']: x = T['fx'](x)
            stems[k] = pan(x * T['vol'], T['pan']) / 1.414 if T['pan'] else x * T['vol']
        if duck:               # the kick pushes the rest down
            e = np.zeros(N)
            for b in duck[1]: i = sec(s.sec(b)); n = min(N - i, sec(0.28)); e[i:i + n] = np.maximum(e[i:i + n], np.linspace(1, 0, n) ** 1.3)
            for k in stems:
                if k not in duck[0]: stems[k] = stems[k] * (1 - duck[2] * e)[:, None]
        if lead:               # make room for the singer
            v = np.zeros(N)
            for k in lead:
                if k in stems: v = np.maximum(v, np.abs(stems[k]).max(1))
            from scipy.ndimage import uniform_filter1d, maximum_filter1d
            v = uniform_filter1d(maximum_filter1d((v > 0.02).astype(float), sec(0.25)), sec(0.2))
            for k in stems:
                if k not in lead and not s.T[k]['drum']: stems[k] = stems[k] * (1 - 0.22 * v)[:, None]
        for k, x in stems.items(): M += x; S_ += x * s.T[k]['rev']
        M += conv(hp(S_, 220), room(**room_)) * 1.5; M = hp(M, 28)
        if tone:
            for f, q, g in tone: M = peak(M, f, q, g)
        if glue: M = comp(M / rms(M) * 0.13, -17, 2.0, 0.012, 0.18)
        s.stems = stems; i = N - 1
        while i > 0 and np.abs(M[i]).max() < 0.0015: i -= 1
        M = fade(M[:min(N, i + sec(0.15))], 0.005, 0.5); M = M / rms(M) * db(loud); return limit(M, 0.89)
_h = {}
def hit(name, r=1.0, cut=None):
    k = (name, r, cut)
    if k not in _h:
        x = load(HITS / (name + '.flac')); x = pitch(x, r) if r != 1 else x; x = norm(trim(x, -50, 0.0, 0.02), 0.9); _h[k] = fade(x[:sec(cut)], 0.0005, min(0.05, cut / 2)) if cut else x
    return _h[k]
def saw(f, n, det=(-0.08, 0, 0.08), ph=None):     # clean sawtooth stack (no folding), f may move
    f = np.full(n, float(f)) if np.isscalar(f) else f; o = np.zeros(n)
    for i, d in enumerate(det):
        g = f * 2 ** (d / 12); p = (np.cumsum(g) / SR + (0.37 * i if ph is None else ph)) % 1; dt = g / SR; y = 2 * p - 1; a = p < dt; y[a] -= (2 * p[a] / dt[a] - (p[a] / dt[a]) ** 2 - 1); b = p > 1 - dt; u = (p[b] - 1) / dt[b]; y[b] -= (u * u + 2 * u + 1); o += y
    return o / len(det)
def square(f, n, duty=0.5, det=(0,)):
    f = np.full(n, float(f)) if np.isscalar(f) else f; return saw(f, n, det, 0.0) - np.roll(saw(f, n, det, 0.0), int(duty * SR / f.mean()))
def adsr(n, a=0.005, d=0.1, s=0.7, r=0.05):
    t = np.arange(n) / SR; L = n / SR; return np.clip(t / a, 0, 1) * np.where(t < a + d, 1 - (1 - s) * np.clip((t - a) / d, 0, 1), s) * np.clip((L - t) / r, 0, 1)
def svf(x, f, q=0.8):          # a low-pass that moves (block by block)
    y = np.zeros(len(x)); zi = None; B = 128; f = np.full(len(x), float(f)) if np.isscalar(f) else f
    zi = np.zeros((1, 2))
    for i in range(0, len(x), B):
        w0 = 2 * np.pi * min(f[i], SR * 0.45) / SR; al = np.sin(w0) / (2 * q); c = np.cos(w0); a0 = 1 + al; so = np.array([[(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, 1, -2 * c / a0, (1 - al) / a0]]); y[i:i + B], zi = signal.sosfilt(so, x[i:i + B], zi=zi)
    return y
