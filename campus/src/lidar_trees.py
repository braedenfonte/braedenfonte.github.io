"""Real trees from the 2022 LiDAR. Each tree is a treetop (local high point of the canopy), and its crown is sized to fit
the real gap to the nearest wall or roof edge, so nothing can poke into a building.
Writes campus/trees.json: flat [x, y, height, crown radius, ...] in decimetres (loaded only by the 3D map).
Usage: python lidar_trees.py <repo> <lidar.npz> <dem_2022.tif>   (needs numpy, tifffile, pyproj)"""
import sys, json, math
import numpy as np, tifffile
from pyproj import Transformer
repo, npz, dem = sys.argv[1:4]
CELL = 2.0      # canopy grid, m
BULGE = 1.25    # drawn crowns are lumpy: the widest vertex is 1.2 x the radius (see js/westpoint3d.js)
GAP, RMIN = 0.7, 1.8
L = np.load(npz); d = json.load(open(repo + '/campus/westpoint.json')); lat0, lon0 = d['lat0'], d['lon0']
MY = 110574.0; MX = 111320.0*math.cos(math.radians(lat0))
v = L['c'] == 1; x, y, z = (L[k][v].astype(float) for k in 'xyz')
with tifffile.TiffFile(dem) as tf:
    t = tf.pages[0].tags; tie, sc = t['ModelTiepointTag'].value, t['ModelPixelScaleTag'].value; A = tf.pages[0].asarray()
E, N = Transformer.from_crs('EPSG:4326', 'EPSG:26918', always_xy=True).transform(lon0 + x/MX, lat0 + y/MY)
ci, ri = ((E - tie[3])/sc[0]).astype(int), ((tie[4] - N)/sc[1]).astype(int)
ok = (ci >= 0) & (ri >= 0) & (ci < A.shape[1]) & (ri < A.shape[0]); g = np.full(len(x), -9999.0); g[ok] = A[ri[ok], ci[ok]]; del A
h = z - g; k = (g > -500) & (h > 3.5) & (h < 38); x, y, h = x[k], y[k], h[k]; print('canopy points', len(x))


def inside(px, py, P):
    r = np.zeros(px.shape, bool)
    for (ax, ay), (bx, by) in zip(P, np.roll(P, -1, 0)):
        r ^= ((ay > py) != (by > py)) & (px < (bx - ax)*(py - ay)/((by - ay) or 1e-9) + ax)
    return r


def edge(px, py, P, closed=True):
    D = np.full(px.shape, 1e9); S, Q = (P, np.roll(P, -1, 0)) if closed else (P[:-1], P[1:])
    for a, b in zip(S, Q):
        w = b - a; s = np.clip(((px - a[0])*w[0] + (py - a[1])*w[1])/((w @ w) or 1e-9), 0, 1)
        D = np.minimum(D, np.hypot(px - a[0] - s*w[0], py - a[1] - s*w[1]))
    return D


def obb(P, o):   # same box the 3D map uses for pitched house roofs (longest edge), plus its overhang
    e = np.roll(P, -1, 0) - P; i = int(np.argmax(np.hypot(*e.T))); u = e[i]/np.hypot(*e[i]); w = np.array([-u[1], u[0]]); a, b = P @ u, P @ w
    return np.array([s*u + q*w for s, q in ((a.min() - o, b.min() - o), (a.max() + o, b.min() - o), (a.max() + o, b.max() + o), (a.min() - o, b.max() + o))])


solids = []   # (polygon, extra margin for stonework drawn outside the footprint)
for b in d['buildings']:
    P = np.array(b['p'], float).reshape(-1, 2); solids.append((P, 2.5 if b['k'] == 'barracks' or b.get('n') else 0.3))
    if b['k'] == 'house' and len(P) >= 4: solids.append((obb(P, 0.6), 0.0))
    if b.get('tw'):
        cx, cy, w, q, _ = b['tw']; solids.append((np.array([[cx-w/2, cy-q/2], [cx+w/2, cy-q/2], [cx+w/2, cy+q/2], [cx-w/2, cy+q/2]]), 0.5))


def near(px, py, P, pad):
    lo, hi = P.min(0) - pad, P.max(0) + pad
    return np.flatnonzero((px > lo[0]) & (px < hi[0]) & (py > lo[1]) & (py < hi[1]))


drop = np.zeros(len(x), bool); o = np.argsort(y); ys = y[o]
for P, m in solids:   # returns on or right beside a building are roof, not leaves
    lo, hi = P.min(0) - 1.5, P.max(0) + 1.5
    I = o[np.searchsorted(ys, lo[1]):np.searchsorted(ys, hi[1])]; I = I[(x[I] > lo[0]) & (x[I] < hi[0])]
    if len(I): drop[I] |= inside(x[I], y[I], P) | (edge(x[I], y[I], P) < 1.5)
