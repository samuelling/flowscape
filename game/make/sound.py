"""Builds the sound banks from real recordings. Needs blobless clones of the libraries in LIB: VSCO-2-CE, VCSL and filmcow-recorded-sounds, all on GitHub.
Every take is trimmed to its onset; every note has its true pitch measured, so labels never matter. Run: python3 sound.py LIB OUTDIR"""
import subprocess, sys, json, os, re, numpy as np
from concurrent.futures import ThreadPoolExecutor
LIB, OUT = sys.argv[1:3]; SR = 44100
def raw(repo, path):
    b = subprocess.run(['git', '-C', f'{LIB}/{repo}', 'show', 'HEAD:' + path], capture_output=True)
    if b.returncode or len(b.stdout) < 200: raise FileNotFoundError(f'{repo} {path}')
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-f', 'f32le', '-ac', '2', '-ar', str(SR), 'pipe:1'], input=b.stdout, capture_output=True); return np.frombuffer(p.stdout, np.float32).reshape(-1, 2).copy()
def names(repo): return subprocess.run(['git', '-C', f'{LIB}/{repo}', 'ls-tree', '-r', '--name-only', 'HEAD'], capture_output=True, text=True).stdout.splitlines()
def env(x, w=.004): m = np.abs(x).max(1); k = max(1, int(w * SR)); c = np.cumsum(np.concatenate([[0], m.astype(float) ** 2])); n = len(m); a = np.maximum(np.arange(n) - k // 2, 0); b = np.minimum(np.arange(n) + k // 2 + 1, n); return np.sqrt((c[b] - c[a]) / (b - a))
def trim(x, thr=-38, pre=.004, maxd=9, tail=-52, fade=.12, one=False, rev=False):
    e = env(x); pk = e.max(); i = max(0, int(np.argmax(e > pk * 10 ** (thr / 20))) - int(pre * SR))
    if one:                                                                  # only the first event: stop at the first real silence after it
        s = env(x, .03); q = np.nonzero(s[i:] < pk * 10 ** (-34 / 20))[0]; q = q[q > int(.05 * SR)]; stop = i + (int(q[0]) if len(q) else len(x)) + int(.04 * SR)
    else: a = np.nonzero(e > pk * 10 ** (tail / 20))[0]; stop = (a[-1] if len(a) else len(x)) + int(.05 * SR)
    y = x[i:min(len(x), stop, i + int(maxd * SR))].copy(); n = min(int(.003 * SR), len(y)); y[:n] *= np.linspace(0, 1, n)[:, None]; f = min(int(fade * SR), len(y) // 2); y[-f:] *= (np.cos(np.linspace(0, np.pi / 2, f)) ** 2)[:, None]; return y[::-1].copy() if rev else y
def pitch(x, lo=25, hi=2300):
    m = x.mean(1); s = m[int(.12 * SR):int(.62 * SR)]; s = s if len(s) > 6000 else m[:int(.5 * SR)]; s = s - s.mean(); n = len(s); h = np.hanning(n); ac = np.fft.irfft(np.abs(np.fft.rfft(s * h, 2 * n)) ** 2)[:n]; w = np.fft.irfft(np.abs(np.fft.rfft(h, 2 * n)) ** 2)[:n]; ac = ac / np.maximum(w, w[0] * .02); ac /= ac[0]; a0, a1 = int(SR / hi), min(int(SR / lo), int(n * .6)); g = ac[a0:a1]; best = g[1:-1].max(); k = next((i for i in range(1, len(g) - 1) if g[i] >= .86 * best and g[i] >= g[i - 1] and g[i] >= g[i + 1]), int(np.argmax(g))); i = k + a0; y0, y1, y2 = ac[i - 1], ac[i], ac[min(i + 1, n - 1)]; q = y0 - 2 * y1 + y2; d = .5 * (y0 - y2) / q if abs(q) > 1e-9 else 0; return 69 + 12 * np.log2(SR / (i + d) / 440)
aw = lambda f: (12194 ** 2 * f ** 4) / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2) + 1e-9) * 1.2589
def loud(x, win=.35):                                                       # A-weighted level of the loudest stretch
    m = x.mean(1); n = int(win * SR); best = 0
    for i in range(0, max(1, len(m) - n), n // 2): s = m[i:i + n]; F = np.fft.rfft(s * np.hanning(len(s))); f = np.fft.rfftfreq(len(s), 1 / SR); best = max(best, np.sqrt((np.abs(F * aw(f)) ** 2).sum() * 2 / (len(s) ** 2 * .375)))
    return best
def fit(x, db): g = 10 ** (db / 20) / max(loud(x), 1e-6); y = x * g; pk = np.abs(y).max(); return y * min(1, .89 / pk)
def rise(x): e = env(x, .02); n = min(len(e), int(1.2 * SR)); return round(float(np.argmax(e[:n] > .6 * e[:n].max())) / SR, 3)   # how long the note takes to speak
class Bank:
    def __init__(s, name): s.name, s.parts, s.map, s.t = name, [np.zeros((int(.3 * SR), 2), np.float32)], {}, int(.3 * SR); s.parts[0][int(.1 * SR)] = .9; s.map['_mark'] = .1
    def add(s, key, x, **k): s.map.setdefault(key, []).append(dict(t=round(s.t / SR, 5), d=round(len(x) / SR, 4), **k)); gap = np.zeros((int(.07 * SR), 2), np.float32); s.parts += [x.astype(np.float32), gap]; s.t += len(x) + len(gap)
    def save(s, kbps):
        x = np.concatenate(s.parts); p = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-joint_stereo', '1', f'{OUT}/{s.name}.mp3'], input=np.clip(x, -1, 1).tobytes(), capture_output=True); json.dump(s.map, open(f'{OUT}/{s.name}.json', 'w'), separators=(',', ':')); print(s.name, '%.1fs' % (len(x) / SR), os.path.getsize(f'{OUT}/{s.name}.mp3') // 1024, 'KB', {k: len(v) for k, v in s.map.items() if k != '_mark'}, p.stderr.decode()[:200])
N = {r: names(r) for r in ('vsco', 'vcsl', 'filmcow', 'sonicpi')}
def find(repo, rx): r = re.compile(rx, re.I); return sorted((p for p in N[repo] if r.search(p)), key=lambda p: [int(t) if t.isdigit() else t for t in re.split(r'(\d+)', p)])
pool = ThreadPoolExecutor(6); get = lambda repo, ps: list(pool.map(lambda p: raw(repo, p), ps))

which = sys.argv[3:] or ['band', 'foley', 'table']
if 'band' in which:                                                          # ---- the players
    B = Bank('band')
    def notes(key, sets, lo, hi, step, maxd, db, frange=(25, 2300), mono=0, **k):
        got = []
        for repo, rx in sets:
            ps = find(repo, rx)
            for p, x in zip(ps, get(repo, ps)): y = trim(x, maxd=maxd, tail=-48, **k); got.append((pitch(y, *frange), y, p))
        got = sorted((g for g in got if lo - 1 <= g[0] <= hi + 1), key=lambda g: g[0]); keep = []
        for g in got:
            if not keep or g[0] - keep[-1][0] >= step - .4: keep.append(g)
        for m, y, p in keep: z = fit(y, db); B.add(key, z, m=round(float(m), 3), a=rise(z))
        print(key, len(got), '->', len(keep), ' '.join('%.1f' % g[0] for g in keep), flush=True)
    notes('vln', [('vsco', r'Solo Violin/Arco Vib/.*_f\.wav')], 55, 90, 3, 3.0, -21, mono=1); notes('vlp', [('vsco', r'Solo Violin/Arco Vib/.*_p\.wav')], 55, 90, 5, 3.0, -24, mono=1)
    notes('pad', [('vsco', r'Cello Section/susvib/.*_v1_1'), ('vsco', r'Viola Section/susvib/.*_v1_1'), ('vsco', r'Violin Section/susVib/.*v1')], 36, 79, 5, 4.4, -24, fade=.9)
    notes('piz', [('vsco', r'Cello Section/pizzT/.*v[23].*rr1'), ('vsco', r'Viola Section/pizz/.*v2_rr1'), ('vsco', r'Violin Section/Pizz/.*v2_rr1')], 40, 86, 4, 1.2, -20); notes('spc', [('vsco', r'Cello Section/spic/.*v[23].*rr1'), ('vsco', r'Viola Section/spic/.*v[12].*rr1'), ('vsco', r'Violin Section/Spic/.*v[12].*rr1')], 38, 84, 4, .7, -20)
    notes('cbs', [('vsco', r'Solo Contrabass/Pizz/.*_v1_rr1')], 27, 55, 3, 2.0, -20, (28, 260)); notes('cba', [('vsco', r'Solo Contrabass/SusVib/.*_v1_rr1')], 27, 50, 5, 4.2, -22, (28, 260), fade=.6)
    notes('hrp', [('vcsl', r'Concert Harp/KSHarp_.*_(mf|p)\d')], 33, 101, 5, 3.0, -21); notes('tim', [('vsco', r'Percussion/Timpani/Timpani\d_Hit_v3_rr1')], 36, 60, 1, 2.6, -17, (60, 260))
    for key, repo, rx, maxd, db, n in (('bdr', 'vcsl', r'bassdrum_hit_(mf1|f)\.wav', 2.2, -18, 2), ('gng', 'vsco', r'Percussion/gongHit_(p|mf)', 6, -22, 2), ('sws', 'vsco', r'susp_hit_softmall_roll2_cresc', 5, -20, 1), ('sws', 'vsco', r'susp_hit_woodmall_roll_cresc', 4, -20, 1), ('tri', 'vcsl', r'Triangles/[^/]*hit.*', 2.5, -27, 1), ('clp', 'vcsl', r'Claps/Clap_rr[1-5]', .5, -21, 5), ('tmb', 'vsco', r'Percussion/Tamb1.*Hit.*rr[12]', .8, -23, 3), ('frm', 'vcsl', r'HDrumL_(Hand_rr1|Hit_v2_rr1|HitMuted_v3_rr1)', 1.3, -20, 3), ('tek', 'vcsl', r'HDrumS_(Hand_v1_rr1|HitMuted_v2_rr1|HitMuted_v3_rr2)', .6, -22, 3), ('sna', 'vcsl', r'Snare Drum, Rope Tension/Low/.*', .7, -21, 2), ('btr', 'vcsl', r'Bell Tree/Stroke/BellTree_Stroke_(1|4)_Mid', 4, -26, 2), ('trl', 'vsco', r'Timpani[24]_Roll_v3', 4.5, -20, 2), ('cho', 'sonicpi', r'ambi_choir', 3, -24, 1)):
        ps = find(repo, rx); ps = ps[::max(1, len(ps) // n)][:n]
        for x in get(repo, ps): y = trim(x, maxd=maxd, fade=min(1.2, maxd * .3)); B.add(key, fit(y, db), **({'m': round(float(pitch(y, 80, 1200)), 2)} if key == 'cho' else {}))
        print(key, [os.path.basename(p) for p in ps], flush=True)
    B.save(112)
if 'foley' in which:                                                         # ---- the stage
    B = Bank('foley'); take = [('swish', 'filmcow', r'/swoosh [1-9]\.wav', 6, .7, -20, {}), ('ring', 'filmcow', r'/dagger unsheath ([1-9])\.wav', 5, 1.1, -22, {}), ('steel', 'filmcow', r'/knife pull out \d', 3, .9, -21, {}), ('statue', 'filmcow', r'/ceramic statue breaking \d', 5, 2.2, -15, {}), ('stab', 'filmcow', r'/stab [1-7]\.wav', 6, .7, -18, dict(one=True)), ('flesh', 'filmcow', r'/squishy and wet \d', 3, 1.1, -21, {}), ('splat', 'filmcow', r'/(liquid hit ground|splash small) \d', 7, 1.2, -21, {}), ('flick', 'filmcow', r'/fingers flicking blood', 1, 2.4, -25, {}),
        ('drop', 'filmcow', r'/rock (3|7|12|18|24|30) low', 6, 1.0, -18, dict(one=True)), ('tap', 'filmcow', r'/rock (2|5|9|14|21)\.wav', 5, .5, -24, dict(one=True)), ('clang', 'filmcow', r'/fencing hit (1|4|9|15|22|28)\.wav', 6, 1.3, -17, {}), ('woosh', 'filmcow', r'/woosh (1|4|8|13|19|24)\.wav', 6, 1.0, -23, {}), ('cloth', 'filmcow', r'/clothing movement (1|3|6|10|14|18)\.wav', 6, .8, -27, {}), ('flag', 'filmcow', r'/flag [1-4]\.wav', 4, 1.2, -26, {}), ('china', 'filmcow', r'/plate placed on shelf \d', 5, .8, -21, dict(one=True)), ('clink', 'filmcow', r'/glass clink (1|3|5|8)\.wav', 4, .9, -23, {}), ('ding', 'filmcow', r'/glass ding (1|3|6|9)\.wav', 4, 2.0, -26, {}), ('paper', 'filmcow', r'/leaves rustle [1-4]', 4, 1.0, -28, {}), ('snip', 'filmcow', r'/scissors (1|3|5|7)\.wav', 4, .5, -24, dict(one=True)),
        ('grind', 'vsco', r'brick_scrape', 2, 2.4, -22, {}), ('grind', 'filmcow', r'/scraping across floor [1-3]', 3, 2.2, -22, {}), ('boom', 'vsco', r'bdrum_roll-quietest', 1, 5, -21, {}), ('back', 'filmcow', r'/ceramic statue breaking [24]', 2, 1.3, -20, dict(rev=True)), ('back', 'vsco', r'susp_hit_softmall_f\.wav', 1, 1.8, -22, dict(rev=True))]
    for key, repo, rx, n, maxd, db, k in take:
        ps = find(repo, rx); ps = ps[::max(1, len(ps) // n)][:n]
        for p, x in zip(ps, get(repo, ps)): y = trim(x, maxd=maxd, fade=min(.4, maxd * .25), **k); B.add(key, fit(y, db))
        print(key, len(ps), ' '.join('%.2fs' % m['d'] for m in B.map.get(key, [])), flush=True)
    def loop(key, repo, rx, a, d, db, x_=.6):                               # a seamless bed: the end is folded into the beginning
        x = raw(repo, find(repo, rx)[0]); i = int(a * SR); n = int(d * SR); f = int(x_ * SR); y = x[i:i + n + f].copy(); t = np.linspace(0, 1, f)[:, None]; y[:f] = y[:f] * np.sqrt(t) + y[n:n + f] * np.sqrt(1 - t); y = y[:n]; B.add(key, fit(y, db), loop=1); print(key, len(x) / SR, 's source', flush=True)
    loop('skate', 'vsco', r'susp_FX_scrape_continuous', .4, 2.6, -24, .5); loop('steelrun', 'filmcow', r'/metal sliding 1\.wav', .05, .5, -24, .12); loop('room', 'filmcow', r'/ambience - dripping water 1', 2, 22, -40, 2.)
    for r in ('church', 'recital'):
        f = f'/tmp/ir_{r}.f32'
        if os.path.exists(f): x = np.fromfile(f, np.float32).reshape(-1, 2); B.add('ir_' + r, x / np.abs(x).max() * .8)
    B.save(128)
if 'table' in which:                                                         # ---- the pinball: struck bars and bells for the chimes, and what coils, wood, rubber and steel do
    B = Bank('table')
    def bars(key, repo, rx, step, maxd, db):                                 # a struck bar is not harmonic and fools the pitch finder, so here the label counts (C3 is 60)
        ps = find(repo, rx); got = []; keep = []
        for p, x in zip(ps, get(repo, ps)): n, o = re.search(r'_([A-G]#?)(\d)_', p).groups(); got.append((12 * (int(o) + 2) + ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].index(n), trim(x, maxd=maxd, tail=-46, fade=maxd * .35)))
        for g in sorted(got, key=lambda g: g[0]):
            if not keep or g[0] - keep[-1][0] >= step: keep.append(g)
        for m, y in keep: B.add(key, fit(y, db), m=m)
        print(key, len(got), '->', ' '.join('%d %.2fs' % (g[0], len(g[1]) / SR) for g in keep), flush=True)
    bars('bar', 'vcsl', r'Vibraphone/Hard Mallets/.*_v3_', 3, 1.9, -20); bars('glk', 'vcsl', r'Struck Idiophones/Glockenspiel/glock_medium_', 4, 1.5, -22); bars('tub', 'vcsl', r'Tubular Bells 1/chimes_.*_f+_', 2, 4.2, -20)
    for key, repo, rx, n, maxd, db, k in [('coil', 'filmcow', r'/switch press (2|3|4|7)\.wav', 4, .30, -19, dict(one=True)), ('thump', 'filmcow', r'/table hit [12]\.wav', 2, .35, -19, {}), ('fall', 'filmcow', r'/(metal button (4|5|6)|clicky button (1|3|7))\.wav', 6, .22, -25, dict(one=True)), ('clack', 'filmcow', r'/lever big [1-3]\.wav', 3, .40, -20, {}), ('bat', 'filmcow', r'/bat hit (2|3|4|10|12|13|14|15)\.wav', 8, .42, -18, dict(one=True)), ('wood', 'filmcow', r'/glass set down on wood (1|2|3|4|7|8)\.wav', 6, .30, -22, {}), ('rail', 'filmcow', r'/metal hits metal (2|5|8|10|11|12)\.wav', 6, .85, -25, {}), ('desk', 'filmcow', r'/ding [12]\.wav', 2, 3.2, -22, {}), ('twang', 'filmcow', r'/thick paper twanging under tension [1-9]\.wav', 5, .40, -21, {}), ('wheel', 'vcsl', r'Ratchet[12]_(Crank|Slow)_.*rr1', 3, 1.1, -24, {}), ('crack', 'vcsl', r'Slapstick/slapstick_rr[123]', 3, .60, -17, {})]:
        ps = find(repo, rx); ps = ps[::max(1, len(ps) // n)][:n]
        for x in get(repo, ps): B.add(key, fit(trim(x, maxd=maxd, fade=min(.3, maxd * .3), **k), db))
        print(key, len(ps), ' '.join('%.2fs' % m['d'] for m in B.map.get(key, [])), flush=True)
    x = raw('filmcow', find('filmcow', r'/glass rolling 2\.wav')[0]); i, n, f = int(.25 * SR), int(2.2 * SR), int(.4 * SR); y = x[i:i + n + f].copy(); t = np.linspace(0, 1, f)[:, None]; y[:f] = y[:f] * np.sqrt(t) + y[n:n + f] * np.sqrt(1 - t); B.add('roll', fit(y[:n], -22), loop=1)
    B.save(128)
