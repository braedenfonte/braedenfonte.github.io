"""Detailed ground (1 m) for the steep, cut-up area around Thayer Hall, from the 2022 LiDAR's own ground points.
The map's main ground has a height only every 10 m, which can't show the cut where the road to South Dock passes under
Cullum Road, or the gaps that the bridges span. This patch replaces it there. Bridge decks are found from the LiDAR too:
inside each OpenStreetMap bridge (except the hand-built footbridge, layer 2), wherever the surface is well above the ground.
Writes campus/terrain-fine.json: {x0, y0, step, cols, rows, g: ground in dm (row 0 = south), d: [cell, deck dm, ...]}.
The edge blends into the main ground over 8 m so there's no seam.
Usage: python fine_terrain.py <repo> <lidar.npz>   (needs numpy, scipy, shapely)"""
import sys, json, gzip
import numpy as np, shapely
from scipy import ndimage as nd
from scipy.interpolate import griddata
from shapely.geometry import LineString
repo, npz = sys.argv[1:3]
X0, Y0, X1, Y1, ST = 330, 260, 520, 680, 1.0          # the patch (m), lined up with the main 10 m grid
d = json.load(open(repo + '/campus/westpoint.json')); e = d['elev']; H = np.array(e['h'], float).reshape(e['rows'], e['cols'])
cols, rows = int((X1 - X0)/ST) + 1, int((Y1 - Y0)/ST) + 1
L = np.load(npz); x, y, z, c = L['x'], L['y'], L['z'], L['c']; k = (x > X0 - 2) & (x < X1 + 2) & (y > Y0 - 2) & (y < Y1 + 2); x, y, z, c = x[k], y[k], z[k], c[k]
ci, ri = np.clip(np.round((x - X0)/ST).astype(int), 0, cols - 1), np.clip(np.round((y - Y0)/ST).astype(int), 0, rows - 1)
G = np.full(rows*cols, np.nan); g = c == 2; s = np.argsort(z[g]); G[(ri[g]*cols + ci[g])[s]] = z[g][s]; G = G.reshape(rows, cols)   # highest ground point per cell
ids = ri*cols + ci; o = np.lexsort((z, ids)); u, first, n = np.unique(ids[o], return_index=True, return_counts=True)
S = np.full(rows*cols, np.nan); S[u] = z[o][first + (n - 1)//2]; S = S.reshape(rows, cols)   # typical surface per cell: a few returns fall through gaps in a deck, so not the lowest
ok = ~np.isnan(G); R, C = np.nonzero(ok); RR, CC = np.mgrid[0:rows, 0:cols]
Gf = griddata((R, C), G[ok], (RR, CC), method='linear'); m = np.isnan(Gf); Gf[m] = G[tuple(nd.distance_transform_edt(~ok, return_distances=False, return_indices=True))][m]
Gf = nd.median_filter(Gf, 3)
# main ground on the same points, exactly as the 3D map's triangles draw it (each 10 m cell split along its diagonal)
def coarse(px, py):
    fx, fy = (px - e['x0'])/e['step'], (py - e['y0'])/e['step']; i, j = np.floor(fx).astype(int), np.floor(fy).astype(int); u, v = fx - i, fy - j
    a, b, cc, dd = H[j, i], H[j, i + 1], H[j + 1, i], H[j + 1, i + 1]
    return np.where(u >= v, a + u*(b - a) + v*(dd - b), a + v*(cc - a) + u*(dd - cc))
PX, PY = X0 + CC*ST, Y0 + RR*ST; Cz = coarse(PX, PY)
edge = np.minimum.reduce([PX - X0, X1 - PX, PY - Y0, Y1 - PY]); w = np.clip(edge/8, 0, 1); w = w*w*(3 - 2*w)
Gz = Cz + (Gf - Cz)*w
# bridge decks
raw = json.load(gzip.open(repo + '/campus/src/westpoint-raw.json.gz')); deck = np.zeros((rows, cols))
W = {'unclassified': 9, 'service': 8, 'pedestrian': 4.5, 'footway': 3, 'steps': 2.5}
for el in raw['elems']:
    t = el['t']
    if el['k'] != 'w' or not t.get('bridge') or t.get('layer') == '2' or t.get('highway') not in W: continue
    p = [(el['g'][i]/10, el['g'][i + 1]/10) for i in range(0, len(el['g']), 2)]
    if not any(X0 < a < X1 and Y0 < b < Y1 for a, b in p): continue
    area = LineString(p).buffer(W[t['highway']]/2, cap_style=2); inside = shapely.contains_xy(area, PX, PY)
    up = inside & (S - Gz > 1.2); deck[up] = S[up]
deck = np.where(deck > 0, nd.median_filter(np.where(deck > 0, deck, np.nan), 3, mode='nearest'), 0); deck = np.nan_to_num(deck)
deck[(deck > 0) & (deck - Gz < 1.2)] = 0
cells = np.flatnonzero(deck.ravel() > 0)
# each bridge as smooth ribbons: along its centerline every 1 m, the deck height where the LiDAR shows a deck across it
rib = []
for el in raw['elems']:
    t = el['t']
    if el['k'] != 'w' or not t.get('bridge') or t.get('layer') == '2' or t.get('highway') not in W: continue
    p = [(el['g'][i]/10, el['g'][i + 1]/10) for i in range(0, len(el['g']), 2)]
    if not any(X0 < a < X1 and Y0 < b < Y1 for a, b in p): continue
    ln = LineString(p); w = W[t['highway']]; pts = []
    for s_ in np.arange(0, ln.length + 0.01, 1.0):
        q = ln.interpolate(s_); i, j = int(round((q.x - X0)/ST)), int(round((q.y - Y0)/ST)); r = int(np.ceil(w/2/ST))
        if not (r <= i < cols - r and r <= j < rows - r): pts.append(None); continue
        blk = deck[j - r:j + r + 1, i - r:i + r + 1]; v = blk[blk > 0]
        pts.append((q.x, q.y, float(np.median(v))) if v.size >= max(2, 0.25*blk.size) else None)
    z = np.array([p_[2] if p_ else np.nan for p_ in pts]); zs = z.copy()
    for k2 in range(len(z)): win = z[max(0, k2 - 2):k2 + 3]; zs[k2] = np.nanmedian(win) if np.isfinite(win).any() and np.isfinite(z[k2]) else np.nan
    run = []
    for p_, zz in list(zip(pts, zs)) + [(None, np.nan)]:
        if p_ and np.isfinite(zz): run.append((round(p_[0], 1), round(p_[1], 1), round(float(zz), 2)))
        else:
            if len(run) >= 3: rib.append([w] + [v for q in run for v in q])
            run = []
json.dump({'x0': X0, 'y0': Y0, 'step': ST, 'cols': cols, 'rows': rows, 'g': np.round(Gz*10).astype(int).ravel().tolist(),
           'd': [v for q in cells for v in (int(q), int(round(deck.ravel()[q]*10)))], 'r': rib}, open(repo + '/campus/terrain-fine.json', 'w'), separators=(',', ':'))
print('bridge ribbons', len(rib), [round(len(r)/3) for r in rib]); print('patch %dx%d | ground points used %d of %d cells | deck cells %d | biggest change from the main ground: %.1f m deeper, %.1f m higher'
      % (cols, rows, ok.sum(), ok.size, len(cells), -(Gz - Cz).min(), (Gz - Cz).max()))
for nm, q in (('lower road under Cullum Road', (382, 456)), ('road to South Dock', (362, 340)), ('Cullum Road deck', (385, 470)), ('roof entrance', (452, 620)), ('pedestrian bridge', (443, 591))):
    i, j = int(round((q[0] - X0)/ST)), int(round((q[1] - Y0)/ST)); print('  %-28s ground %.1f  deck %s  (main ground was %.1f)' % (nm, Gz[j, i], '%.1f' % deck[j, i] if deck[j, i] else '-', Cz[j, i]))
