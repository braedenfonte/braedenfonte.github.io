"""Real roof shapes from the 2022 LiDAR. Each building is split into flat or sloped sections, each with its own height.
 1. Lay a grid over the building, lined up with its walls, and take the typical LiDAR height in each cell.
 2. Find flat and sloped surfaces (RANSAC planes, kept as connected patches), then give leftover cells to the best-fitting neighbour.
 3. Turn the patches into shapes that share edges exactly (no gaps), and trim them to the building outline.
20% of the LiDAR points are never used to make the shapes. They only test the result, next to the old roof.
A building keeps its old roof unless the new one fits those test points better.
Writes campus/roofs.json: {building index: {"o": [x0, y0], "s": [[plane, ring, hole, ...], ...]}}.
 o is the point the planes are measured from. plane = [height at o in m, rise per m east, rise per m north].
 A ring is flat [x, y, ...] in decimetres from o.
Usage: python lidar_roofs.py <repo> <lidar.npz> [building name]   (needs numpy, scipy, shapely 2.1+)"""
import sys, json, math
import numpy as np, shapely
from shapely.geometry import Polygon, box
from shapely import affinity
from scipy import ndimage as nd
repo, npz = sys.argv[1:3]; only = sys.argv[3] if len(sys.argv) > 3 else None
d = json.load(open(repo + '/campus/westpoint.json')); e = d['elev']; H = np.array(e['h'], float).reshape(e['rows'], e['cols'])
L = np.load(npz); X, Y, Z, C = (L[k] for k in 'xyzc'); keep = C != 7
X, Y, Z = X[keep].astype(float), Y[keep].astype(float), Z[keep].astype(float)
order = np.argsort(Y); X, Y, Z = X[order], Y[order], Z[order]
test = np.random.default_rng(7).random(len(X)) < 0.2   # held back


def ground(x, y):
    fx, fy = np.clip((x - e['x0'])/e['step'], 0, e['cols'] - 1.001), np.clip((y - e['y0'])/e['step'], 0, e['rows'] - 1.001)
    i, j = fx.astype(int), fy.astype(int); u, v = fx - i, fy - j
    return (H[j, i]*(1 - u) + H[j, i + 1]*u)*(1 - v) + (H[j + 1, i]*(1 - u) + H[j + 1, i + 1]*u)*v


def direction(P):   # main wall direction: wall angles (mod 90 degrees), longer walls count more
    v = np.roll(P, -1, 0) - P; ln = np.hypot(*v.T); a = np.arctan2(v[:, 1], v[:, 0])
    return math.atan2((ln**1.5*np.sin(4*a)).sum(), (ln**1.5*np.cos(4*a)).sum())/4


FOUR = nd.generate_binary_structure(2, 1)


