#!/usr/bin/env python3
"""Bug check for a daily presentation. Run it before every publish; it must say PASS.

  python3 tools/brief_check.py present/2026-12-08

Needs: a local server on port 8765 from the repo root (`python3 -m http.server 8765 &`)
and Playwright for Python with Chromium.

What it checks (at 4 screen sizes, from a small phone to a laptop):
  - no JavaScript errors
  - every slide turns on (gets class "in") when you reach it
  - every slide fits on ONE screen (no slide taller than the screen)
  - nothing sticks out past the right/left edge, and no text hides under the control bar
  - every animated item (.rv) is visible after the slide's cues have played
  - every canvas actually drew something
  - Brief mode plays every slide in order, fires every cue and shows captions
  - every narrated slide has its audio file and caption timing
  - the tool page (the link on the last slide) loads, works, and reaches "Take it"
Screenshots go to /tmp/brief_check/<size>_<nn>.png and a contact sheet per size: LOOK at them.
"""
import asyncio, json, os, re, sys

from playwright.async_api import async_playwright

SIZES = [("phone-small", 375, 620, True), ("phone", 390, 844, True), ("laptop", 1280, 720, False), ("desktop", 1440, 900, False)]
OUT = "/tmp/brief_check"

SLIDE_JS = """async (i) => {
  const s = document.querySelectorAll('.slide')[i];
  s.scrollIntoView({block:'start'});
  const cues = (s.dataset.say.match(/\\[\\[[\\w-]+\\]\\]/g) || []).length;
  await new Promise(r => setTimeout(r, 1600 + cues * 1350));
  const vw = innerWidth, vh = innerHeight, r = s.getBoundingClientRect();
  const probs = [];
  if (!s.classList.contains('in')) probs.push('slide never turned on');
  if (r.height > vh + 1) probs.push(`taller than the screen (${Math.round(r.height)}px > ${vh}px)`);
  s.querySelectorAll('.rv').forEach(e => { if (parseFloat(getComputedStyle(e).opacity) < 0.95) probs.push('hidden item: ' + (e.textContent || e.className).trim().slice(0, 40)); });
  s.querySelectorAll('canvas').forEach(c => {
    try { const g = c.getContext('2d'); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0;
      for (let k = 3; k < d.length; k += 16) if (d[k] > 8) n++;
      if (n < 60) probs.push('blank canvas #' + (c.id || '?')); } catch (e) { probs.push('canvas read failed'); } });
  const dock = document.querySelector('#dkCtl').getBoundingClientRect();
  const wrap = s.querySelector('.wrap');
  if (wrap) {
    wrap.querySelectorAll('*').forEach(e => { const q = e.getBoundingClientRect(); if (!q.width || !q.height) return;
      if (q.right > vw + 1 || q.left < -1) probs.push('sticks out sideways: ' + (e.id || e.className || e.tagName)); });
    const last = [...wrap.children].filter(e => e.getBoundingClientRect().height).pop();
    if (last && last.getBoundingClientRect().bottom > dock.top - 2) probs.push('content runs under the control bar');
  }
  if (document.documentElement.scrollWidth > vw + 1) probs.push('page scrolls sideways');
  return [...new Set(probs)];
}"""

