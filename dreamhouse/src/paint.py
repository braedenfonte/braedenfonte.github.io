import sys, glob, os
from PIL import Image
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tex"); os.makedirs(out, exist_ok=True)
for f in glob.glob(sys.argv[1] + "/*.rgba"):   # rows are stored bottom first, the order the 3D code wants
    name, n = os.path.basename(f)[:-5].rsplit("_", 1); n = int(n)
    Image.frombytes("RGBA", (n, n), open(f, "rb").read()).convert("RGB").save(os.path.join(out, name + ".webp"), quality=88 if name.endswith("-n") else 82, method=6)