def planes(G, inside, cell, house, rng):
    """Label the cells of G (heights, rows x cols) with surfaces. Returns labels and planes [a, b, c]: a + b*col + c*row."""
    R, K = np.indices(G.shape); lab = np.full(G.shape, -1); fits = []
    least = (7 if house else 10)/cell**2; tol = 0.28 if house else 0.22
    for _ in range(60):
        free = inside & (lab < 0); rr, kk = np.nonzero(free)
        if len(rr) < least: break
        z = G[rr, kk]; cands = []
        for t in range(110):
            i = rng.integers(len(rr))
            if t % 3 == 0: p = (z[i], 0.0, 0.0)
            else:
                near = np.flatnonzero((abs(rr - rr[i]) < 5/cell) & (abs(kk - kk[i]) < 5/cell))
                if len(near) < 5: continue
                j = rng.choice(near, 3, replace=False); M = np.c_[np.ones(3), kk[j], rr[j]]
                if abs(np.linalg.det(M)) < 2: continue
                p = tuple(np.linalg.solve(M, z[j]))
                if math.hypot(p[1], p[2])/cell > 1.6: continue
            n = (abs(z - p[0] - p[1]*kk - p[2]*rr) < tol).sum(); cands.append((n*(1.12 if p[1] == p[2] == 0 else 1), p))
        cands.sort(key=lambda q: -q[0]); best = None
        for _, p in cands[:8]:
            for _ in range(2):
                ok = free & (abs(G - p[0] - p[1]*K - p[2]*R) < tol); lb, n = nd.label(ok, FOUR)
                if not n: break
                s = np.bincount(lb.ravel())[1:]; m = lb == s.argmax() + 1
                if m.sum() < least: break
                if p[1] or p[2]:
                    f = np.linalg.lstsq(np.c_[np.ones(m.sum()), K[m], R[m]], G[m], rcond=None)[0]; p = tuple(f)
                else: p = (float(np.median(G[m])), 0.0, 0.0)
            else:
                sc = m.sum()*(1.12 if p[1] == p[2] == 0 else 1)
                if best is None or sc > best[0]: best = (sc, m, p)
        if best is None: break
        _, m, p = best
        if math.hypot(p[1], p[2])/cell < 0.045: p = (float(np.median(G[m])), 0.0, 0.0)   # under about 2.5 degrees: flat
        lab[m] = len(fits); fits.append(p)
    if not fits: return None, None
    for _ in range(400):   # leftover cells join the touching surface that fits them best
        todo = inside & (lab < 0)
        if not todo.any(): break
        bestd, bestl = np.full(G.shape, 1e9), np.full(G.shape, -1)
        for dr, dk in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = np.full(G.shape, -1); a = lab[max(0, dr):G.shape[0] + min(0, dr), max(0, dk):G.shape[1] + min(0, dk)]
            q[max(0, -dr):G.shape[0] + min(0, -dr), max(0, -dk):G.shape[1] + min(0, -dk)] = a
            F = np.array(fits + [(1e9, 0, 0)]); f = F[q]; dz = abs(G - f[..., 0] - f[..., 1]*K - f[..., 2]*R); up = todo & (q >= 0) & (dz < bestd); bestd[up], bestl[up] = dz[up], q[up]
        new = bestl >= 0
        if not new.any(): break
        lab[new] = bestl[new]
    while len(fits) > 1:   # neighbours that one surface fits well (like slight drainage slopes) become one clean section
        pair = set()
        for A, B_ in ((lab[1:], lab[:-1]), (lab[:, 1:], lab[:, :-1])):
            m = (A != B_) & (A >= 0) & (B_ >= 0); pair |= {(min(q), max(q)) for q in zip(A[m].tolist(), B_[m].tolist())}
        best = None
        for a, b_ in pair:
            m = (lab == a) | (lab == b_); M = np.c_[np.ones(m.sum()), K[m], R[m]]; f = np.linalg.lstsq(M, G[m], rcond=None)[0]
            if math.hypot(f[1], f[2])/cell < 0.06: f = np.array([np.median(G[m]), 0, 0])
            er = abs(G[m] - M @ f); la = lab[m]; w = max(er[la == a].mean(), er[la == b_].mean())
            low = max(math.hypot(*fits[q][1:]) for q in (a, b_))/cell < 0.1   # both nearly flat: allow a little more
            if w < (0.42 if low else 0.28) and (best is None or w < best[0]): best = (w, a, b_, tuple(f))
        if best is None: break
        _, a, b_, f = best; lab[lab == b_] = a; fits[a] = f; last = len(fits) - 1
        if b_ != last: lab[lab == last] = b_; fits[b_] = fits[last]
        fits.pop()
    for _ in range(2):   # tidy ragged borders: single cells follow their neighbours
        cnt = np.stack([nd.uniform_filter((lab == k).astype(np.float32), 3) for k in range(len(fits))]); win = cnt.argmax(0); flip = inside & (cnt.max(0) > 0.62); lab[flip] = win[flip]
    return lab, fits


