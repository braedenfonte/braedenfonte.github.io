"""Check the LiDAR trees against two infrared aerial photos. Run after lidar_trees.py.
 - Summer photo (USDA NAIP 2019): a real tree has leaves in September. No green around it = a wall, lamp or monument: removed.
 - Leaf-off photo (NYS ITS 2025): green in early spring AND dark (needles, not lawn) = evergreen.
In campus/trees.json an evergreen is stored with a NEGATIVE crown radius. Trees past the edge of the terrain are removed.
Only the results are saved. The photos are read from the public services and not stored.
Usage: python aerial_trees.py <repo>   (needs numpy, pillow)"""
import sys, json, io, math, time, urllib.request
import numpy as np
from PIL import Image
repo = sys.argv[1]; d = json.load(open(repo + '/campus/westpoint.json')); e = d['elev']; lat0, lon0 = d['lat0'], d['lon0']
KY, KX, A = 110574.0, 111320.0*math.cos(math.radians(lat0)), 6378137.0
X0, Y0 = e['x0'], e['y0']; X1, Y1 = X0 + (e['cols'] - 1)*e['step'], Y0 + (e['rows'] - 1)*e['step']; R = 0.5   # m per pixel
NAIP = 'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?bandIds=3,0,1&'   # infrared, red, green
NYS = 'https://orthos.its.ny.gov/arcgis/rest/services/wms/2025_cir/MapServer/export?'                              # the same three bands


def merc(x, y):
    return A*math.radians(lon0 + x/KX), A*math.log(math.tan(math.pi/4 + math.radians(lat0 + y/KY)/2))


def photo(base, dx, dy):
    """Whole terrain. (dx, dy) = how far the photo sits from our map (m); it is fetched shifted to cancel that.
    Ask in web mercator with a matching picture shape: otherwise ArcGIS silently draws a bigger area than you asked for."""
    W, H = round((X1 - X0)/R), round((Y1 - Y0)/R); out = np.zeros((H, W, 3), np.float32); tw, th = W//2, H//2
    for j in range(2):
        for i in range(2):
            x, y = X0 + i*tw*R, Y0 + j*th*R; a, b = merc(x + dx, y + dy), merc(x + tw*R + dx, y + th*R + dy); h = round(tw*(b[1] - a[1])/(b[0] - a[0]))
            u = base + f'bbox={a[0]:.3f},{a[1]:.3f},{b[0]:.3f},{b[1]:.3f}&bboxSR=3857&imageSR=3857&size={tw},{h}&format=jpg&f=image'
            for t in range(5):
                try: im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=120).read())).convert('RGB'); break
                except Exception as x2:
                    if t == 4: raise
                    print('retry', x2); time.sleep(4)
            r = H - (j + 1)*th; out[r:r + th, i*tw:(i + 1)*tw] = np.asarray(im.resize((tw, th), Image.LANCZOS))
    return out[..., 0], out[..., 1]


T = np.array(json.load(open(repo + '/campus/trees.json'))).reshape(-1, 4); T[:, 3] = abs(T[:, 3]); x, y, r = T[:, 0]/10, T[:, 1]/10, T[:, 3]/10
col, row = ((x - X0)/R).astype(int), ((Y1 - y)/R).astype(int)


def share(mask, rad):   # share of "yes" pixels in a square around each tree
    c = np.pad(mask.astype(np.float64).cumsum(0).cumsum(1), ((1, 0), (1, 0))); H, W = mask.shape
    a, b, l, q = np.clip(row - rad, 0, H), np.clip(row + rad + 1, 0, H), np.clip(col - rad, 0, W), np.clip(col + rad + 1, 0, W)
    return (c[b, q] - c[a, q] - c[b, l] + c[a, l])/np.maximum(1, (b - a)*(q - l))


on = (x > X0 + 2) & (x < X1 - 2) & (y > Y0 + 2) & (y < Y1 - 2)
n, rd = photo(NAIP, -1.25, 0.25); v = (n - rd)/(n + rd + 1)
green = share(((v > 0.12) & (n > 125)) | ((v > 0.25) & (n > 80)), np.full(len(T), 7)); real = green >= 0.25   # the second test keeps real trees in shade
n, rd = photo(NYS, -0.5, -0.5); pine = share(((n - rd)/(n + rd + 1) > 0.22) & (rd < 66) & (n < 165), np.clip(np.minimum(r, 4)/R, 3, 8).astype(int)) > 0.36
keep = on & (real | pine); print(len(T), 'trees | past the map edge', int((~on).sum()), '| not a real tree', int((on & ~keep).sum()), '| kept', int(keep.sum()), '| evergreen', int((pine & keep).sum()))
T[pine, 3] *= -1
json.dump(T[keep].ravel().tolist(), open(repo + '/campus/trees.json', 'w'), separators=(',', ':'))
