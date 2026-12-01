"""How far roofs lean in the aerial photos. Something h metres above the ground shows up shifted by (kx, ky)*h.
Uses the LiDAR's own roof edges (where the height drops over 3 m), not the map outlines, which can be a few metres off.
Each building gets a score for every possible lean: how well its edges, each at its own height, land on photo edges running
the same way. Then a simple camera model is fitted to all of them together:
 - NYS 2025: normal aerial photos. Lean grows steadily with distance from the point under the camera (slope g per km, the same east and north).
   Campus is covered by two photos that meet at about x = 315 m, so each side has its own starting lean.
 - NAIP 2019: one lean for the whole campus. A second method checks it without using LiDAR edges: match each roof in the 2025 photo (lean
   already known) to the same roof in the 2019 photo. Some buildings really do differ there. One likely cause is less accurate ground
   heights behind that photo, but this isn't proven. A building gets its own 2019 lean only when both methods agree on it.
A planted fake lean must be found again, and strong buildings must agree with the model, or nothing is saved.
Adds "l": [kx, ky for 2025, kx, ky for 2019 (999 = don't use the 2019 photo)] to every building in campus/roofs.json. Only these numbers are saved. The photos are read
from local .npy files (0.5 m, whole terrain, row 0 = north) and not stored here.
Usage: python roof_lean.py <repo> <lidar.npz> <ny25.npy> <naip19.npy> [scores.npz to save or reuse]   (about 10 minutes the first time; needs numpy, scipy, shapely)"""
import sys, os, json, itertools
import numpy as np, shapely
from scipy import ndimage as nd
from shapely.geometry import Polygon
repo, npz, fny, fna = sys.argv[1:5]; cache = sys.argv[5] if len(sys.argv) > 5 else None
d = json.load(open(repo + '/campus/westpoint.json')); e = d['elev']; H = np.array(e['h'], float).reshape(e['rows'], e['cols'])
X0, Y1, R = e['x0'], e['y0'] + (e['rows'] - 1)*e['step'], 0.5; SEAM = 315.0; PLANT = (0.09, -0.06); KS = np.arange(-0.6, 0.601, 0.03); st = KS[1] - KS[0]
PHOTO = {'ny': (fny, (-0.5, -0.5)), 'na': (fna, (-1.25, 0.25))}   # file, ground-level offset measured earlier (m)


def ground(x, y):
    fx, fy = np.clip((x - e['x0'])/e['step'], 0, e['cols'] - 1.001), np.clip((y - e['y0'])/e['step'], 0, e['rows'] - 1.001)
    i, j = fx.astype(int), fy.astype(int); u, v = fx - i, fy - j
    return (H[j, i]*(1 - u) + H[j, i + 1]*u)*(1 - v) + (H[j + 1, i]*(1 - u) + H[j + 1, i + 1]*u)*v


