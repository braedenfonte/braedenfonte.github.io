# turns the raw light picture from bake.mjs into tex/klight.webp: python dreamhouse/src/light.py <temp folder>  (needs numpy and Pillow)
# stored as sqrt(light / 6), with a touch of noise so smooth walls don't show steps
import sys, json, os, numpy as np
from PIL import Image
t = sys.argv[1]; w, h = json.load(open(t + "/klight.json")); a = np.fromfile(t + "/klight.f32", "float32").reshape(h, w, 3)
v = np.sqrt(np.clip(a/6, 0, 1))*255; print("picture", w, h, "brighter than it can hold:", float((a > 6).mean())); v += np.random.default_rng(1).random(v.shape[:2])[..., None]
Image.fromarray(np.clip(np.floor(v), 0, 255).astype("uint8")).save(os.path.join(os.path.dirname(__file__), "..", "tex", "klight.webp"), quality=93, method=6)
