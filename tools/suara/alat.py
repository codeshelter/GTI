"""Shared sound tools for building the files in suara/: loading, filters, rooms, levels, loops, packs.
Everything is plain numpy/scipy on float arrays at 44.1 kHz; stereo is (n, 2)."""
import subprocess, numpy as np
from scipy import signal
SR = 44100
rng = np.random.default_rng(1945)
def load(f, ch=1, sr=SR):
    o = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', str(ch), '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(o, np.float32).astype(np.float64); return x if ch == 1 else x.reshape(-1, ch)
def save(f, x, kbps=96, sr=SR, vbr=None):
    x = np.asarray(x, np.float32); ch = 1 if x.ndim == 1 else x.shape[1]; q = ['-q:a', str(vbr)] if vbr is not None else ['-b:a', f'{kbps}k']
    codec = ['-c:a', 'libmp3lame', *q] if str(f).endswith('.mp3') else ['-c:a', 'pcm_s16le']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-ar', str(sr), *codec, '-map_metadata', '-1', str(f)], input=np.clip(x, -1, 1).tobytes(), check=True)
db = lambda d: 10 ** (d / 20)
def sec(t): return int(round(t * SR))
def filt(x, kind, f, order=2):
    return signal.sosfilt(signal.butter(order, f, kind, fs=SR, output='sos'), x, axis=0)
lp = lambda x, f, o=2: filt(x, 'lowpass', min(f, SR * 0.49), o)
hp = lambda x, f, o=2: filt(x, 'highpass', f, o)
bp = lambda x, a, b, o=2: filt(x, 'bandpass', [a, min(b, SR * 0.49)], o)
def peak(x, f, q, g):          # one bell of an equaliser
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w)
    b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]; return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)