def edges():   # per building: x, y, edge direction (as a normal), height above ground
    L = np.load(npz); k = L['c'] != 7; X, Y, Z = (L[q][k].astype(float) for q in 'xyz'); lx, ly = np.floor(X.min()), np.floor(Y.min())
    nx, ny = int(X.max() - lx) + 2, int(Y.max() - ly) + 2; D = np.full(nx*ny, -99.0); np.maximum.at(D, (Y - ly).astype(int)*nx + (X - lx).astype(int), Z); D = D.reshape(ny, nx)
    D = D[tuple(nd.distance_transform_edt(D < -50, return_distances=False, return_indices=True))]; yy, xx = np.indices(D.shape); hh = D - ground(lx + xx + 0.5, ly + yy + 0.5)
    flat = sum(abs(D - np.roll(D, s, (0, 1))) < 0.5 for s in itertools.product((-1, 0, 1), repeat=2) if s != (0, 0)) >= 3   # roofs are smooth, tree tops aren't
    gy, gx = np.gradient(nd.gaussian_filter(np.clip(hh, 0, 40), 1.2)); gm = np.hypot(gx, gy) + 1e-6; out = {}
    for i, b in enumerate(d['buildings']):
        g = Polygon(np.array(b['p'], float).reshape(-1, 2)).buffer(0)
        if 'r' not in b or g.area < 90: continue
        g = g.buffer(4); a0, b0, a1, b1 = g.bounds; c0, c1, r0, r1 = int(a0 - lx), int(a1 - lx + 1), int(b0 - ly), int(b1 - ly + 1)
        if c0 < 2 or r0 < 2 or c1 > nx - 3 or r1 > ny - 3: continue
        s = (slice(r0, r1), slice(c0, c1)); up = shapely.contains_xy(g, lx + xx[s] + 0.5, ly + yy[s] + 0.5) & flat[s] & (hh[s] > 3.5) & (hh[s] < 60); o = []
        for dr, dc in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            m = up & (D[s] - np.roll(D, (-dr, -dc), (0, 1))[s] > 3) & (gm[s] > 0.8); r, c = np.nonzero(m)
            o.append(np.c_[lx + c0 + c + 0.5 + dc*0.5, ly + r0 + r + 0.5 + dr*0.5, gx[s][m]/gm[s][m], gy[s][m]/gm[s][m], hh[s][m]])
        o = np.vstack(o)
        if len(o) >= 25: out[i] = o
    return out


def scores(f, off, S):
    g = np.asarray(np.load(f, mmap_mode='r')).astype(np.float32).mean(2); s = nd.gaussian_filter(g, 0.8); GX, GY = nd.sobel(s, 1), nd.sobel(s, 0)
    m = np.sqrt(nd.gaussian_filter(GX*GX + GY*GY, 8)) + 12; GX /= m; GY /= m; res = []
    for pl in ((0, 0), PLANT):
        M = []
        for i in S:
            x, y, nx, ny, h = S[i].T; A = np.zeros((len(KS), len(KS)), np.float32)
            C = np.round((x + off[0] + (KS + pl[0])[:, None]*h - X0)/R).astype(int).clip(0, GX.shape[1] - 1); Q = np.round((Y1 - y - off[1] - (KS + pl[1])[:, None]*h)/R).astype(int).clip(0, GX.shape[0] - 1)
            for a in range(len(KS)): A[a] = np.minimum(abs(GX[Q[a][None], C]*nx - GY[Q[a][None], C]*ny), 2).mean(1)
            M.append(nd.gaussian_filter((A - A.mean())*np.sqrt(len(x))*min(2.5, np.median(h)/7), 0.7))
        res.append(np.array(M))
    return res


if cache and os.path.exists(cache):
    z = np.load(cache); ids, ctr, npt = z['ids'], z['ctr'], z['npt']; MAPS = {k: (z[k], z[k + '_p']) for k in PHOTO}; print('reused scores')
else:
    S = edges(); ids = np.array(list(S)); ctr = np.array([S[i][:, :2].mean(0) for i in S]); npt = np.array([len(S[i]) for i in S]); MAPS = {k: scores(f, off, S) for k, (f, off) in PHOTO.items()}
    if cache: np.savez(cache, ids=ids, ctr=ctr, npt=npt, **{k + t: v for k in PHOTO for t, v in zip(('', '_p'), MAPS[k])})
n = len(ids); X, Y = ctr.T/1000; q = np.arange(n); print(n, 'buildings with usable LiDAR roof edges')


def at(M, kx, ky):
    a, b = ((np.asarray(v, float)*np.ones(n) - KS[0])/st for v in (ky, kx)); a, b = a.clip(0, len(KS) - 1.001), b.clip(0, len(KS) - 1.001); i, j = a.astype(int), b.astype(int); u, v = a - i, b - j
    return (M[q, i, j]*(1 - u) + M[q, i + 1, j]*u)*(1 - v) + (M[q, i, j + 1]*(1 - u) + M[q, i + 1, j + 1]*u)*v


