"""The songs of the radio, all written for this game. lagu.py OUT NAME... (see LAGU at the end); needs SF2, HITS, VCSL, VOICE, CACHE in the environment."""
import sys
from musik import *
from nyanyi import Singer
OUT = pathlib.Path(sys.argv[1]); E = os.environ
def singer(sid, **k): return Singer(sid, E['CACHE'], E['VOICE'], **k)
def vox(x):                    # the singer's channel: thin out, even out, lift the words
    x = hp(x, 140, 3); x = peak(x, 320, 1.1, -3.5); x = comp(x / (rms(x) + 1e-9) * 0.1, -24, 3.2, 0.004, 0.09); x = peak(x, 2900, 0.9, 5.0); x = peak(x, 5200, 0.8, 4.0); e = hp(x, 6500); x = x + 0.9 * e; d = int(0.118 * SR); y = np.zeros_like(x); y[d:] = lp(hp(x[:-d], 400), 3800) * 0.13; return x + y[:, ::-1]
def tr(c, k):                  # move a chord name up k half-tones
    if not k: return c
    N_ = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']; a, _, b = c.partition('/'); r = a[:2] if len(a) > 1 and a[1] in '#b' else a[:1]; o = N_[(NOTE[r] + k) % 12] + a[len(r):]; return o + ('/' + N_[(NOTE[b] + k) % 12] if b else '')
def bars(s, k=0):              # 'C | Am7 Dm7 | ...' -> [[(beat, len, chord)], ...]
    o = []
    for b in s.split('|'): c = b.split(); o.append([(i * 4 / len(c), 4 / len(c), tr(x, k)) for i, x in enumerate(c)])
    return o
def at(bar, b):                # the chord sounding at beat b of a bar
    return [c for t, l, c in bar if t <= b + 1e-6][-1]
def grid(s, name, bar, pat, note, v=90, d=0.2, step=0.25):
    for i, c in enumerate(pat):
        if c != '.': s.n(name, bar * 4 + i * step, d, note, v if c == 'x' else int(v * 1.18) if c == 'X' else int(v * 0.55))
def hits(s, name, bar, pat, sm, g=1.0, step=0.25, r=1.0, cut=None):
    for i, c in enumerate(pat):
        if c != '.': s.raw(name, hit(sm, r * (1 + s.r.normal(0, 0.004)), cut), max(0, s.sec(bar * 4 + i * step) + s.r.normal(0, 0.003)), g * (1 if c == 'x' else 1.25 if c == 'X' else 0.45) * s.r.uniform(0.9, 1.08))
def sung(s, si, lines, key, bar, two=2, **k):      # lines: [(words, notes)], each 'two' bars long
    b = bar * 4
    for w, m in lines:
        n, e = jianpu(m, key, start=b, ties=True); assert abs(e - b - two * 4) < 1e-6, (w, e - b); x, t = si.sing(s, w, n, **k); s.raw('vokal', x, t); b += two * 4
    return b / 4
def shout(s, sid, text, bar, g=0.6, speed=1.1):
    si = singer(sid, speed=speed); x = trim(si.speak(text).astype(float), -38); x = norm(x, 0.8); s.raw('sorak', np.stack([x, x], 1), s.sec(bar * 4), g)

# ------------------------------------------------------------------ Senja FM
def veteran():
    s = Song(103, 11); K = 60; si = singer(1, turn=0.12, vib=0.3)
    s.inst('vokal', vol=1.45, rev=0.30, fx=vox); s.inst('dr', drum=True, kit=8, vol=0.95, rev=0.10, hpf=35); s.inst('bas', 33, 0.95, rev=0.02, hpf=38, lpf=4200, eq=[(90, 1, 2)]); s.inst('ep', 5, 0.62, -0.25, 0.20, hpf=180); s.inst('gtr', 27, 0.34, 0.45, 0.12, hpf=350); s.inst('str', 48, 0.36, 0.0, 0.35, hpf=300); s.inst('bra', 62, 0.30, 0.2, 0.3, hpf=250); s.inst('sax', 66, 0.85, 0.05, 0.35, bend=12, hpf=130); s.inst('bel', 11, 0.28, -0.5, 0.4, hpf=400)
    V = bars('CM7 | Am7 | Dm7 | G9 | CM7 | Em7 Am7 | Dm7 | G9'); C1 = bars('FM7 | G7 | Em7 | Am7 | Dm7 | G7 | CM7 | C7'); C2 = bars('FM7 | G7 | Em7 | Am7 | Dm7 | G7 | CM7 | CM7'); I = bars('FM7 | G7 | Em7 | Am7')
    form = [('i', I), ('v', V), ('c', C1), ('c', C2), ('s', C1), ('c', C2), ('o', I + bars('FM7 | CM9'))]; b = 0; pos = {}
    for nm, ch in form:
        pos.setdefault(nm, b)
        for i, bar in enumerate(ch):
            B = b + i; last = nm == 'o' and i == len(ch) - 1; big = nm in 'cs'; fill = i == len(ch) - 1 and not last
            if last:
                _, r, _ = chord(bar[0][2]); s.n('bas', B * 4, 4, 36 + r, 90); [s.n('ep', B * 4 + j * 0.06, 4, p, 78) for j, p in enumerate(voicing(bar[0][2], 55, 4))]; s.n('dr', B * 4, 1, 49, 80); s.n('dr', B * 4, 1, 36, 100); continue
            grid(s, 'dr', B, 'x..x..x...x.....' if i % 2 else 'x.....x...x..x..', 36, 104); grid(s, 'dr', B, '....X.......X...' if not fill else '....X..o.o..X.xX', 38, 98)
            grid(s, 'dr', B, 'xoxoxoxoxoxoxoxo' if big else 'x.x.x.x.x.x.x.x.', 42, 66); 
            if big: grid(s, 'dr', B, '..x...x...x...x.', 46, 54); grid(s, 'dr', B, 'o.x.o.x.o.x.o.x.', 54, 42)
            if i == 0: s.n('dr', B * 4, 1, 49, 96)
            if fill: grid(s, 'dr', B, '........x.x.....', 47, 84); grid(s, 'dr', B, '...........xx...', 45, 88)
            for t, l, c in bar:
                bs, r, iv = chord(c); R = near(bs, 33); f = near((r + 7) % 12, R); nx = ch[(i + 1) % len(ch)][0][2]; ap = near(chord(nx)[0], 33) - 1
                if l == 4:
                    for bt, d, p, v in ((0, .7, R, 104), (.75, .2, R, 78), (1.5, .45, R + 12, 92), (2, .3, R, 88), (2.5, .45, f, 94), (3, .3, R + 12, 84), (3.5, .4, ap if ap != R else f, 90)): s.n('bas', B * 4 + bt, d, p, v)
                else: s.n('bas', B * 4 + t, .7, R, 102); s.n('bas', B * 4 + t + 1, .4, R + 12, 88); s.n('bas', B * 4 + t + 1.5, .4, f, 88)
                vo = voicing(c, 55, 4)
                for bt, d, v in (((0, 1.4, 78), (1.5, .4, 70), (2.5, 1.3, 80)) if l == 4 else ((0, 1.2, 78), (1.5, .4, 72))):
                    for p in vo: s.n('ep', B * 4 + t + bt, d, p, v)
                if nm in 'csi': [s.n('str', B * 4 + t, l, p + 12, 62) for p in vo[1:]]
            g = '.xX..xX.x.X..xX.' if i % 2 == 0 else '.xX..x.Xx.X.xxX.'
            for j, c in enumerate(g):
                if c != '.': [s.n('gtr', B * 4 + j / 4, 0.10 if c == 'x' else 0.2, p + 12, 58 if c == 'x' else 84, loose=.5) for p in voicing(at(bar, j / 4), 55, 3)]
            if nm == 'c' and i % 4 == 3: [s.n('bra', B * 4 + 2.5 + q, .3 if q < 1 else .5, p + 12, 92) for q in (0, .75) for p in voicing(at(bar, 3), 55, 3)]
            if nm in 'iv' and i % 2 == 1:
                for j, p in enumerate((voicing(bar[-1][2], 67, 4) * 2)[:6]): s.n('bel', B * 4 + 2 + j * 0.25, .6, p + 12, 58 - j * 3)
        b += len(ch)
    verse = [('Lampu kota satu-satu menyala', '0:.5 5,:.5 5,:.5 6,:.5 1:.5 1:.5 2:.5 3:1 2:.5 1:.5 6,:.5 1:1.5 0:.5'), ('Kuhirup udara sisa hujan sore', '0:.5 6,:.5 1:.5 2:.5 3:.5 3:.5 5:.5 3:1 2:.5 2:.5 3:.5 3:.5 2:1.5'), ('Motor-motor pulang bawa cerita', '0:.5 5,:.5 5,:.5 6,:.5 1:.5 1:.5 2:.5 3:1 5:.5 3:.5 2:.5 3:1.5 0:.5'), ('Aku pelan-pelan, masih ingat kamu', '0:.5 2:.5 2:.5 3:.5 5:.5 3:.5 2:.5 1:1 1:.5 2:.5 3:.5 2:.5 5:1.5')]
    A = [('Pulang lewat Veteran', "6:1 6:.5 1':1 6:.5 5:.5 3:.5 5:3 0:1"), ('angin malam di tangan', '5:1 5:.5 6:1 5:.5 3:.5 2:.5 3:3 0:1'), ('kalau macet, biarlah', '2:1 3:.5 5:1 6:.5 5:.5 3:.5 5:3 0:1'), ('ku punya lagu di jalan', '0:.5 3:.5 3:.5 5:.5 6:.5 5:.5 3:.5 2:.5 1:3 0:1')]
    B_ = [('Pulang, pulang, pelan saja', "6:1 6:.5 1':1 1':.5 1':.5 2':.5 7:1 5:2 0:1"), ('langit jingga belum padam', '5:1 5:.5 6:1 5:.5 5:.5 3:.5 2:1 3:2 0:1'), ('kalau kamu masih di sana', '2:.5 2:.5 3:.5 5:1 3:.5 2:.5 1:.5 2:1 5:2 0:1'), ('tunggu aku, tunggu aku', '0:.5 3:.5 3:.5 5:.5 3:.5 2:.5 1:.5 6,:.5 1:3 0:1')]
    sung(s, si, verse, K, pos['v']); sung(s, si, A + B_, K, pos['c']); sung(s, si, B_, K, pos['s'] + 8)
    sx, _ = jianpu("0:1 5:.5 6:.5 1':1 6:.5 5:.5 | 5:.5 4:.5 2:1 0:.5 2:.5 3:.5 5:.5 | 5:1.5 3:.5 2:1 7,:1 | 1:2 0:.5 1:.5 2:.5 3:.5 | 4:1 4:.5 6:1 1':.5 6:.5 4:.5 | 5:1.5 4:.5 3:.5 2:.5 7,:.5 2:.5 | 3:2.5 0:.5 5:.5 6:.5 | 1':1 7b:.5 6:.5 5:1 4:1", K, start=pos['s'] * 4); s.line('sax', sx, 98, 0.96, vib=0.25, scoop=0.6)
    sx, _ = jianpu("0:2 5:.5 6:.5 1':1 | 7:1.5 5:.5 2:2 | 0:1 5:.5 6:.5 5:1 3:1", K, start=0); s.line('sax', sx, 88, 0.96, vib=0.25, scoop=0.6)
    return s, dict(lead=('vokal', 'sax'), room_=dict(t60=1.3, bright=6500), loud=-14.5, tone=[(230, .8, -1.5), (9000, .6, 2.0)])
