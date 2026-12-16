# Same job as light.py (raw kitchen light picture from bake.mjs -> tex/klight.webp), but needs only Pillow, no numpy.
# python dreamhouse/src/light_nonumpy.py <temp folder>
# stored as sqrt(light / 6), with a touch of noise so smooth walls don't show steps
import sys, json, os, array, math, random
from PIL import Image
t = sys.argv[1]; w, h = json.load(open(os.path.join(t, "klight.json")))
a = array.array("f"); a.frombytes(open(os.path.join(t, "klight.f32"), "rb").read()); assert len(a) == w*h*3, (len(a), w, h)
rnd = random.Random(1); out = bytearray(len(a)); over = 0; sq = math.sqrt
for p in range(w*h):
    n = rnd.random(); i = p*3
    for k in range(3):
        x = a[i + k]
        if x > 6: over += 1
        v = sq(min(max(x/6, 0.0), 1.0))*255 + n
        out[i + k] = 255 if v >= 255 else (0 if v < 0 else int(v))
print("picture", w, h, "brighter than it can hold:", over/len(a))
Image.frombytes("RGB", (w, h), bytes(out)).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tex", "klight.webp"), quality=93, method=6)