def peak(M):   # each building's own best lean and how clearly it stands out
    r = []; yy, xx = np.indices(M[0].shape)
    for T in M: a, b = np.unravel_index(T.argmax(), T.shape); f = np.hypot(yy - a, xx - b) > 5; r.append((KS[b], KS[a], (T.max() - T[f].mean())/T[f].std()))
    return np.array(r)


def match(lean_ny):   # second method: 2025 roof -> same roof in the 2019 photo. Returns {building: (kx, ky)} for clear matches
    def rough(f): a = np.asarray(np.load(f, mmap_mode='r')).astype(np.float32).mean(2); a = nd.gaussian_filter(a, 1.0); return np.hypot(nd.sobel(a, 0), nd.sobel(a, 1))
    (fa, oa), (fb, ob) = PHOTO['ny'], PHOTO['na']; GA, GB = rough(fa), rough(fb); RFx = json.load(open(repo + '/campus/roofs.json')); out = {}
    for i, r in RFx.items():
        if 's' not in r: continue
        g = Polygon(np.array(d['buildings'][int(i)]['p'], float).reshape(-1, 2)).buffer(0); T = []
        if g.area < 500: continue
        for s in r['s']: w = Polygon(np.array(s[1]).reshape(-1, 2)/10).buffer(0); c = w.centroid; T.append((s[0][0] + s[0][1]*c.x + s[0][2]*c.y, w.area))
        T = np.array(sorted(T)); z = T[np.searchsorted(T[:, 1].cumsum(), T[:, 1].sum()/2), 0]; cx, cy = g.centroid.x, g.centroid.y; h = z - float(ground(np.array([cx]), np.array([cy]))[0])   # height of the main roof
        if h < 9: continue
        kx, ky = lean_ny(cx, cy); a0, b0, a1, b1 = g.bounds; x, y = np.meshgrid(np.arange(a0 - 2, a1 + 2, 0.5), np.arange(b0 - 2, b1 + 2, 0.5)); m = shapely.contains_xy(g.buffer(1.5), x, y); x, y = x[m], y[m]
        if len(x) < 1500: continue
        def take(G, dx, dy): v = G[np.round((Y1 - y - dy)/R).astype(int).clip(0, G.shape[0] - 1), np.round((x + dx - X0)/R).astype(int).clip(0, G.shape[1] - 1)]; v = np.minimum(v, np.percentile(v, 95)); return (v - v.mean())/(v.std() + 1e-6)
        A = take(GA, oa[0] + kx*h, oa[1] + ky*h); C = sorted((((A*take(GB, ob[0] + dx, ob[1] + dy)).mean(), dx, dy) for dx in np.arange(-16, 16.1, 0.5) for dy in np.arange(-6, 6.1, 0.5)), reverse=True)
        nxt = max(c[0] for c in C if np.hypot(c[1] - C[0][1], c[2] - C[0][2]) > 3)
        if C[0][0] > 0.25 and C[0][0] > 1.25*nxt: out[int(i)] = (C[0][1]/h, C[0][2]/h)
    return out


west = X*1000 < SEAM; models = {}; fail = []
def fit_ny(M):
    best = None
    for g in np.arange(0.10, 0.31, 0.02):
        p, tot = [], 0
        for side in (west, ~west):
            r = max((at(M, a + g*X, c + g*Y)[side].sum(), a, c) for a in np.arange(-0.3, 0.31, 0.02) for c in np.arange(-0.2, 0.11, 0.02)); tot += r[0]; p += r[1:]
        if best is None or tot > best[0]: best = (tot, g, *p)
    return best
def fit_na(M): return max((at(M, a, c).sum(), a, c) for a in np.arange(-0.56, 0.21, 0.01) for c in np.arange(-0.2, 0.21, 0.01))