def rms(x): return float(np.sqrt(np.mean(np.square(x)) + 1e-20))
def norm(x, pk=0.9): return x * (pk / (np.abs(x).max() + 1e-12))
def level(x, d, pk=0.97):      # to a loudness (rms of the loud part, dB), never above the peak
    fr = sec(0.05); m = np.square(x if x.ndim == 1 else x.mean(1)); n = len(m) // fr * fr
    r = np.sqrt(m[:n].reshape(-1, fr).mean(1)) if n else np.array([rms(x)]); loud = np.sqrt(np.mean(np.sort(r)[len(r) // 2:] ** 2)) + 1e-12
    return x * min(db(d) / loud, pk / (np.abs(x).max() + 1e-12))
def fade(x, a=0.004, b=0.02):
    x = np.array(x, float); i, o = min(sec(a), len(x)), min(sec(b), len(x)); s = (slice(None), None) if x.ndim > 1 else slice(None)
    if i: x[:i] *= np.linspace(0, 1, i)[s]
    if o: x[-o:] *= (np.linspace(1, 0, o) ** 1.5)[s]
    return x
def trim(x, d=-45, pre=0.004, post=0.05):
    m = np.abs(x if x.ndim == 1 else x).max(axis=None) * db(d); e = np.abs(x) if x.ndim == 1 else np.abs(x).max(1); on = np.where(e > m)[0]
    return x[max(0, on[0] - sec(pre)):on[-1] + sec(post)]
def pitch(x, r):               # faster and higher (r > 1), like a tape
    n = int(len(x) / r); p = np.arange(n) * r; i = p.astype(int); f = p - i; i2 = np.minimum(i + 1, len(x) - 1)
    return x[i] * (1 - f if x.ndim == 1 else (1 - f)[:, None]) + x[i2] * (f if x.ndim == 1 else f[:, None])
def resample(x, r): return signal.resample(x, max(8, int(len(x) / r)), axis=0) if len(x) < 400000 else pitch(x, r)
def loop(x, n, cross=0.4):     # a seamless loop of n samples: the end melts into the start
    c = sec(cross); x = x[:n + c]; assert len(x) == n + c, (len(x), n + c); w = np.linspace(0, 1, c); a, b = np.sqrt(w), np.sqrt(1 - w)
    if x.ndim > 1: a, b = a[:, None], b[:, None]
    y = x[:n].copy(); y[:c] = x[:c] * a + x[n:n + c] * b; return y
def cfilt(x, H):               # circular filter: a loop stays a loop. H(f) -> gain
    f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(np.fft.rfft(x) * H(f), len(x))
def pan(x, p):                 # -1 left .. 1 right
    a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414 if x.ndim == 1 else x * np.array([np.cos(a), np.sin(a)]) * 1.414
def add(mix, x, t, g=1.0):
    i = sec(t); 
    if x.ndim == 1 and mix.ndim > 1: x = np.stack([x, x], 1)
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(mix) - i)
    if n > 0: mix[i:i + n] += x[:n] * g
def room(t60=1.2, bright=5000, pre=0.012, size=1.0, seed=3, ch=2, dens=1.0):   # the echo of a place
    r = np.random.default_rng(seed); n = sec(t60 * 1.1); t = np.arange(n) / SR; o = []
    for c in range(ch):
        h = r.standard_normal(n) * np.exp(-6.91 * t / t60); k = 8; parts = np.array_split(np.arange(n), k); y = np.zeros(n)
        for j in range(k): z = np.zeros(n); z[parts[j]] = h[parts[j]]; y += lp(z, max(400, bright * (1 - j / k) ** 1.6), 1)
        for _ in range(int(9 * dens)): i = int(r.uniform(0.004, 0.055) * size * SR); y[min(i, n - 1)] += r.choice([-1, 1]) * r.uniform(2, 7) * np.exp(-i / SR * 14)
        o.append(np.concatenate([np.zeros(sec(pre)), y]))
    h = np.stack(o, 1) if ch > 1 else o[0]; return h / np.sqrt(np.sum(h ** 2) / ch)
def conv(x, h):
    if h.ndim > 1 and x.ndim == 1: x = np.stack([x, x], 1)
    return signal.fftconvolve(x, h, axes=0)[:len(x)]
def wet(x, h, m): y = conv(x, h); x2 = np.stack([x, x], 1) if x.ndim == 1 and y.ndim > 1 else x; return x2 * (1 - m * 0.4) + y * m
def comp(x, th=-18, ratio=3, att=0.006, rel=0.12, make=0):
    m = np.abs(x if x.ndim == 1 else x).max(axis=1) if x.ndim > 1 else np.abs(x); hop = 64; n = len(m) // hop + 1; e = np.array([m[i * hop:(i + 1) * hop].max() if i * hop < len(m) else 0 for i in range(n)])
    a, r = np.exp(-hop / SR / att), np.exp(-hop / SR / rel); g = np.empty(n); s = 0.0
    for i, v in enumerate(e): s = a * s + (1 - a) * v if v > s else r * s + (1 - r) * v; g[i] = s
    d = 20 * np.log10(g + 1e-9); red = np.where(d > th, (th - d) * (1 - 1 / ratio), 0); c = np.interp(np.arange(len(m)), np.arange(n) * hop, db(red + make))
    return x * (c if x.ndim == 1 else c[:, None])
def limit(x, top=0.93):        # look-ahead limiter
    m = np.abs(x) if x.ndim == 1 else np.abs(x).max(1); w = 220; from scipy.ndimage import maximum_filter1d, uniform_filter1d
    e = maximum_filter1d(m, 2 * w + 1); g = uniform_filter1d(np.minimum(1, top / np.maximum(e, 1e-9)), w); return x * (g if x.ndim == 1 else g[:, None])
sat = lambda x, k=1.5: np.tanh(x * k) / np.tanh(k)
def noise(n, seed=None): return (np.random.default_rng(seed) if seed is not None else rng).standard_normal(n)
def env(n, pts):               # [(time, value), ...]
    return np.interp(np.arange(n) / SR, [p[0] for p in pts], [p[1] for p in pts])
def sweep(f, n=None):          # a phase from a frequency curve
    f = np.full(n, float(f)) if np.isscalar(f) else f; return 2 * np.pi * np.cumsum(f) / SR
