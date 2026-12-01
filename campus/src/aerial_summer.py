"""Summer ground photos for the 3D map: USDA NAIP, September 2019 (public domain, credit shown on the map).
These ARE stored in the repo. The sharper 2025 New York photos are not: the map loads those live from the state's own service.
Writes campus/aerial/summer.webp (1 m), summer-s.webp (2 m, phones and first view), summer-core.webp (0.6 m, central campus).
Usage: python aerial_summer.py <repo>   (needs pillow)"""
import sys, io, os, json, math, time, urllib.request
from PIL import Image
repo = sys.argv[1]; d = json.load(open(repo + '/campus/westpoint.json')); e = d['elev']; lat0, lon0 = d['lat0'], d['lon0']
KY, KX, A = 110574.0, 111320.0*math.cos(math.radians(lat0)), 6378137.0
DX, DY = -1.25, 0.25   # measured: where this photo sits compared with our map (m)
merc = lambda x, y: (A*math.radians(lon0 + x/KX), A*math.log(math.tan(math.pi/4 + math.radians(lat0 + y/KY)/2)))


def get(x0, y0, x1, y1, w, hh):   # web mercator + matching shape, or ArcGIS silently draws a bigger area
    a, b = merc(x0 + DX, y0 + DY), merc(x1 + DX, y1 + DY); h = round(w*(b[1] - a[1])/(b[0] - a[0]))
    u = ('https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?'
         f'bbox={a[0]:.3f},{a[1]:.3f},{b[0]:.3f},{b[1]:.3f}&bboxSR=3857&imageSR=3857&size={w},{h}&format=jpg&compressionQuality=95&interpolation=RSP_BilinearInterpolation&f=image')
    for t in range(5):
        try: return Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=120).read())).convert('RGB').resize((w, hh), Image.LANCZOS)
        except Exception as x:
            if t == 4: raise
            print('retry', x); time.sleep(4)


X0, Y0 = e['x0'], e['y0']; X1, Y1 = X0 + (e['cols'] - 1)*e['step'], Y0 + (e['rows'] - 1)*e['step']
out = repo + '/campus/aerial/'; os.makedirs(out, exist_ok=True)
full = get(X0, Y0, X1, Y1, int(X1 - X0), int(Y1 - Y0)); full.save(out + 'summer.webp', quality=74, method=6)
full.resize((full.width//2, full.height//2), Image.LANCZOS).save(out + 'summer-s.webp', quality=72, method=6)
get(-150, 350, 850, 1350, 1667, 1667).save(out + 'summer-core.webp', quality=76, method=6)
for f in sorted(os.listdir(out)): print(f, os.path.getsize(out + f)//1024, 'KB')