for k, fit in (('ny', fit_ny), ('na', fit_na)):
    M, Mp = MAPS[k]; f, fp = fit(M), fit(Mp); P = peak(M)
    if k == 'ny':
        _, g, wx, wy, ex, ey = f; kx, ky = np.where(west, wx, ex) + g*X, np.where(west, wy, ey) + g*Y; found = [(fp[2] - wx, fp[3] - wy), (fp[4] - ex, fp[5] - ey)]
        models[k] = lambda x, y, p=f: ((p[2] if x < SEAM else p[4]) + p[1]*x/1000, (p[3] if x < SEAM else p[5]) + p[1]*y/1000)
        print('## 2025: lean change %.2f per km (camera about %.1f km up) | west photo E%+.2f N%+.2f | east photo E%+.2f N%+.2f (at x = y = 0)' % (g, 1/g, wx, wy, ex, ey))
    else:
        kx, ky = np.full(n, f[1]), np.full(n, f[2]); found = [(fp[1] - f[1], fp[2] - f[2])]; models[k] = lambda x, y, p=f: (p[1], p[2]); print('## 2019: E%+.2f N%+.2f everywhere' % f[1:])
    strong = (P[:, 2] > 4.5) & (npt > 60); near = np.hypot(P[:, 0] - kx, P[:, 1] - ky)[strong]; big = npt > 120
    better = (at(M, kx, ky) > at(M, 0, 0))[big].mean(); okp = all(abs(a + PLANT[0]) < 0.035 and abs(c + PLANT[1]) < 0.035 for a, c in found)
    print('   planted lean should move the answer by E%+.2f N%+.2f; it moved by %s -> %s' % (-PLANT[0], -PLANT[1], ['E%+.2f N%+.2f' % t for t in found], 'found' if okp else 'NOT FOUND'))
    print('   strong buildings (%d): typical difference from the model %.3f (%.1f m on a 20 m roof); within 0.09: %.0f%% | big buildings that fit better with the lean: %.0f%% of %d' % (strong.sum(), np.median(near), 20*np.median(near), 100*(near < 0.09).mean(), 100*better, big.sum()))
    good = okp and better >= 0.75
    if k == 'ny': good &= (near < 0.09).mean() >= 0.8
    else:   # the two methods must agree on the typical lean
        MT = match(models['ny']); med = np.median(list(MT.values()), 0); gap = float(np.hypot(med[0] - f[1], med[1] - f[2])); good &= len(MT) >= 10 and gap < 0.04; own = {}
        for j, i in enumerate(ids.tolist()):
            if i in MT and P[j, 2] > 4 and np.hypot(P[j, 0] - MT[i][0], P[j, 1] - MT[i][1]) < 0.08: own[i] = ((P[j, 0] + MT[i][0])/2, (P[j, 1] + MT[i][1])/2)
        print('   photo-to-photo check: %d clear roofs, typical lean E%+.3f N%+.3f, %.3f from the model | both methods agree on %d buildings, so each of those gets its own lean:' % (len(MT), *med, gap, len(own)))
        print('   ', ', '.join('%s E%+.2f N%+.2f' % (d['buildings'][i].get('n', '#%d' % i), *v) for i, v in own.items()))
    if not good: fail.append(k)
if fail: print('FAILED for', fail, '- nothing saved'); sys.exit(1)
RF = json.load(open(repo + '/campus/roofs.json'))
for k, b in enumerate(d['buildings']):   # every building gets photo color, even ones that kept their simple roof
    i = str(k); RF.setdefault(i, {}); x, y = np.array(d['buildings'][int(i)]['p'], float).reshape(-1, 2).mean(0); RF[i]['l'] = [round(float(v), 3) for v in (*models['ny'](x, y), *(own.get(int(i)) or models['na'](x, y)))]
    if 'r' not in b: RF[i]['l'][2] = 999   # no roof in the 2022 LiDAR (often newer buildings): never use the 2019 photo for it
json.dump(RF, open(repo + '/campus/roofs.json', 'w'), separators=(',', ':')); print('saved lean for', len(RF), 'buildings')