def payung():
    s = Song(75, 12, human=0.011); K = 50; si = singer(5, turn=0.1, vib=0.35)
    s.inst('vokal', vol=1.5, rev=0.34, fx=vox); s.inst('gt', 25, 0.72, -0.3, 0.18, hpf=110); s.inst('pn', 0, 0.55, 0.3, 0.25, hpf=120); s.inst('bas', 35, 0.8, rev=0.03, hpf=38, lpf=3000); s.inst('str', 49, 0.50, 0, 0.45, hpf=220); s.inst('dr', drum=True, kit=40, vol=0.55, rev=0.18, hpf=40); s.inst('vio', 40, 0.62, 0.1, 0.5, bend=12, hpf=200)
    V = bars('D | A/C# | Bm7 | G | D/F# | Em7 | G | A7'); C = bars('G | A | F#m7 | Bm7 | Em7 | A7 | D | D7'); C2 = bars('G | A | F#m7 | Bm7 | Em7 | A7 | D | Dadd9'); b = 0; pos = []
    for nm, ch in (('i', bars('D | A/C# | Bm7 | G')), ('v', V), ('c', C), ('s', bars('G | A | F#m7 | Bm7')), ('c', C2), ('o', bars('Gadd9 | Dadd9'))):
        pos.append(b)
        for i, bar in enumerate(ch):
            B = b + i; c = bar[0][2]; bs, r, _ = chord(c); R = near(bs, 33); vo = voicing(c, 54, 4); end = nm == 'o' and i == 1
            if end: [s.n('gt', B * 4 + j * .09, 5, p, 76) for j, p in enumerate([R + 12] + vo)]; s.n('bas', B * 4, 4, R, 80); s.n('pn', B * 4 + .5, 4, vo[-1] + 12, 50); continue
            for j, p in enumerate([R + 12, vo[1], vo[2], vo[3], vo[1] + 12, vo[3], vo[2], vo[1]]): s.n('gt', B * 4 + j * .5, 1.2, p, 82 if j in (0, 4) else 66)
            s.n('bas', B * 4, 1.9, R, 88); s.n('bas', B * 4 + 2, 1.4, near((r + 7) % 12, R - 5) if i % 2 else R, 76); 
            if nm != 'i': [s.n('pn', B * 4 + t, 1.8, p + (12 if nm in 'cs' else 0), 62) for t in (0, 2) for p in vo[:3]]; grid(s, 'dr', B, 'x.......x.x.....' if nm in 'cs' else 'x.........x.....', 36, 78); grid(s, 'dr', B, '....x.......x...', 38 if nm in 'cs' else 37, 64); grid(s, 'dr', B, 'x.o.x.o.x.o.x.o.', 42 if nm == 'v' else 51, 48)
            if nm in 'cso': [s.n('str', B * 4, 4, p + 12, 66) for p in vo]; s.n('str', B * 4, 4, R + 12, 60)
            if i == 0 and nm in 'cs': s.n('dr', B * 4, 2, 49, 62)
        b += len(ch)
    sung(s, si, [('Hujan turun di depan warung', '0:.5 5,:.5 1:.5 2:.5 3:1 2:.5 1:.5 2:.5 3:.5 2:2 0:1'), ('payungku cuma ada satu', '0:.5 6,:.5 1:.5 1:.5 2:1 1:.5 6,:.5 1:.5 2:.5 1:2 0:1'), ('kamu tertawa, sepatumu basah', '0:.5 5,:.5 1:.5 2:.5 3:.5 3:.5 5:.5 3:.5 2:.5 3:.5 2:.5 2:1.5 0:1'), ('lalu kita jalan berdua', '0:.5 4:.5 4:.5 3:.5 4:1 3:.5 2:.5 1:.5 2:.5 2:2 0:1')], K, pos[1])
    CH_ = [('Biar hujan terus turun', "6:1 6:.5 6:.5 5:.5 6:.5 1':1 6:.5 5:2.5 0:1"), ('jalan ini jangan selesai', '0:.5 5:.5 5:.5 5:.5 3:.5 5:.5 6:.5 5:.5 2:.5 3:2.5 0:1'), ('satu payung, dua bahu', '2:1 2:.5 3:.5 4:.5 5:.5 6:1 5:.5 2:2.5 0:1'), ('basah sedikit tak mengapa', '0:.5 3:.5 3:.5 2:.5 1:.5 2:.5 3:.5 5:.5 2:.5 1:2.5 0:1')]
    sung(s, si, CH_, K, pos[2]); sung(s, si, CH_, K, pos[4])
    v, _ = jianpu("6:1.5 1':.5 2':1 1':1 | 1':.5 7:.5 5:3 | 5:1 6:.5 5:.5 3:2 | 2:.5 3:.5 2:1 1:2", K + 24, start=pos[3] * 4); s.line('vio', v, 88, 0.98, vib=0.3, turn=0.3, scoop=0.4); v, _ = jianpu("0:2 3':1 2':1 | 1':1 7:1 5:2 | 6:1 7:.5 1':.5 5:2 | 6:2 5:2", K + 12, start=0); s.line('vio', v, 70, 0.98, vib=0.3, scoop=0.4)
    return s, dict(lead=('vokal', 'vio'), room_=dict(t60=1.9, bright=5000), loud=-15.5, tone=[(250, .8, -1.5), (8000, .6, 2)])

# ------------------------------------------------------------------ Radio Kirana: dangdut and koplo
GD = {'D': ('tabla_ghe2', 1.0), 'd': ('tabla_ghe5', 0.7), 'T': ('tabla_tas1', 0.75), 't': ('tabla_ke1', 0.55), 'n': ('tabla_na', 0.6), 'u': ('tabla_tun1', 0.7), 'e': ('tabla_te1', 0.5), 'r': ('tabla_re', 0.5)}
KOPLO = ['D.tnD.t.D.tnD.Tt', 'D.tnD.t.DdtnD.TT', 'DdtnD.t.D.tnDdTt']; DANG = ['D...n.t.....d.D.'.replace(' ', ''), 'D...n.t...u.d.D.']; ROLL = ['uuunuuunTTnnDdDT', 'D.TTD.TTununDDDD', 'nnuunnuuTTTTD.D.']
def gendang(s, B, pat, g=1.0):
    for i, c in enumerate(pat):
        if c in GD: sm, v = GD[c]; s.raw('gd', hit(sm, (0.84 if c in 'Dd' else 0.92) * (1 + s.r.normal(0, 0.006))), max(0, s.sec(B * 4 + i / 4) + s.r.normal(0, 0.004)), g * v * s.r.uniform(0.85, 1.1))