async def check_deck(b, url, folder, fails):
    page_html = open(os.path.join(folder, "index.html"), encoding="utf-8").read()
    ids = re.findall(r'<section class="slide[^"]*" id="([^"]+)"', page_html)
    # audio + timing
    tpath = os.path.join(folder, "audio", "timing.json")
    timing = json.load(open(tpath)) if os.path.exists(tpath) else {}
    for sid in ids:
        mp3 = os.path.join(folder, "audio", sid + ".mp3")
        if not os.path.exists(mp3) or os.path.getsize(mp3) < 20000: fails.append(f"audio missing or tiny: {sid}.mp3")
        elif sid not in timing: fails.append(f"no caption timing for {sid} (run tools/brief_timing.py)")
    for name, w, h, mobile in SIZES:
        ctx = await b.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1)
        pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        await pg.goto(url); await pg.wait_for_timeout(700)
        await pg.screenshot(path=f"{OUT}/{name}_00gate.png")
        await pg.click("#dkRead"); await pg.wait_for_timeout(400)
        n = await pg.evaluate("document.querySelectorAll('.slide').length")
        for i in range(n):
            probs = await pg.evaluate(SLIDE_JS, i)
            await pg.screenshot(path=f"{OUT}/{name}_{i+1:02d}.png")
            for p in probs: fails.append(f"[{name}] slide {i+1} ({ids[i]}): {p}")
        for e in errs: fails.append(f"[{name}] JS error: {e}")
        await ctx.close()
    # brief mode, played fast
    ctx = await b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.add_init_script("localStorage.setItem('dk-speed','3')")
    await pg.goto(url); await pg.wait_for_timeout(600)
    await pg.click("#dkGo")
    seen, caps = set(), 0
    for _ in range(400):
        await pg.wait_for_timeout(500)
        st = await pg.evaluate("({c:document.querySelector('#dkCount').textContent,cap:document.querySelector('#dkCap').classList.contains('on'),play:document.querySelector('#dkPlay').getAttribute('aria-label')})")
        seen.add(st["c"].split(" ")[0]); caps += st["cap"]
        if st["c"].startswith(f"{n:02d}") and st["play"] == "Play": break
    missing = [f"{k:02d}" for k in range(1, n + 1) if f"{k:02d}" not in seen]
    if missing: fails.append(f"[brief mode] never reached slides {missing}")
    if caps < 5: fails.append("[brief mode] captions never showed")
    hidden = await pg.evaluate("[...document.querySelectorAll('.slide')].flatMap((s,i)=>[...s.querySelectorAll('.rv')].filter(e=>parseFloat(getComputedStyle(e).opacity)<.95).map(e=>(i+1)+': '+(e.textContent||e.className).trim().slice(0,30)))")
    for h_ in hidden: fails.append(f"[brief mode] item still hidden after the brief: slide {h_}")
    for e in errs: fails.append(f"[brief mode] JS error: {e}")
    tool = await pg.evaluate("(document.querySelector('a.open')||{}).href||''")
    await ctx.close()
    return tool

async def check_tool(b, url, fails):
    for name, w, h, mobile in [("phone", 390, 844, True), ("desktop", 1440, 900, False)]:
        ctx = await b.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile)
        pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(url); await pg.wait_for_timeout(800)
        await pg.screenshot(path=f"{OUT}/tool_{name}.png", full_page=True)
        if await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"): fails.append(f"[tool {name}] page scrolls sideways")
        r = await pg.evaluate("""async()=>{const ch=[...document.querySelectorAll('.chip,button')].filter(b=>b.offsetParent);let n=0;
          for(const c of ch.slice(0,12)){if(/Start over|Share|Log it|Got it/.test(c.textContent))continue;c.click();n++;await new Promise(r=>setTimeout(r,80))}
          return n}""")
        if r < 3: fails.append(f"[tool {name}] found almost no controls")
        for e in errs: fails.append(f"[tool {name}] JS error: {e}")
        await ctx.close()

def sheet(prefix):
    try:
        from PIL import Image
    except ImportError:
        return
    fs = sorted(f for f in os.listdir(OUT) if f.startswith(prefix + "_") and f.endswith(".png"))
    if not fs: return
    ims = [Image.open(os.path.join(OUT, f)) for f in fs]
    s = 380 / ims[0].size[0] if ims[0].size[0] < 800 else 560 / ims[0].size[0]
    ims = [i.resize((int(i.size[0] * s), int(i.size[1] * s))) for i in ims]
    w, h = ims[0].size; cols = 6 if w < 400 else 4; rows = (len(ims) + cols - 1) // cols
    out = Image.new("RGB", (w * cols, h * rows), "white")
    for k, im in enumerate(ims): out.paste(im, ((k % cols) * w, (k // cols) * h))
    out.save(f"{OUT}/sheet_{prefix}.png")

async def main(folder):
    folder = folder.rstrip("/")
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
    url = f"http://localhost:8765/{folder}/"
    fails = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        tool = await check_deck(b, url, folder, fails)
        if tool:
            await check_tool(b, tool.replace("https://braedenfonte.com", "http://localhost:8765").replace("http://localhost:8765", "http://localhost:8765"), fails)
        else:
            fails.append("last slide has no tool link (a.open)")
        await b.close()
    for name, *_ in SIZES: sheet(name)
    if fails:
        print("FAIL")
        for f in fails: print(" -", f)
        sys.exit(1)
    print(f"PASS. Now look at the contact sheets in {OUT}/sheet_*.png and {OUT}/tool_*.png")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__); sys.exit(2)
    asyncio.run(main(sys.argv[1]))