def build(b, rng):
    P = np.array(b['p'], float).reshape(-1, 2); poly = Polygon(P).buffer(0)
    if poly.geom_type != 'Polygon' or poly.area < 25: return None
    house = b['k'] == 'house'; cell = 0.8 if poly.area < 350 else 1.0; lo, hi = P.min(0), P.max(0)
    s = slice(np.searchsorted(Y, lo[1]), np.searchsorted(Y, hi[1])); k = np.flatnonzero((X[s] > lo[0]) & (X[s] < hi[0])) + s.start
    k = k[shapely.contains_xy(poly, X[k], Y[k])]
    if len(k) < 40: return None
    g = float(ground(P[:, 0], P[:, 1]).min()); gm = float(np.median(ground(P[:, 0], P[:, 1])))
    ok = Z[k] > g + 2.0
    if house: ok &= Z[k] < gm + 13   # higher than any house here: a tree hanging over it
    k = k[ok]
    if len(k) < 40: return None
    tr, te = k[~test[k]], k[test[k]]
    th = direction(P); u, v = np.array([math.cos(th), math.sin(th)]), np.array([-math.sin(th), math.cos(th)]); o = np.round(P.mean(0))
    Q = P - o; a0, b0 = (Q @ u).min() - 2*cell, (Q @ v).min() - 2*cell; nk, nr = int(((Q @ u).max() - a0)/cell) + 3, int(((Q @ v).max() - b0)/cell) + 3
    xy = np.c_[X[tr], Y[tr]] - o; kk, rr = ((xy @ u - a0)/cell).astype(int), ((xy @ v - b0)/cell).astype(int)
    G = np.full((nr, nk), np.nan); ids = rr*nk + kk; so = np.lexsort((Z[tr], ids)); cs, first, n = np.unique(ids[so], return_index=True, return_counts=True)
    G.ravel()[cs] = Z[tr][so][first + ((n - 1)*0.6).astype(int)]   # a little above the middle, so wall hits don't pull the roof down
    R, K = np.indices(G.shape); ctr = o + np.outer(a0 + (K.ravel() + 0.5)*cell, u) + np.outer(b0 + (R.ravel() + 0.5)*cell, v)
    inside = shapely.contains_xy(poly.buffer(0.35), ctr[:, 0], ctr[:, 1]).reshape(G.shape)
    if np.isfinite(G[inside]).mean() < 0.45: return None
    idx = nd.distance_transform_edt(np.isnan(G), return_distances=False, return_indices=True); G = G[tuple(idx)]; G = nd.median_filter(G, 3)
    lab, fits = planes(G, inside, cell, house, rng)
    if lab is None: return None
    idx = nd.distance_transform_edt(~inside | (lab < 0), return_distances=False, return_indices=True); lab = lab[tuple(idx)]   # spread past the outline, then trim
    regs, reg_l = [], []
    for l in range(len(fits)):
        cc, n = nd.label(lab == l, FOUR)
        for q in range(1, n + 1):
            m = cc == q; runs = []
            for r in np.flatnonzero(m.any(1)):
                w = np.flatnonzero(np.diff(np.r_[0, m[r].astype(int), 0]))
                runs += [box(x0, r, x1, r + 1) for x0, x1 in zip(w[::2], w[1::2])]
            g_ = shapely.unary_union(runs); regs += [g_] if g_.geom_type == 'Polygon' else list(g_.geoms); reg_l += [l]*(len(regs) - len(reg_l))
    simp = shapely.coverage_simplify(np.array(regs, object), 1.15, simplify_boundary=False)
    out = []
    for g_, l in zip(simp, reg_l):
        A, Bk, Cr = fits[l]   # plane in cells -> metres east and north from o. Cell centres sit at +0.5
        pa, pb = Bk/cell, Cr/cell; h0 = A - 0.5*Bk - 0.5*Cr - pa*a0 - pb*b0; gx, gy = pa*u[0] + pb*v[0], pa*u[1] + pb*v[1]
        w = affinity.affine_transform(g_, [cell*u[0], cell*v[0], cell*u[1], cell*v[1], a0*u[0] + b0*v[0], a0*u[1] + b0*v[1]])
        c = w.intersection(affinity.translate(poly, -o[0], -o[1]))
        for q in getattr(c, 'geoms', [c]):
            if q.geom_type != 'Polygon' or q.area < 0.3: continue
            q = shapely.set_precision(q, 0.1)
            for q2 in getattr(q, 'geoms', [q]):
                if q2.geom_type == 'Polygon' and q2.area > 0.2: out.append(((h0, gx, gy), q2))
    if not out: return None
    px, py, pz = X[te] - o[0], Y[te] - o[1], Z[te]; new = np.full(len(te), np.nan)
    for (h0, gx, gy), q in out:
        m = shapely.contains_xy(q, px, py); new[m] = h0 + gx*px[m] + gy*py[m]
    core = shapely.contains_xy(affinity.translate(poly.buffer(-1.2), -o[0], -o[1]), px, py)   # 1.2 m inside the outline: roof, not wall or ground hits
    return dict(o=o, parts=out, te=(px, py, pz), new=new, poly=poly, g=g, core=core)