x, y, h = x[~drop], y[~drop], h[~drop]; print('after removing roof returns', len(x))

x0, y0 = x.min(), y.min(); nx = int((x.max() - x0)//CELL) + 1; ny = int((y.max() - y0)//CELL) + 1
cid = ((y - y0)//CELL).astype(int)*nx + ((x - x0)//CELL).astype(int); order = np.lexsort((h, cid)); cs = cid[order]
last = np.r_[cs[1:] != cs[:-1], True]; top = order[last]; cnt = np.bincount(cid, minlength=nx*ny)
top = top[np.argsort(-h[top])]; taken = {}; peaks = []
for i in top:   # tallest first; each treetop claims the space around it
    if h[i] < 4.5 or cnt[cid[i]] < 2: continue
    sp = min(9.0, max(4.5, 0.36*h[i])); gx, gy = int(x[i]//9), int(y[i]//9)
    if any(math.hypot(x[i] - x[j], y[i] - y[j]) < sp for a in (gx-1, gx, gx+1) for b in (gy-1, gy, gy+1) for j in taken.get((a, b), ())): continue
    taken.setdefault((gx, gy), []).append(i); peaks.append(i)
peaks = np.array(peaks); print('treetops', len(peaks))
lo_i, hi_i = np.searchsorted(cs, np.arange(nx*ny)), np.searchsorted(cs, np.arange(nx*ny), 'right'); flat = np.zeros(len(peaks), bool)
for n, i in enumerate(peaks):   # smooth surface = an unmapped roof, tent or bleacher, not leaves
    c = cid[i]
    I = np.concatenate([order[lo_i[q]:hi_i[q]] for r in (-1, 0, 1) for q in (c + r*nx - 1, c + r*nx, c + r*nx + 1) if 0 <= q < nx*ny])
    if len(I) < 12: continue
    M = np.c_[x[I] - x[i], y[I] - y[i], np.ones(len(I))]; s = np.linalg.lstsq(M, h[I], rcond=None)[0]
    flat[n] = np.median(abs(h[I] - M @ s)) < 0.12
peaks = peaks[~flat]; px, py, ph = x[peaks], y[peaks], h[peaks]; print('flat tops rejected', int(flat.sum()))

room = np.full(len(px), 99.0)
for P, m in solids:
    I = near(px, py, P, 13)
    if len(I):
        e = edge(px[I], py[I], P) - m; e[inside(px[I], py[I], P)] = -1; room[I] = np.minimum(room[I], e)
bad = np.zeros(len(px), bool); ROAD = {0: 5.0, 1: 4.0, 2: 3.0, 3: 2.0, 4: 1.2}
for r in d['roads']:
    P = np.array(r['p'], float).reshape(-1, 2); I = near(px, py, P, 6)
    if len(I) and len(P) > 1: bad[I] |= edge(px[I], py[I], P, False) < ROAD.get(r['c'], 3)
for a in d['areas']:   # no trunks on fields, courts, the stadium or water
    if a['k'].startswith('pitch') or a['k'] in ('stadium', 'water'):
        P = np.array(a['p'], float).reshape(-1, 2); I = near(px, py, P, 0)
        if len(I): bad[I] |= inside(px[I], py[I], P)
r = np.minimum(np.clip(0.27*ph, 2.2, 7.0), (room - GAP)/BULGE); keep = ~bad & (r >= RMIN)
print('dropped: road/field', int(bad.sum()), '| no room beside a building', int((~bad & (r < RMIN)).sum()))
px, py, ph, r = px[keep], py[keep], ph[keep], r[keep]
T = np.c_[np.round(px*10), np.round(py*10), np.round(ph*10), np.floor(r*10)].astype(int)
json.dump(T.ravel().tolist(), open(repo + '/campus/trees.json', 'w'), separators=(',', ':'))

# check the saved (rounded) file: the full drawn crown against every outline, house roof and tower
X, Y, R = T[:, 0]/10, T[:, 1]/10, T[:, 3]/10*1.2; hit = np.zeros(len(T), bool)
for P, _ in solids:
    I = near(X, Y, P, 10)
    if len(I): hit[I] |= inside(X[I], Y[I], P) | (edge(X[I], Y[I], P) < R[I])
print('SAVED', len(T), 'trees; crowns touching a building:', int(hit.sum()), '| median height %.1f m, crown %.1f m' % (np.median(T[:, 2])/10, np.median(T[:, 3])/10))