def dangdut(name, bpm, K, sid, seed, form, koplo_from, intro, inter, seri, ci=()):
    s = Song(bpm, seed, human=0.006); si = singer(sid, turn=0.55, vib=0.5); k = K % 12
    s.inst('vokal', vol=1.5, rev=0.30, fx=vox); s.inst('gd', vol=1.15, rev=0.13, hpf=45, eq=[(95, 1, 3), (3500, 1, 2)]); s.inst('dr', drum=True, kit=0, vol=0.42, rev=0.1, hpf=300); s.inst('kd', drum=True, kit=16, vol=0.5, rev=0.03, hpf=35); s.inst('bas', 33, 1.0, rev=0.02, hpf=38, lpf=3600); s.inst('org', 16, 0.34, -0.35, 0.18, hpf=250); s.inst('gtr', 27, 0.36, 0.4, 0.12, hpf=300); s.inst('mel', 30, 0.42, 0.25, 0.3, bend=12, hpf=200, lpf=7000); s.inst('sul', 73, 0.85, -0.1, 0.38, bend=12, hpf=250); s.inst('str', 50, 0.34, 0.1, 0.35, hpf=300); s.inst('sorak', vol=0.55, rev=0.35, hpf=250); b = 0; pos = []
    for nm, ch in form:
        pos.append(b); ch = bars(ch, k)
        for i, bar in enumerate(ch):
            B = b + i; fast = B >= koplo_from; end = nm == 'o' and i == len(ch) - 1
            if end: _, r, _ = chord(bar[0][2]); [s.n('org', B * 4, 2.5, p, 90) for p in voicing(bar[0][2], 55, 4)]; s.n('bas', B * 4, 2, 33 + (r - 9) % 12, 100); gendang(s, B, 'D'); s.n('dr', B * 4, 2, 49, 96); continue
            gendang(s, B, ROLL[(B // 4) % 3] if i % 4 == 3 else (KOPLO[i % 3] if fast else DANG[i % 2]))
            grid(s, 'dr', B, 'xoXoxoXoxoXoxoXo' if fast else 'x.X.x.X.x.X.x.X.', 54, 66); grid(s, 'dr', B, '..x...x...x...x.', 42, 62)
            if fast: grid(s, 'kd', B, 'x...x...x...x...' if nm != 'v' else 'x.......x.......', 36, 96); grid(s, 'kd', B, '....x.......x...', 38, 70)
            if i % 8 == 0: s.n('dr', B * 4, 1, 49, 88)
            for t, l, c in bar:
                bs, r, _ = chord(c); R = near(bs, 31); f = near((r + 7) % 12, R - 5)
                pat = ((0, .9, R, 106), (1.5, .4, R, 92), (2, .9, f, 98), (3, .4, R, 92), (3.5, .4, R + 12, 88)) if fast else ((0, 1.3, R, 106), (1.5, .4, f, 88), (2, .8, R, 90), (3, .45, R + 12, 96), (3.5, .45, f, 92))
                for bt, d, p, v in pat:
                    if bt < l: s.n('bas', B * 4 + t + bt, d, p, v)
                vo = voicing(c, 57, 3)
                for q in np.arange(0, l, 1): [s.n('gtr', B * 4 + t + q + .5, .16, p + 12, 88, loose=.5) for p in vo]; [s.n('org', B * 4 + t + q + .5, .22, p, 80) for p in vo]
                if nm in 'ci': [s.n('str', B * 4 + t, l, p + 12, 66) for p in vo]
        b += len(ch)
    for (nm, _), p in zip(form, pos):
        if nm in seri: sung(s, si, seri[nm], K, p)
    l, _ = jianpu(intro, K + (12 if K < 57 else 0), start=pos[0] * 4); s.line('sul', l, 98, 0.95, turn=0.45, vib=0.4, scoop=0.5); l, _ = jianpu(inter, K + (12 if K < 57 else 0), start=pos[3] * 4); s.line('mel', l, 100, 0.95, vib=0.3, scoop=1.0)
    for i, p in enumerate(pos):       # the flute answers the singer
        if form[i][0] in 'vwc':
            for q, a in enumerate(ci): l, _ = jianpu(a, K + (12 if K < 57 else 0), start=(p + 1 + 2 * q) * 4 + 2); s.line('sul', l, 74, 0.9, turn=0.3)
    return s, pos, dict(lead=('vokal', 'sul', 'mel'), room_=dict(t60=1.0, bright=6000), loud=-13.5, tone=[(260, .8, -1.5), (9000, .6, 2.5)])
def cicilan():
    v, c = 'Am | Am | Dm | Am | G | C | E7 | Am', 'F | G | Em | Am | Dm | G | E7 | Am'
    V1 = ['6,:.5 6,:.5 1:.5 2:.5 3:1 3:1 2:.5 3:3 0:.5', '4:.5 4:.5 3:.5 2:.5 4:1 3:.5 2:.5 3:3 0:1', '2:.5 2:.5 3:.5 5:.5 5:1 3:.5 2:.5 3:3 0:1', '3:.5 3:.5 2:.5 1:.5 7,:1 1:.5 7,:.5 6,:3 0:1']
    C = list(zip(['Aduh, Mas, jangan ngebut dulu', 'belum lunas motormu itu', 'goyang dulu, lupa dulu', 'besok kita bayar lagi'], ["6:.5 6:.5 1':1 6:.5 5:.5 6:.5 5:.5 3:.5 5:2.5 0:1", '5:.5 5:.5 6:.5 5:.5 3:.5 2:.5 3:.5 5:.5 3:3 0:1', '4:.5 4:.5 6:1 5:.5 4:.5 3:.5 4:.5 2:3 0:1', "3:.5 3:.5 5#:1 7:.5 1':.5 7:.5 5#:.5 6:3 0:1"]))
    s, p, o = dangdut('cicilan', 128, 60, 3, 21, [('i', 'Am | G | F | E7 | Am | G | F E7 | Am'), ('v', v), ('c', c), ('i', 'Am | G | F | E7 | Dm | Am | E7 | Am'), ('w', v), ('c', c), ('c', c), ('o', 'E7 | Am')], 0,
      "3':1 2':.25 3':.25 2':.5 1':.5 7:.5 6:1 | 7:.5 2':.5 7:.5 5:.5 5:2 | 6:.5 1':.5 4':1 3':.5 2':.5 1':.5 6:.5 | 7:1 5#:.5 7:.5 3':2 | 3':.5 6':1 5':.5 3':.5 2':.5 1':.5 3':.5 | 2':.5 7:.5 5:1 2':1 7:1 | 1':.5 6:.5 4:1 5#:.5 7:.5 2':.5 7:.5 | 6:3 0:1", "6:.5 1':.5 3':1 2':.5 1':.5 7:.5 1':.5 | 2':.5 7:.5 5:1 0:.5 5:.5 7:.5 2':.5 | 1':.5 6:.5 4:1 4:.5 6:.5 1':.5 2':.5 | 3':1.5 2':.25 1':.25 7:1 5#:1 | 4':1 3':.5 2':.5 4':1 2':1 | 3':1 1':.5 6:.5 3:2 | 7:.5 1':.5 7:.5 5#:.5 3:.5 5#:.5 7:.5 2':.5 | 6:2 0:2",
      dict(v=list(zip(['Tanggal satu uang datang', 'tanggal dua sudah hilang', 'motor baru di halaman', 'cicilannya tiga tahun'], V1)), w=list(zip(['Bensin naik, cabai naik', 'gaji masih jalan kaki', 'kalau cinta, sabar dulu', 'tunggu akhir bulan nanti'], V1)), c=C), ("0:1.5 3':.25 2':.25", "0:1 6:.25 1':.25 2':.25 3':.25", "0:1 5:.25 6:.25 1':.25 2':.25"))
    for t, b in (('Ayo goyang!', p[0] + 3.5), ('Asyik!', p[2] + 7.4), ('Jempolnya mana?', p[3] + 3.4), ('Mainkan, Mas!', p[3] - .5), ('Sekali lagi!', p[6] - .6)): shout(s, 7, t, b)
    return s, o
def berlubang():
    v, c = 'Am | Dm | G | C | F | Dm | E7 | Am', 'Dm | G | C | Am | F | Dm | E7 | Am'
    V1 = ['3:.5 3:.5 3:.5 2:.5 1:.5 2:.5 3:1 4:.5 3:.5 2:2 0:1', '2:.5 2:.5 2:.5 1:.5 7,:.5 1:.5 2:1 3:.5 3:2.5 0:1', '4:.5 4:.5 3:.5 4:.5 6:1 4:1 3:.5 2:2.5 0:1', '3:.5 3:.5 4:.5 3:.5 2:1 7,:1 1:.5 6,:2.5 0:1']
    C = list(zip(['Pelan, pelan, pelan saja', 'hidup juga banyak lubangnya', 'jatuh sekali, bangun lagi', 'yang penting kita bersama'], ['6:1 6:.5 5:1 4:.5 4:.5 3:.5 4:.5 2:2.5 0:1', '3:.5 3:.5 5:.5 3:.5 5:.5 6:.5 5:1 5:.5 3:2.5 0:1', "6:.5 6:.5 1':.5 6:.5 5:1 4:.5 6:.5 5:.5 4:2.5 0:1", "3:.5 3:.5 5#:.5 7:.5 1':1 7:1 5#:.5 6:2.5 0:1"]))
    s, p, o = dangdut('berlubang', 98, 53, 7, 22, [('i', 'Am | F | E7 | Am'), ('v', v), ('c', c), ('i', 'Am | F | E7 | Am'), ('w', v), ('c', c), ('o', 'E7 | Am')], 28,
      "0:.5 3:.5 6:1 7:.25 1':.25 7:.5 6:.5 3:.5 | 4:.5 6:.5 1':1 7:.25 1':.25 7:.25 6:.25 5:1 | 5#:1 7:.5 2':.5 1':.5 7:.5 5#:1 | 6:3 0:1", "6:.5 1':.5 3':1.5 2':.5 1':1 | 1':.5 2':.5 1':.5 6:.5 4:2 | 7:.5 1':.5 7:.5 5#:.5 3:1 5#:1 | 6:2 0:2",
      dict(v=list(zip(['Jalan kampungku banyak lubangnya', 'kena satu, masuk ke dua', 'kalau hujan jadi kolam', 'ikan lele numpang lewat'], V1)), w=list(zip(['Kutanam pisang di tengah jalan', 'biar dilihat orang kota', 'pisangnya sudah berbuah', 'jalannya masih begitu'], V1)), c=C), ("0:1 1':.25 7:.25 6:.5", "0:1 3':.25 2':.25 1':.5", "0:1 6:.25 5:.25 4:.5"))
    for t, b in (('Awas, lubang!', p[1] - .6), ('Kiri! Kanan!', p[3] + 2.4), ('Koplo, Mas!', p[5] - .6), ('Asyik!', p[5] + 3.5)): shout(s, 5, t, b)
    return s, o

# ------------------------------------------------------------------ Tempo Doeloe: keroncong
def petik(f, d=0.7, bright=0.5, seed=0, damp=0.996):      # a plucked string
    n = sec(d); N_ = int(SR / f); r = np.random.default_rng(seed); ex = lp(r.uniform(-1, 1, N_), 2500 + 9000 * bright, 1); x = np.zeros(n); x[:N_] = ex; b = [1]; a = np.zeros(N_ + 2); a[0] = 1; a[N_] = -damp * (1 - 0.5 * (1 - bright) * 0.9); a[N_ + 1] = -damp * (0.5 * (1 - bright) * 0.9); y = signal.lfilter(b, a, x); return fade(norm(y, 0.8), 0.0005, 0.08)
def tua(x):                    # an old disc on an old wireless set
    m = bp(x, 170, 4300, 2); m = peak(m, 1500, 1, 4); m = sat(m / np.abs(m).max() * 1.5, 1.3); m = m.mean(1); r = np.random.default_rng(4); n = len(m); t = np.arange(n) / SR; w = np.arange(n) + 24 * np.sin(2 * np.pi * 0.55 * t) + 6 * np.sin(2 * np.pi * 4.1 * t); m = np.interp(w, np.arange(n), m); c = np.zeros(n); k = r.integers(0, n, n // 5200); c[k] = r.normal(0, 1, len(k)) * r.uniform(.1, 1, len(k)) ** 3; c = bp(c, 900, 7000); h = bp(r.standard_normal(n), 500, 6000); return m / rms(m) * 0.13 + c / np.abs(c).max() * 0.10 + h * 0.0035
def keroncong(seed, bpm, K, ch, parts, vocal=None, mel=(), pelog=False):
    s = Song(bpm, seed, human=0.012); k = K % 12; s.inst('vokal', vol=1.5, rev=0.3, fx=vox); s.inst('cak', vol=0.42, pan=0.45, rev=0.12, hpf=500); s.inst('cuk', vol=0.5, pan=-0.45, rev=0.12, hpf=300); s.inst('gt', 24, 0.55, 0.2, 0.15, hpf=100); s.inst('cel', 45, 0.9, -0.15, 0.12, hpf=60); s.inst('bas', 32, 0.9, rev=0.05, hpf=40, lpf=2500); s.inst('fl', 73, 0.72, 0.25, 0.4, bend=12, hpf=300); s.inst('vi', 40, 0.66, -0.25, 0.42, bend=12, hpf=220); B = bars(ch, k)
    mf = lambda p: 440 * 2 ** ((p - 69) / 12); cache = {}
    def pk(p, d, br): q = (p, d, br); cache.setdefault(q, petik(mf(p), d, br, p)); return cache[q]
    for i, bar in enumerate(B):
        end = i == len(B) - 1
        for t, l, c in bar:
            bs, r, _ = chord(c); R = near(bs, 31); f = near((r + 7) % 12, R - 5); vo = voicing(c, 60, 3)
            if end: [s.n('gt', i * 4 + j * .1, 4, p - 12, 76) for j, p in enumerate([R + 24] + vo)]; s.n('bas', i * 4, 3, R, 88); [s.raw('cuk', pk(p + 7 - 7, 1.2, .5), s.sec(i * 4 + j * .1), .5) for j, p in enumerate(vo)]; continue
            for q in np.arange(0, l, 2): s.n('bas', i * 4 + t + q, 1.2, R if q % 4 == 0 else f, 92)
            for q in np.arange(0, l, .5):       # cuk on the beat, cak between: the "crong"
                h = (q / .5) % 2; 
                for j, p in enumerate(vo): s.raw('cuk', pk(p + 12, .5, .35), max(0, s.sec(i * 4 + t + q + j * .018) + s.r.normal(0, .004)), .7 if h == 0 else .45)
                s.raw('cak', pk(vo[int(q * 2) % 3] + 24, .28, .8), max(0, s.sec(i * 4 + t + q + .25) + s.r.normal(0, .004)), .8)
                if q % 1 == .5: s.raw('cak', pk(vo[(int(q * 2) + 1) % 3] + 24, .22, .8), max(0, s.sec(i * 4 + t + q + .125)), .5)
            z = [R + 12, f + 12, vo[0] - 12, f + 12]
            for q, g, p in ((0, 96, 0), (.66, 70, 1), (1, 84, 2), (1.5, 70, 3), (2, 92, 0), (2.33, 64, 1), (2.66, 72, 2), (3, 84, 3), (3.5, 74, 1)):
                if q < l: s.n('cel', i * 4 + t + q, .3, z[p], g)
            run = [vo[0] - 12, vo[1] - 12, vo[2] - 12, vo[0], vo[1], vo[0], vo[2] - 12, vo[1] - 12]
            for q in range(int(l * 2)): s.n('gt', i * 4 + t + q * .5, .7, run[(q + i) % 8] - 0, 70 if q % 2 else 82)
    for nm, st, j in mel: l, _ = jianpu(j, K + (12 if K < 64 else 0), start=st * 4); s.line(nm, l, 86, 0.97, turn=0.6, vib=0.35, scoop=0.35)
    if vocal: si = singer(vocal[0], turn=0.5, vib=0.45, speed=0.85); [sung(s, si, L, K, st) for st, L in vocal[1]]
    return s, dict(lead=('vokal', 'fl', 'vi'), room_=dict(t60=1.1, bright=4200), loud=-16, post=tua)
def pelabuhan():
    A = [('Bulan naik di pelabuhan', '0:1 5,:.5 1:.5 3:1 3:.5 2:.5 3:.5 5:.5 6:.5 5:2 0:.5'), ('perahu tidur di air tenang', '0:1 5:.5 5:.5 4:1 4:.5 3:.5 4:.5 3:.5 2:.5 1:.5 2:2'), ('angin membawa bau garam', '0:1 2:.5 3:.5 4#:1 4#:.5 3:.5 4#:.5 5:.5 6:2.5 0:.5'), ('dan lagu lama dari seberang', '0:1 5:.5 6:.5 7:1 6:.5 5:.5 4:.5 5:.5 4:.5 3:.5 2:2')]
    Z = [('Tuan berlayar terlalu jauh', "0:1 4:.5 5:.5 6:1 6:.5 5:.5 6:.5 1':.5 1':.5 6:.5 6:2"), ('lampu di jendela kujaga', '0:1 5:.5 5:.5 3:1 5:.5 3:.5 3:.5 2:.5 1#:.5 3:2 0:.5'), ('bila ombak membawa pulang', '0:1 2:.5 3:.5 4#:1 6:.5 4#:.5 5:.5 4:.5 3:.5 2:2 0:.5'), ('bulan masih di pelabuhan', '0:1 5,:.5 1:.5 3:1 2:.5 1:.5 2:.5 1:.5 7,:.5 1:2.5')]
    v = 'C | C | G7 | G7 | D7 | D7 | G7 | G7'; w = 'F | F | C | A7 | D7 | G7 | C | C'
    return keroncong(31, 82, 60, 'F | G7 | C A7 | D7 G7 | ' + v + ' | ' + w + ' | ' + w + ' | G7 | C6', 4, (0, [(4, A + Z), (28, Z[2:] if False else [])] if False else [(4, A + Z)]), [
      ('fl', 0, "0:.5 6:.25 1':.25 4':1 3':.5 2':.5 1':.5 6:.5 | 7:.5 2':.5 5':1 4':.5 3':.5 2':1 | 3':.5 5':.5 3':.5 1':.5 2':.25 3':.25 2':.25 1#':.25 6:1 | 2':.5 4#:.5 6:.5 1':.5 7:.5 2':.5 5:1"), ('vi', 5, "0:2.5 5:.5 6:.5 5:.5"), ('fl', 7, "0:2.5 5':.25 4':.25 3':.5 2':.5"), ('vi', 9, "0:3 6:.25 7:.25 1':.25 2':.25"), ('fl', 11, "0:2.5 2':.5 4':.5 3':.5"), ('vi', 13, "0:3 1':.5 6:.5"), ('fl', 15, "0:3 5':.25 3':.25 1#':.25 3':.25"), ('vi', 17, "0:3 4':.5 2':.5"),
      ('vi', 20, "6:2 4:.5 6:.5 1':1 | 1':1.5 7:.25 6:.25 5:.5 4:.5 6:1 | 5:1 3:.5 5:.5 1':2 | 6:.5 1#':.5 3':1 2':.5 1#':.5 6:1 | 2':1.5 1':.25 2':.25 4#:1 6:1 | 7:1 2':.5 4':.5 3':.5 2':.5 7:1 | 1':2 5:1 3:1 | 1:3 0:1"), ('fl', 22, "0:2 5':.5 3':.5 6':.5 5':.5 | 3':2 0:2"), ('fl', 26, "0:1 5':.5 3':.5 1':.5 3':.5 5':1 | 0:1 1':.5 2':.5 3':1 1':1"), ('vi', 28, "2':.5 4':.5 2':.5 7:.5 5:1 7:1 | 1':4")])
def melati():
    a = "0:1 3:.5 4:.5 5:1 7:.5 5:.5 | 1':1.5 7:.25 1':.25 7:.5 5:.5 4:1 | 5:.5 4:.5 3:1 4:.5 5:.5 7:1 | 5:3 0:1 | 0:1 1':.5 7:.5 3':1 1':.5 7:.5 | 5:1.5 7:.25 5:.25 4:.5 3:.5 1:1 | 3:.5 4:.5 5:1 4:.5 3:.5 7,:1 | 1:3 0:1"; b = "0:.5 4:.5 5:.5 7:.5 1':1 7:1 | 5:1 7:.5 1':.5 3':2 | 4':.5 3':.5 1':1 7:.5 5:.5 7:1 | 1':3 0:1 | 0:.5 3':.5 1':.5 7:.5 5:1 4:1 | 5:.5 7:.5 5:.5 4:.5 3:2 | 4:.5 5:.5 4:.5 3:.5 1:1 7,:1 | 1:3 0:1"
    c = 'C | C | F | C | C | F C | G7 | C'; d = 'F | C | F G7 | C | C | F C | G7 | C'
    return keroncong(32, 76, 59, ' | '.join(['C | F G7', c, c, d, c, 'G7 | C6']), 2, None, [('vi', 0, "0:1 5:.5 7:.5 1':1 7:1 | 5:1 4:.5 5:.5 7:2"), ('fl', 2, a), ('vi', 10, a), ('fl', 13, "0:2 5':.5 7:.5 1':1"), ('fl', 17, "0:1 7:.25 1':.25 3':.5 1':2"), ('fl', 18, b), ('vi', 21, "0:2 3':.5 1':.5 7:1"), ('vi', 26, a), ('fl', 29, "0:1.5 5':.25 4':.25 3':.5 1':.5 7:1"), ('fl', 33, "0:1 3':.5 4':.5 5':2"), ('fl', 34, "4':.5 3':.5 1':.5 7:.5 5:1 7:1 | 1':4")])

# ------------------------------------------------------------------ Lofi Warung
def dusty(x): n = len(x); t = np.arange(n) / SR; w = np.arange(n) + 40 * np.sin(2 * np.pi * 0.42 * t) + 9 * np.sin(2 * np.pi * 3.1 * t); y = np.stack([np.interp(w, np.arange(n), x[:, c]) for c in (0, 1)], 1); z = lp(sat(y / (np.abs(y).max() + 1e-9) * 1.6, 1.4), 5200, 1); return z * (rms(x) / (rms(z) + 1e-9))
def lofi(seed, bpm, prog, melody, lead, rain, K=60):
    s = Song(bpm, seed, swing=0.16, human=0.012); s.inst('ep', 4, 0.85, -0.1, 0.25, hpf=120, fx=dusty); s.inst('bas', 32, 0.95, rev=0.02, hpf=38, lpf=1400); s.inst('dr', vol=1.0, rev=0.10, hpf=35, lpf=9000); s.inst('mel', lead, 0.55, 0.2, 0.4, bend=12, hpf=250, fx=dusty); s.inst('gt', 26, 0.4, -0.45, 0.3, hpf=200, fx=dusty); s.inst('pad', 89, 0.22, 0, 0.4, hpf=300); ch = bars(prog); N_ = int(round(108 / (240 / bpm) / 8)) * 8
    for B in range(N_):
        bar = ch[B % len(ch)]; sec_ = B // 8; drums = sec_ not in (0,) and B < N_ - 2 and not (B % 16 == 15)
        for t, l, c in bar:
            bs, r, _ = chord(c); R = near(bs, 31); vo = voicing(c, 54, 4); [s.n('ep', B * 4 + t + j * .035, l * .92, p, 66) for j, p in enumerate(vo)]
            if l == 4: [s.n('ep', B * 4 + 2.5, 1.2, p, 50) for p in vo[1:]]
            s.n('bas', B * 4 + t, min(l, 1.6), R, 94); s.n('bas', B * 4 + t + (2.5 if l == 4 else 1.5), .6, near((r + 7) % 12, R - 5), 78); [s.n('pad', B * 4 + t, l, p + 12, 50) for p in vo[1:]]
        if drums:
            hits(s, 'dr', B, 'x......x..x.....' if B % 2 else 'x.....x...x..o..', 'bd_fat', .85); hits(s, 'dr', B, '....x.......x..o' if B % 4 == 3 else '....x.......x...', 'sn_dolf', .5, r=.9); hits(s, 'dr', B, 'x.o.x.oox.o.x.oo', 'hat_zild', .22, cut=.09); hits(s, 'dr', B, '....x.......x...', 'perc_snap', .25)
        if sec_ % 2 == 1:
            for j in range(8): s.n('gt', B * 4 + j * .5, .9, voicing(at(bar, j * .5), 62, 4)[[0, 2, 1, 3, 2, 1, 3, 2][j]], 50 + 12 * (j % 4 == 0))
    for sec_ in range(1, N_ // 8):
        if sec_ % 3 == 0 and sec_ > 1: continue
        l, _ = jianpu(melody[(sec_ + 1) % len(melody)], K, start=sec_ * 32); s.line('mel', l, 78, 0.95, turn=.25, vib=.2, scoop=.3)
    T = s.end + 2; s.inst('air', vol=0.42, rev=0, hpf=90); r = load(rain, 2); r = loop(r, len(r) - sec(3), 2.5); k = int(T * SR / len(r)) + 2; r = np.tile(r, (k, 1))[:sec(T)]; v = load(HITS / 'vinyl_hiss.flac', 2); v = np.tile(loop(v, len(v) - sec(.6), .5), (int(T * SR / (len(v) - sec(.6))) + 2, 1))[:sec(T)]; s.raw('air', r / rms(r) * .1 + v / rms(v) * .035, 0); s.end = T - 2
    return s, dict(room_=dict(t60=1.2, bright=3500), loud=-16.5, duck=(('dr', 'air'), [B * 4 + q for B in range(8, N_ - 2) for q in (0, 2.5 if B % 2 else 1.5)], .22), tone=[(300, .8, -1), (5000, .7, -2)])
RAIN = lambda k: pathlib.Path(E['REC']) / k
def mirebus(): return lofi(41, 78, 'Dm9 | G13 | CM9 | A7b9 | Dm9 | G13 | Em7 A7b9 | Dm9 G13', ["0:1 5:.5 3:.5 2:1 1:1 | 2:1.5 4:.5 3:2 | 0:1 5:.5 6:.5 1':1 7:.5 5:.5 | 3:3 0:1 | 0:1 4:.5 6:.5 1':1 6:1 | 5:1.5 4:.5 3:2 | 0:.5 5:.5 3:.5 2:.5 3:1 1:1 | 2:3 0:1", "1':1 6:.5 5:.5 4:2 | 5:.5 6:.5 5:.5 3:.5 2:2 | 3:1 5:.5 7:.5 6:1 5:1 | 5:.5 3:.5 2:3 | 0:1 1':.5 2':.5 1':1 6:1 | 5:2 3:1 2:1 | 3:.5 5:.5 3:.5 2:.5 1#:1 3:1 | 2:3 0:1"], 11, RAIN('Mid-Rain-Indoor-Cabin-Roof.ogg'))
def atapseng(): return lofi(42, 72, 'FM9 | Em7 | Am9 | Gm9 C13 | FM9 | G13 | Em7 | Am9', ["0:1 1':.5 2':.5 3':1 2':.5 1':.5 | 7:1.5 5:.5 3:2 | 0:.5 5:.5 6:.5 1':.5 2':1 1':1 | 6:3 0:1 | 0:1 3':.5 2':.5 1':1 6:1 | 5:1 6:.5 1':.5 2':2 | 3':.5 2':.5 1':.5 7:.5 5:2 | 6:3 0:1", "6:1 1':1 2':.5 1':.5 6:1 | 5:1 3:.5 5:.5 7:2 | 6:.5 5:.5 3:1 2:1 1:1 | 2:1 3:.5 5:.5 6:2 | 1':1.5 2':.5 3':2 | 2':.5 1':.5 6:1 5:2 | 3:1 5:1 7:1 5:1 | 6:3 0:1"], 73, RAIN('Mid-Rain-Steady-Close.ogg'))

# ------------------------------------------------------------------ Gamelan Malam
from lagu_alat import bilah, pencon, gong
SLENDRO = {1: 0, 2: 235, 3: 482, 5: 718, 6: 955}; PELOG = {1: 0, 2: 125, 3: 265, 4: 540, 5: 672, 6: 790, 7: 950}
def lintang():
    s = Song(50, 51, human=0.014); g0 = load(VCSL / 'Idiophones/Struck Idiophones/Gong 1/gong_mf.wav'); F = lambda n, o=0: 262 * 2 ** (SLENDRO[n] / 1200 + o); add_ = {}
    for k, v, p, r in (('slt', .30, 0, .25), ('dem', .55, .2, .25), ('sar', .5, -.25, .22), ('pek', .2, -.45, .25), ('bon', .42, .45, .25), ('gen', .5, -.05, .3), ('ken', .55, .3, .3), ('kpl', .7, -.3, .25), ('gong', 1.25, 0, .3), ('kd', .75, .1, .15)): s.inst(k, vol=v, pan=p, rev=r, hpf=30)
    s.inst('sul', 73, .55, .25, .55, bend=12, hpf=300); s.inst('reb', 40, .42, -.2, .5, bend=12, hpf=300, lpf=5000); C = {}
    def q(kind, f, **k): z = (kind, round(f), *k.items()); C.setdefault(z, kind(f, **k)); return C[z]
    bal = [[2, 1, 2, 6], [2, 1, 6, 5], [3, 3, 5, 6], [5, 3, 2, 1], [2, 3, 2, 1], [6, 5, 1, 6], [5, 6, 1, 2], [3, 2, 6, 5]]; bal = bal + bal[:4] + bal[4:] + bal[:4]; G = gong(47, 10, g0)
    for i, gat in enumerate(bal):                 # a ketawang: 16 beats to the big gong; each gatra 4 beats
        b = i * 4
        for j, n in enumerate(gat):
            t = s.sec(b + j) + s.r.normal(0, .006); o = 0 if n < 6 else -1; s.raw('dem', q(bilah, F(n, o - 1), d=3.2, hard=.35), t, .9); s.raw('sar', q(bilah, F(n, o), d=1.3, hard=.9), t, .85)
            for h in (() if 12 <= i < 16 else (0, .5)): s.raw('pek', q(bilah, F(n, o + 1), d=.7, hard=1), s.sec(b + j + h + .25), .6)
            nx = (gat + bal[(i + 1) % len(bal)])[j + 1]; pr = [n, nx]
            for h in range(4): s.raw('bon', q(pencon, F(pr[h % 2], (o if pr[h % 2] < 6 else -1) + (1 if h % 2 else 0)), d=1.6), s.sec(b + j + h / 4) + s.r.normal(0, .005), .55 if h else .75)
            S5 = [1, 2, 3, 5, 6]; x = S5.index(n)
            for h in range(4): z = x + [2, 1, 3, 0][h] - 1; s.raw('gen', q(bilah, F(S5[z % 5], z // 5 + (0 if h % 2 else -1)), d=2.4, hard=.22, tab=.4), s.sec(b + j + h / 4) + s.r.normal(0, .008), .6)
        s.raw('ken', q(pencon, F(gat[3], 0), d=3), s.sec(b + 3), .9 if i % 2 else .6); 
        if i % 4 == 3: s.raw('gong', G, s.sec(b + 3) + .02, 1)
        elif i % 4 in (1, 2): s.raw('kpl', q(pencon, F(gat[1], -1) * .5, d=4), s.sec(b + 1), .9)
        for bt, sm, r, v in ((0, 'tabla_ghe3', .62, .7), (1.5, 'tabla_na', .6, .35), (2, 'tabla_tun1', .6, .5), (2.75, 'tabla_ke1', .6, .3), (3, 'tabla_ghe5', .58, .75), (3.5, 'tabla_na', .62, .3)): s.raw('kd', hit(sm, r), max(0, s.sec(b + bt) + s.r.normal(0, .01)), v)
        S5 = [1, 2, 3, 5, 6]; P = lambda n, o: 69 + 12 * np.log2(F(n, o) / 440)
        if i % 4 in (1, 2): s.line('sul', [(b + .5, 1, P(gat[0], 1)), (b + 1.5, .5, P(gat[1], 1)), (b + 2, .5, P(5 if gat[2] < 5 else 6, 1)), (b + 2.5, 2.2, P(gat[3], 1 if gat[3] < 6 else 0))], 80, .98, turn=.8, vib=.45, scoop=.8)
        if i % 2 == 0 and i and not 12 <= i < 16: s.line('reb', [(b + j + .1, .95, P(n, 0 if n < 6 else -1)) for j, n in enumerate(gat)], 70, 1.0, turn=.3, vib=.3, scoop=.9)
    for j, n in enumerate((5, 6, 1, 6)): s.raw('bon', q(pencon, F(n, 0 if n < 6 else -1), d=2), .05 + j * .28, .0001)
    return s, dict(room_=dict(t60=2.6, bright=4200, size=1.4), loud=-18, tail=7, glue=False)
def kembangapi():
    s = Song(144, 52, human=0.004); g0 = load(VCSL / 'Idiophones/Struck Idiophones/Gong 1/gong_2_f.wav'); N5 = [1, 2, 3, 5, 6]; F = lambda i, o=0: 277 * 2 ** (PELOG[N5[i % 5]] / 1200 + o + i // 5)
    for k, v, p, r in (('pol', .5, -.5, .18), ('san', .5, .5, .18), ('ugl', .42, 0, .2), ('cal', .6, -.1, .22), ('jeg', .7, 0, .25), ('rey', .4, .15, .2), ('gong', 1.1, 0, .25), ('kpr', .5, .3, .2), ('cc', .22, .1, .15), ('kd', .8, 0, .12)): s.inst(k, vol=v, pan=p, rev=r, hpf=30)
    s.inst('sul', 73, .5, .2, .5, bend=12, hpf=300); C = {}
    def q(kind, f, **k): z = (kind, round(f), *k.items()); C.setdefault(z, kind(f, **k)); return C[z]
    G = gong(55, 8, g0); K_ = gong(82, 3.5, None, 2); b = 0; core = [[0, 2, 1, 3], [4, 3, 2, 1], [2, 4, 3, 2], [1, 3, 2, 0]]; PO = '101101101101101101'; cc = norm(hp(load(VCSL / 'Idiophones/Struck Idiophones/Hi-Hat Cymbal' / sorted(os.listdir(VCSL / 'Idiophones/Struck Idiophones/Hi-Hat Cymbal'))[0]), 1200)[:sec(.16)], .8); cc = fade(cc, .0005, .05)
    def stroke(t, i, g=1):       # kebyar: everybody at once
        for o, k in ((-2, 'jeg'), (-1, 'cal'), (0, 'ugl'), (1, 'pol')): s.raw(k, q(bilah, F(i, o), d=2.2 if o < 0 else .9, hard=.9, beat=7), t, g)
        s.raw('kd', hit('tabla_ghe2', .7), t, g); s.raw('cc', cc, t, g * 1.4)
    t0 = [0, 1.5, 2.25, 3, 5, 5.5, 6, 7.5, 8.25, 9, 9.5, 10, 10.5, 11]
    for j, x in enumerate(t0): stroke(s.sec(x), [0, 2, 1, 3, 4, 3, 4, 2, 1, 3, 2, 1, 2, 0][j], 1)
    s.raw('gong', G, s.sec(11), 1); b = 16
    for cyc in range(28):
        c = core[cyc % 4] if cyc % 8 < 6 else core[3 - cyc % 4]; quiet = 10 <= cyc < 16; top = .5 if quiet else 1
        for h in range(32):      # kotekan: two players share every sixteenth
            x = c[(h // 8) % 4]; t = s.sec(b + h / 4); z = [0, 1, 2, 1, 0, 2, 1, 0][(h + cyc) % 8]; on = (h % 3 != 1)
            if on: s.raw('pol', q(bilah, F(x + z, 1), d=.34, hard=1, beat=8), t, .55 * top)
            if (h % 3 != 2): s.raw('san', q(bilah, F(x + 2 - z + (1 if h % 3 == 0 else 0), 1), d=.34, hard=1, beat=8), t, .5 * top)
            if h % 2 == 0: s.raw('ugl', q(bilah, F(x + [0, 1, 0, 2][(h // 2) % 4], 0), d=.8, hard=.8, beat=7), t, .6 * top)
            if h % 4 == 0: s.raw('rey', q(pencon, F(x + (h // 4) % 2, 0), d=.7), t, .7 * top)
            if h % 8 == 0: s.raw('cal', q(bilah, F(x, -1), d=2.4, hard=.6, beat=7), t, .9 * top)
            if h % 16 == 0: s.raw('jeg', q(bilah, F(x, -2), d=3.5, hard=.4, beat=6), t, top)
            if not quiet and (h % 4 != 1 or cyc % 4 == 3): s.raw('cc', cc, t, .5 + .5 * (h % 4 == 0))
            pt = 'D.tnD.tnDtn.DtDn'[(h + 3 * (cyc % 2)) % 16]
            if pt in GD and not (quiet and h % 2): sm, v = GD[pt]; s.raw('kd', hit(sm, .74), max(0, t + s.r.normal(0, .003)), v * .8 * top)
        if quiet and cyc % 2 == 0: P = lambda i, o: 69 + 12 * np.log2(F(i, o) / 440); s.line('sul', [(b + .5, 2, P(c[0] + 2, 1)), (b + 2.5, 1, P(c[1] + 1, 1)), (b + 3.5, 1, P(c[2] + 2, 1)), (b + 4.5, 3.2, P(c[3], 1))], 84, .98, turn=.9, vib=.5, scoop=.6)
        s.raw('kpr', K_, s.sec(b + 4), .7); s.raw('gong', G, s.sec(b), 1 if cyc % 2 == 0 else .55); b += 8
        if cyc % 8 == 7: [stroke(s.sec(b + x), i, 1) for x, i in ((0, 0), (.75, 2), (1.5, 1), (2.5, 3), (3, 4), (3.5, 0))]; b += 4
    stroke(s.sec(b), 0, 1.2); s.raw('gong', G, s.sec(b), 1.2)
    return s, dict(room_=dict(t60=1.5, bright=6500), loud=-15.5, tail=5)

# ------------------------------------------------------------------ Jedag FM
def jedag(seed, bpm, K, prog, hook, sid, chops, brk):
    s = Song(bpm, seed, human=0.001); r = s.r; k = K % 12; ch = bars(prog, k); mf = lambda p: 440 * 2 ** ((p - 69) / 12)
    for n_, v, p, rv, h in (('kick', 1.5, 0, 0, 25), ('sub', 1.05, 0, 0, 28), ('lead', .75, 0, .22, 250), ('pluk', .42, .3, .3, 300), ('pad', .4, 0, .4, 200), ('snr', .6, 0, .12, 150), ('hat', .28, .15, .05, 2000), ('fx', .5, 0, .35, 150), ('vok', .85, 0, .25, 250), ('sorak', .9, 0, .25, 200), ('prc', .55, -.2, .15, 120), ('gg', .6, 0, .3, 40)): s.inst(n_, vol=v, pan=p, rev=rv, hpf=h)
    n = sec(.34); t = np.arange(n) / SR; kk = np.sin(2 * np.pi * np.cumsum(46 + 210 * np.exp(-t / .018) + 60 * np.exp(-t / .06)) / SR) * np.exp(-t / .16); kk = fade(sat(kk * 1.6, 1.8) + .25 * hp(noise(n, 1), 2500) * np.exp(-t / .004), .0003, .03); ksub = lambda p, d: fade(sat(np.sin(sweep(np.full(sec(d), mf(p)) * (1 + .5 * np.exp(-np.arange(sec(d)) / SR / .02)))) * 1.6, 1.8) * adsr(sec(d), .003, .12, .75, .04), .002, .03)
    def sup(ps, d, c=5200, q=.8): L = np.zeros(sec(d)); R_ = np.zeros(sec(d)); [(L.__iadd__(saw(mf(p), sec(d), (-.16, -.06, .05, .13), .1 * i)), R_.__iadd__(saw(mf(p), sec(d), (-.13, -.05, .06, .17), .1 * i + .5))) for i, p in enumerate(ps)]; e = adsr(sec(d), .004, .16, .55, .05); return np.stack([lp(L, c), lp(R_, c)], 1) * e[:, None] / len(ps) ** .6
    def plk(p, d=.3): x = square(mf(p), sec(d), .28); return svf(x, 500 + 7000 * np.exp(-np.arange(sec(d)) / SR / .05), 2) * np.exp(-np.arange(sec(d)) / SR / .11)
    g0 = load(VCSL / 'Idiophones/Struck Idiophones/Gong 1/gong_2_f.wav')[:sec(4)]; form = [('i', 4), ('b', 8), ('d', 16), ('x', 8), ('b', 4), ('d', 16), ('o', 2)]; B = 0; kicks = []; pos = {}
    for nm, L in form:
        pos.setdefault(nm, []).append(B)
        for i in range(L):
            bar = ch[i % len(ch)]; c = bar[0][2]; bs, ro, _ = chord(c); R = near(bs, 33); vo = voicing(c, 60, 4); T = (B + i) * 4
            if nm == 'd':
                pat = 'x..x..x...x..x..' if i % 4 != 3 else 'x..x..x.x.x.xxxx'       # je-dag je-dug
                for h, q in enumerate(pat):
                    if q == 'x': s.raw('kick', kk, s.sec(T + h / 4), 1); kicks.append(T + h / 4)
                for h, q in enumerate('..x..x..x..x..x.'):
                    if q == 'x': s.raw('sub', ksub(R + (12 if h in (5, 11) else 0), .30), s.sec(T + h / 4), .9)
                hits(s, 'snr', B + i, '....x.......x...' if i % 8 != 7 else '....x...x.x.xxxx', 'sn_dolf', .9); hits(s, 'snr', B + i, '....x.......x...', 'perc_snap2', .6); hits(s, 'hat', B + i, 'o.x.o.x.o.x.o.xx', 'hat_zap', .6, cut=.1); hits(s, 'prc', B + i, '..n..n..n.n..n..'.replace('n', 'x'), 'tabla_tas1', .6, r=1.15); hits(s, 'prc', B + i, 'x.......x..x....', 'tabla_ghe2', .5)
                for h in np.arange(0, 4, 1): s.raw('pad', sup([p for p in vo], .22, 3800), s.sec(T + h + .5), .6)
            if nm in 'bx' :
                s.raw('pad', lp(sup(vo, s.sec(4), 2400), 2400 if nm == 'b' else 1500), s.sec(T), .7); s.raw('sub', ksub(R, s.sec(1.5)), s.sec(T), .5)
                if nm == 'b':
                    z = L - i; d_ = 4 if z > 4 else 8 if z > 2 else 16 if z > 1 else 32
                    for h in range(d_): s.raw('snr', hit('sn_dolf', 1 + .25 * (i / L)), s.sec(T + h * 4 / d_), (.25 + .5 * i / L) * (.7 if h % 2 else 1))
                    for h in range(4): s.raw('kick', kk, s.sec(T + h), .7); kicks.append(T + h)
            if nm in 'ibx':
                for h in range(16): s.raw('pluk', plk(vo[[0, 2, 1, 3, 2, 0, 3, 1][(h + i) % 8]] + (12 if h % 4 == 3 else 0)), s.sec(T + h / 4), .6 if h % 4 else .9)
        if nm == 'd':
            for p in range(0, L, 8): 
                l, _ = jianpu(hook, K, start=(B + p) * 4)
                for b_, d_, m_ in l: s.raw('lead', sup([m_, m_ + 12], max(.1, s.sec(d_ * .92)), 7500), s.sec(b_), 1)
            s.raw('gg', g0, s.sec(B * 4), 1); s.raw('fx', hp(hit('drum_cymbal_hard'), 400), s.sec(B * 4), .9)
        if nm == 'b': u = noise(sec(s.sec(8)), 7); f = np.geomspace(300, 9000, len(u)); w = svf(u, f, 3) * np.linspace(0, 1, len(u)) ** 2; s.raw('fx', w, s.sec((B + L) * 4 - 8), .35)
        if nm == 'x':            # bronze for a moment
            for p in range(0, L * 4):
                n_ = brk[p % len(brk)]
                if n_ is not None: s.raw('prc', bilah(mf(n_ + K), .9, .9, 7), s.sec(B * 4 + p * 1.0), 1.1); s.raw('prc', bilah(mf(n_ + K + 12), .5, .9, 7), s.sec(B * 4 + p + .5), .6)
        if nm == 'o': s.raw('kick', kk, s.sec(B * 4), 1); s.raw('gg', g0, s.sec(B * 4), 1); s.raw('pad', sup(voicing(ch[0][0][2], 60, 4), 2.5, 2500), s.sec(B * 4), .8)
        B += L
    si = singer(sid, speed=1.1)     # the voice cut to pieces and sung by the sampler
    from nyanyi import syllables
    for p in pos['b'] + pos['x'] + [x + 8 for x in pos['d']]:
        for j, (w, m) in enumerate(chops): n_, e = jianpu(m, K, start=(p + j * 2) * 4, ties=True); x, t_ = si.sing(s, w, n_, vib=.0, turn=0); x = hp(x, 200); x = comp(x / rms(x) * .1, -22, 4); s.raw('vok', peak(x, 3200, .8, 6), t_, 1)
    duck = (('kick', 'sorak', 'snr', 'hat'), kicks, .62); return s, pos, dict(duck=duck, room_=dict(t60=1.1, bright=7000), loud=-11.8, tone=[(240, .8, -2), (55, 1, 2.5), (9000, .6, 2)], lead=('vok',))
def kacagetar():
    s, p, o = jedag(61, 136, 57, 'Am | F | C | G', "6:.5 6:.25 0:.25 3':.5 2':.25 0:.25 1':.5 6:.25 0:.25 1':.5 2':.5 | 1':.5 6:.5 4:.5 6:.25 0:.25 1':.75 0:.25 6:1 | 5:.5 5:.25 0:.25 3':.5 2':.25 0:.25 1':.5 5:.25 0:.25 1':.5 3':.5 | 2':.75 0:.25 7:.5 5:.5 7:.5 2':.5 7:1 | 6:.5 6:.25 0:.25 3':.5 2':.25 0:.25 1':.5 6:.25 0:.25 1':.5 2':.5 | 4':.5 3':.5 1':.5 6:.25 0:.25 1':.75 0:.25 6:1 | 5':.75 0:.25 3':.5 1':.5 3':.5 2':.5 1':1 | 2':.5 1':.5 7:.5 5:.5 6:1 0:1", 3, [('Kaca getar, getar, getar', "6:.5 6:.5 1':.5 6:.5 1':.5 6:.5 1':.5 2':.5 0:4"), ('tetangga bangun, ikut joget', "1':.5 1':.5 2':.5 1':.5 6:.5 1':.5 6:.5 5:.5 6:.5 0:3.5")], [0, 3, 5, 7, 10, 7, 5, 3, 0, 3, 7, 10, 12, 10, 7, 5])
    for t, b in (('Kaca getar!', p['i'][0] + 1), ('Satu kampung siap?', p['b'][0] + 5.2), ('Satu! Dua! Tiga!', p['d'][0] - 1.0), ('Tarik, Bang!', p['d'][0] + 7.3), ('Pelan, pelan dulu!', p['x'][0] + .2), ('Lagi! Lagi! Lagi!', p['d'][1] - 1.0), ('Mantap, bosku!', p['d'][1] + 15.2)): shout(s, 5, t, b, 1, 1.15)
    return s, o
def jembatan():
    s, p, o = jedag(62, 140, 55, 'Em | C | G | D', "0:.5 3:.25 3:.25 5:.5 6:.5 7:.75 0:.25 6:.5 5:.5 | 5:.5 3:.5 0:.5 3:.25 5:.25 6:.75 0:.25 5:1 | 0:.5 2':.25 2':.25 2':.5 1':.5 7:.75 0:.25 6:.5 5:.5 | 6:.5 4:.5 0:.5 4:.25 6:.25 2':1 1':1 | 0:.5 3:.25 3:.25 5:.5 6:.5 7:.75 0:.25 2':.5 7:.5 | 1':.5 7:.5 0:.5 5:.25 7:.25 6:.75 0:.25 5:1 | 2':.5 2':.25 0:.25 1':.5 7:.5 6:.5 7:.5 5:1 | 6:.5 5:.5 4:.5 2:.5 3:1 0:1", 4, [('Jedag jedug lewat jembatan', "3:.5 3:.5 5:.5 3:.5 6:.5 5:.5 3:.5 5:.5 6:.5 0:3.5"), ('satu motor bertiga, jangan', "7:.5 7:.5 6:.5 5:.5 6:.5 5:.5 3:.5 2:.5 3:.5 0:3.5")], [4, 7, 9, 11, 7, 9, 11, 16, 14, 11, 9, 7, 9, 7, 4, 2])
    for t, b in (('Jedag FM!', p['i'][0] + 1), ('Siap-siap, jembatannya goyang!', p['b'][0] + 4.5), ('Mainkan!', p['d'][0] - .8), ('Asyik!', p['d'][0] + 7.5), ('Satu, dua, tiga!', p['d'][1] - 1)): shout(s, 7, t, b, 1, 1.15)
    return s, o

# ------------------------------------------------------------------ Kabar Kirana: opening and bed
def kabar():
    s = Song(112, 71); s.inst('st', 48, .7, -.2, .3, hpf=120); s.inst('sp', 45, .6, .25, .2, hpf=120); s.inst('br', 61, .7, .1, .3, hpf=120); s.inst('tm', 47, .9, 0, .25, hpf=35); s.inst('mar', 12, .55, .35, .25, hpf=200); s.inst('bas', 38, .6, rev=.02, hpf=35, lpf=2000); s.inst('dr', drum=True, kit=8, vol=.45, rev=.1, hpf=60); s.inst('gg', vol=.9, rev=.2, hpf=30); ch = bars('Dm | Bb | F | C | Dm | Bb | Gm | A7'); g0 = load(VCSL / 'Idiophones/Struck Idiophones/Gong 1/gong_f.wav')[:sec(6)]
    for B in range(18):
        c = ch[max(0, B - 2) % 8][0][2]; bs, r, _ = chord(c); vo = voicing(c, 57, 4)
        if B < 2:
            for b_, p in ((0, 74), (.75, 74), (1.5, 77), (2.5, 81), (4, 79), (4.75, 77), (5.5, 76), (6, 74)):
                if B == 0: [s.n('br', b_, .6 if b_ < 6 else 1.9, p - q, 104) for q in (0, 12)]; s.n('tm', b_, .5, 38, 100)
            if B == 0: s.raw('gg', g0, 0, 1)
            continue
        for h in range(16): s.n('mar', B * 4 + h / 4, .2, vo[[0, 2, 1, 3][h % 4]] + 12, 60 + 22 * (h % 4 == 0)); 
        for h in range(8): s.n('sp', B * 4 + h / 2, .2, vo[h % 3], 76)
        [s.n('st', B * 4, 4, p, 58) for p in vo]; s.n('bas', B * 4, 1.5, near(bs, 33), 90); s.n('bas', B * 4 + 2, 1.5, near(bs, 33), 80); grid(s, 'dr', B, 'x.......x.x.....', 36, 80); grid(s, 'dr', B, 'x.x.x.x.x.x.x.x.', 42, 50); grid(s, 'dr', B, '....x.......x...', 37, 60)
    return s, dict(loud=-15, tail=1.5)
LAGU = dict(veteran=veteran, payung=payung, cicilan=cicilan, berlubang=berlubang, lintang=lintang, kembangapi=kembangapi, mirebus=mirebus, atapseng=atapseng, pelabuhan=pelabuhan, melati=melati, kacagetar=kacagetar, jembatan=jembatan, kabar=kabar)
if __name__ == '__main__':
    import time
    for n in sys.argv[2:]:
        t = time.time(); s, o = LAGU[n](); post = o.pop('post', None); x = s.mix(**o)
        if post: y = post(x); y = limit(y / rms(y) * db(-17), .9); x = y
        save(OUT / f'{n}.wav', x); save(OUT / f'{n}.mp3', x, 96); L = sorted(((rms(v), k) for k, v in s.stems.items()), reverse=True)
        print(f'{n}: {len(x) / SR:.0f}s rms {20 * np.log10(rms(x)):.1f} peak {np.abs(x).max():.2f} made in {time.time() - t:.0f}s | ' + ' '.join(f'{k}{20 * np.log10(v):.0f}' for v, k in L), flush=True)
