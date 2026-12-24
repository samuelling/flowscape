"""Builds the sky from public catalogues. Usage: python3 build.py SRC OUT
SRC holds: hyg.csv (HYG 4.0, github.com/astronexus/HYG-Database), ath1.csv.gz and ath2.csv.gz (AT-HYG 3.2: Tycho-2, 2.5 million stars, github.com/astronexus/ATHYG-Database),
constellations.lines.json, constellations.json and mw.json (d3-celestial, github.com/ofrohn/d3-celestial)."""
import sys, csv, json, gzip, os, numpy as np, cv2
SRC, OUT = sys.argv[1:3]; LIMIT = 8.0
rows = [r for r in csv.DictReader(open(f'{SRC}/hyg.csv')) if r['id'] != '0' and r['mag'] and float(r['mag']) <= LIMIT]; rows.sort(key=lambda r: float(r['mag'])); n = len(rows)
ra = np.array([float(r['ra']) for r in rows]) / 24; de = np.array([float(r['dec']) for r in rows]); mg = np.array([float(r['mag']) for r in rows]); ci = np.array([float(r['ci'] or .55) for r in rows])
# 6 bytes a star, brightest first: right ascension, declination, magnitude, color
A = np.zeros((n, 6), np.uint8); q = np.round(ra * 65536).astype(np.int64) % 65536; d = np.round((de + 90) / 180 * 65535).astype(np.int64); A[:, 0], A[:, 1], A[:, 2], A[:, 3] = q & 255, q >> 8, d & 255, d >> 8; A[:, 4] = np.clip(np.round((mg + 2) * 25), 0, 255); A[:, 5] = np.clip(np.round((ci + .4) / 2.4 * 255), 0, 255)
A.T.tofile(f'{OUT}/stars.bin'); print(n, 'stars to magnitude', LIMIT, os.path.getsize(f'{OUT}/stars.bin') // 1024, 'KB')
# how far away each of them is, for the flight: two bytes a star, low bytes first, then the high ones; 10 to the power of that number / 16000, in parsecs. The catalogue has no distance for some: those are put far out, where faint stars of that kind are.
# Four values are newer than the catalogue's: the Pleiades (Gaia), Betelgeuse (Joyce and others 2020), Aldebaran and Deneb
rng = np.random.default_rng(7); pc = np.array([float(r['dist'] or 0) for r in rows]); lost = (pc <= 0) | (pc >= 99999); pc[lost] = rng.uniform(450, 1300, lost.sum()); by = {r['proper']: i for i, r in enumerate(rows) if r['proper']}; al = by['Alcyone']
nest = (np.hypot((ra - ra[al]) * 360 * np.cos(np.radians(de[al])), de - de[al]) < 1.4) & (pc > 108) & (pc < 135); pc[nest] = 136.2 + (pc[nest] - np.median(pc[nest])) * .35; pc[al] = 136.2; pc[by['Betelgeuse']] = 168; pc[by['Aldebaran']] = 20.0
u = np.clip(np.round(np.log10(np.maximum(pc, 1.0)) * 16000), 0, 65535).astype(np.int64); np.stack([u & 255, u >> 8]).astype(np.uint8).tofile(f'{OUT}/far.bin'); print(int(lost.sum()), 'stars without a known distance,', int(nest.sum()), 'in the Pleiades')
GREEK = dict(zip('Alp Bet Gam Del Eps Zet Eta The Iot Kap Lam Mu Nu Xi Omi Pi Rho Sig Tau Ups Phi Chi Psi Ome'.split(), 'αβγδεζηθικλμνξοπρστυφχψω'))
names = [[r['proper'], i] for i, r in enumerate(rows) if r['proper'] and (float(r['mag']) < 2.75 or r['proper'] in ('Polaris', 'Mizar', 'Alcor', 'Albireo', 'Thuban', 'Megrez', 'Alcyone', 'Sheliak', 'Porrima', 'Proxima Centauri', 'Barnard’s Star', 'Mira', 'Zubeneschamali', 'Sadalsuud', 'Algol', 'Ruchbah', 'Segin', 'Vindemiatrix', 'Kochab', 'Pherkad', 'Unukalhai', 'Sulafat', 'Gomeisa'))]
C = {f['id']: f for f in json.load(open(f'{SRC}/constellations.json'))['features']}; L = json.load(open(f'{SRC}/constellations.lines.json'))['features']; seen = set(); cons = []
for f in C.values():
    k = f['id']; nm = f['properties']['name']
    if (k, nm) in seen: continue
    seen.add((k, nm)); g = f['geometry']['coordinates']; cons.append([nm, round(g[0] % 360, 2), round(g[1], 2), int(f['properties'].get('rank', 3))])
lines = []
for f in L:
    for seg in f['geometry']['coordinates']: lines.append([int(f['properties'].get('rank', 3))] + [round(v % 360 if i == 0 else v, 2) for p in seg for i, v in enumerate(p)])
# the ones you can find with your own eyes
dso = [['Andromeda Galaxy', 10.68, 41.27, 3.4, 1.5, .45, 35, 0], ['Triangulum Galaxy', 23.46, 30.66, 5.7, .55, .35, 23, 0], ['Orion Nebula', 83.82, -5.39, 4.0, .45, .4, 0, 1], ['Lagoon Nebula', 270.9, -24.38, 6.0, .6, .3, 90, 1], ['Carina Nebula', 161.26, -59.87, 1.0, 1.0, 1.0, 0, 1], ['Beehive', 130.1, 19.67, 3.7, .6, .6, 0, 2], ['Double Cluster', 35.6, 57.14, 4.3, .5, .25, 90, 2], ['Ptolemy Cluster', 268.46, -34.79, 3.3, .5, .5, 0, 2], ['Omega Centauri', 201.7, -47.48, 3.9, .28, .28, 0, 3], ['47 Tucanae', 6.02, -72.08, 4.1, .25, .25, 0, 3], ['Hercules Cluster', 250.42, 36.46, 5.8, .16, .16, 0, 3], ['Large Magellanic Cloud', 80.9, -69.75, .9, 4.2, 3.4, 20, 0], ['Small Magellanic Cloud', 13.2, -72.83, 2.7, 1.9, 1.2, 45, 0]]
# meteor showers: name, first night, last night and peak as month*100+day, radiant, how many an hour at best, speed km/s (IMO working list)
showers = [['Quadrantids', 1228, 112, 103, 230, 49, 80, 41], ['Lyrids', 414, 430, 422, 271, 34, 18, 49], ['Eta Aquariids', 419, 528, 506, 338, -1, 50, 66], ['Southern Delta Aquariids', 712, 823, 730, 340, -16, 25, 41], ['Perseids', 717, 824, 812, 48, 58, 100, 59], ['Draconids', 1006, 1010, 1008, 262, 54, 10, 21], ['Orionids', 1002, 1107, 1021, 95, 16, 20, 66], ['Southern Taurids', 910, 1120, 1105, 52, 15, 7, 27], ['Northern Taurids', 1020, 1210, 1112, 58, 22, 5, 29], ['Leonids', 1106, 1130, 1117, 152, 22, 15, 71], ['Geminids', 1204, 1220, 1214, 112, 33, 150, 35], ['Ursids', 1217, 1226, 1222, 217, 76, 10, 33]]
json.dump(dict(names=names, cons=cons, lines=lines, dso=dso, showers=showers), open(f'{OUT}/sky.json', 'w'), separators=(',', ':'), ensure_ascii=False); print(len(names), 'star names', len(cons), 'constellations', len(lines), 'lines', os.path.getsize(f'{OUT}/sky.json') // 1024, 'KB')
# ---- the Milky Way, from the light of every star too faint to see alone
cache = f'{SRC}/mw.npz'
if not os.path.exists(cache):
    W, H = 2048, 1024; F = np.zeros((H, W)); K = np.zeros((H, W))
    for i in (1, 2):
        for ln in gzip.open(f'{SRC}/ath{i}.csv.gz', 'rt'):
            p = next(csv.reader([ln])) if '"' in ln else ln.split(',')
            try: r, e, m = float(p[12]), float(p[13]), float(p[20])
            except (ValueError, IndexError): continue
            if m < 6.2: continue
            try: c = float(p[22])
            except ValueError: c = .6
            x, y, fl = int(r / 24 * W) % W, min(H - 1, int((90 - e) / 180 * H)), min(1.6, 10 ** (-.4 * (m - 8))); F[y, x] += fl; K[y, x] += fl * max(-.3, min(2, c))
    np.savez_compressed(cache, F=F.astype(np.float32), C=K.astype(np.float32))
z = np.load(cache); F, K = z['F'].astype(np.float64), z['C'].astype(np.float64); H, W = F.shape; dec = np.radians(90 - (np.arange(H) + .5) / H * 180); a = np.maximum(np.cos(dec)[:, None], .004); F, K = F / a, K / a
def blur(M, s):                                                              # a round spot on the sphere: wider in right ascension toward the poles
    P = np.concatenate([M[:, -W // 4:], M, M[:, :W // 4]], 1).astype(np.float32); P = cv2.GaussianBlur(P, (0, 0), sigmaX=.4, sigmaY=s, borderType=cv2.BORDER_REPLICATE); o = np.zeros_like(P)
    for y in range(H): sx = min(W / 6, s / max(.02, np.cos(dec[y]))); o[y:y + 1] = cv2.GaussianBlur(P[y:y + 1], (2 * (int(max(3, sx * 3)) | 1) + 1, 1), sigmaX=sx, sigmaY=0)
    return o[:, W // 4:W // 4 + W]
m = blur(F, 14); G = np.minimum(F, m * 3.2); L = .62 * blur(G, 2.8) + .38 * blur(G, 6); col = blur(np.where(F > m * 3.2, K * (m * 3.2) / np.maximum(F, 1e-6), K), 9) / np.maximum(blur(G, 9), 1e-6)
# its true outline and the bulge toward Sagittarius, which lie beyond the reach of that catalogue, come from published brightness contours (d3-celestial, mw.json)
def contours():
    A, w, h = [], 2 * W, 2 * H
    for f in json.load(open(f'{SRC}/mw.json'))['features']:
        M = np.zeros((h, w), np.uint8)
        for poly in f['geometry']['coordinates']:
            for ring in poly:
                r = np.array(ring, float); d = (np.diff(r[:, 0]) + 180) % 360 - 180; x = np.concatenate([[r[0, 0]], r[0, 0] + np.cumsum(d)]); y = (90 - r[:, 1]) / 180 * h; m_ = np.zeros((h, w), np.uint8)
                if abs(x[-1] - x[0]) > 180: e = h if r[:, 1].mean() < 0 else 0; x, y = np.concatenate([x, [x[-1], x[0]]]), np.concatenate([y, [e, e]])
                for k in (-2, -1, 0, 1, 2): cv2.fillPoly(m_, [np.stack([x / 360 * w + k * w, y], 1).astype(np.int32)], 1)
                M ^= m_
        if M.mean() > .5: M = 1 - M                                          # the outermost one is drawn as everything outside it
        A.append(cv2.resize(M.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA))
    return A
c1, c2, c3, c4, c5 = contours(); B = .17 * blur(c1, 22) + .10 * blur(c1, 11) + .13 * blur(c2, 14) + .13 * blur(c2, 6) + .16 * blur(c3, 7) + .08 * blur(c3, 3) + .14 * blur(c4, 5) + .09 * blur(c5, 4)
near = np.clip((L - np.percentile(L, 24)) / (np.percentile(L, 99.8) - np.percentile(L, 24)), 0, 1); detail = np.clip(L / np.maximum(blur(L, 26), 1e-6), .25, 1.9); v = np.clip(B * (.35 + .65 * detail) + .10 * near * (.4 + .6 * detail), 0, 1); v = v / np.percentile(v, 99.95); v = np.clip(v, 0, 1)
warm = np.clip((col - .62) / .5, 0, 1) * .6 + .55 * np.clip(blur(c4, 9) * 2.2, 0, 1); warm = np.clip(warm, 0, 1)[..., None]; rgb = v[..., None] * ((1 - warm) * np.array([.80, .88, 1.]) + warm * np.array([1., .91, .77]))
I = np.clip(cv2.resize(rgb, (1536, 768), interpolation=cv2.INTER_AREA) ** .6 * 255 + (np.random.default_rng(1).random((768, 1536, 1)) - .5) * 1.4, 0, 255).astype(np.uint8); cv2.imwrite(f'{OUT}/milkyway.jpg', I[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90]); print('milky way', os.path.getsize(f'{OUT}/milkyway.jpg') // 1024, 'KB')