def old_roof(b, px, py, o):   # what the map draws today
    P = np.array(b['p'], float).reshape(-1, 2) - o
    if b['k'] != 'house': return np.full(len(px), b['r'])
    v = np.roll(P, -1, 0) - P; i = int(np.hypot(*v.T).argmax()); u = v[i]/np.hypot(*v[i]); w = np.array([-u[1], u[0]]); A, D = P @ u, P @ w
    area = abs((P[:, 0]*np.roll(P[:, 1], -1) - P[:, 1]*np.roll(P[:, 0], -1)).sum())/2
    if area/(np.ptp(A)*np.ptp(D)) < 0.82: return np.full(len(px), b['r'])
    rise = min(4.5, max(1.6, np.ptp(D)*0.36)); half = np.ptp(D)/2 + 0.5; dd = abs(px*w[0] + py*w[1] - (D.min() + D.max())/2)
    return b['r'] - rise/2 + rise*np.clip(1 - dd/half, 0, 1)


res, rows, allold, allnew, everyold, everynew = {}, [], [], [], [], []
for i, b in enumerate(d['buildings']):
    if 'r' not in b or (only and b.get('n') != only): continue
    r = build(b, np.random.default_rng(1000 + i))
    if r is None: rows.append((i, b.get('n', ''), b['k'], 0, 0, 0, 0, 'not enough points')); continue
    px, py, pz = r['te']; eo, en = abs(old_roof(b, px, py, r['o']) - pz), abs(r['new'] - pz); m = np.isfinite(en) & r['core']; edge = np.isfinite(en)
    if m.sum() < 8: rows.append((i, b.get('n', ''), b['k'], 0, 0, 0, 0, 'too few test points')); continue
    fo, fn, mo, mn = (eo[m] < 0.5).mean(), (en[m] < 0.5).mean(), np.minimum(eo[m], 3).mean(), np.minimum(en[m], 3).mean()
    use = fn > fo and mn < mo and (fn > 0.55 or mn < 0.65*mo);   # clearly right, or a big improvement
    rows.append((i, b.get('n', ''), b['k'], fo, fn, mo, mn, '' if use else 'kept old roof'))
    allold.append(eo[m]); allnew.append(en[m] if use else eo[m])
    everyold.append(eo[edge]); everynew.append(en[edge] if use else eo[edge])
    if not use: continue
    S = []
    for (h0, gx, gy), q in r['parts']:
        S.append([[round(h0, 2), round(gx, 4), round(gy, 4)]] + [[int(round(c*10)) for pt in list(ring.coords)[:-1] for c in pt] for ring in [q.exterior, *q.interiors]])
    res[i] = {'o': [int(r['o'][0]), int(r['o'][1])], 's': S}
if not only: json.dump(res, open(repo + '/campus/roofs.json', 'w'), separators=(',', ':'))
ao, an = np.concatenate(allold), np.concatenate(allnew)
print('measured', len(rows), 'buildings | new roofs', len(res), '| sections', sum(len(v['s']) for v in res.values()), '| corners', sum(len(r)//2 for v in res.values() for s in v['s'] for r in s[1:]))
print('TEST POINTS (never used), at least 1.2 m inside the outline: %d | within 0.5 m: old %.1f%% -> new %.1f%% | typical (median) miss: old %.2f m -> new %.2f m | more than 3 m off: old %.1f%% -> new %.1f%%' % (len(ao), 100*(ao < .5).mean(), 100*(an < .5).mean(), np.median(ao), np.median(an), 100*(ao > 3).mean(), 100*(an > 3).mean()))
eo, en = np.concatenate(everyold), np.concatenate(everynew); print('including wall and ground hits along the edges: %d points | within 0.5 m: old %.1f%% -> new %.1f%%' % (len(eo), 100*(eo < .5).mean(), 100*(en < .5).mean()))
for kd in ('barracks', 'hall', 'house'):
    q = [r for r in rows if r[2] == kd and r[4]]; print(kd, 'share of test points within 0.5 m, typical building: old %.0f%% -> new %.0f%%' % (100*np.median([r[3] for r in q] or [0]), 100*np.median([r[4] for r in q] or [0])), '| kept old:', sum(1 for r in q if r[7]), 'of', len(q))
for r in rows:
    if r[1]: print('%-34s old %3.0f%% new %3.0f%% | average miss (3 m cap) %.2f -> %.2f  %s sections=%s' % (r[1][:34], 100*r[3], 100*r[4], r[5], r[6], r[7], len(res[r[0]]['s']) if r[0] in res else '-'))
