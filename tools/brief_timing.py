#!/usr/bin/env python3
"""Caption timing for a daily brief (present/<date>/).

  python3 tools/brief_timing.py present/2026-12-08

For every slide's narration (audio/<slide id>.mp3) it finds the pauses between sentences
with ffmpeg, and writes audio/timing.json: {"<slide id>": {"dur": seconds, "segs": [[start, end], ...]}}
with one [start, end] per sentence. The engine uses it to keep captions and cues in time with the voice.
No API calls, free.
"""
import html, json, os, re, subprocess, sys

def slides(page):
    s = open(page, encoding="utf-8").read()
    for m in re.finditer(r'<section class="slide[^"]*" id="([^"]+)"[^>]*?data-say="([^"]*)"', s, re.S):
        t = re.sub(r"\[\[[\w-]+\]\]\s*", "", html.unescape(m.group(2)))
        yield m.group(1), re.sub(r"\s+", " ", t).strip()

def sentences(text):
    """Character weight of each sentence (same weights the engine uses)."""
    out, cur = [], 0
    for w in text.split():
        cur += len(w) + 1 + (7 if re.search(r"[.!?]$", w) else 3 if re.search(r"[,;:]$", w) else 0)
        if re.search(r"[.!?]$", w):
            out.append(cur); cur = 0
    if cur: out.append(cur)
    return out

def silences(mp3):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", mp3, "-af", "silencedetect=noise=-33dB:d=0.16", "-f", "null", "-"],
                       capture_output=True, text=True)
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3],
                               capture_output=True, text=True).stdout.strip())
    pairs = list(zip(st, en + [dur] * (len(st) - len(en))))
    return pairs, dur

def main(folder):
    page = os.path.join(folder, "index.html")
    out = {}
    for sid, text in slides(page):
        mp3 = os.path.join(folder, "audio", sid + ".mp3")
        if not os.path.exists(mp3) or not text:
            continue
        sil, dur = silences(mp3)
        lead = next((e for s, e in sil if s < 0.05), 0.0)
        tail = next((s for s, e in sil if e > dur - 0.05), dur)
        inner = [(s, e) for s, e in sil if s >= 0.05 and e <= dur - 0.05]
        wts = sentences(text); n = len(wts)
        # expected boundary times if speech were even, then the nearest real pause to each (in order)
        tot, acc, exp = sum(wts), 0, []
        for w in wts[:-1]:
            acc += w; exp.append(lead + (tail - lead) * acc / tot)
        cuts, used, last = [], set(), lead
        for e in exp:
            best = None
            for k, (a, b) in enumerate(inner):
                if k in used or a <= last: continue
                score = abs((a + b) / 2 - e) - 0.8 * (b - a)
                if best is None or score < best[0]: best = (score, k)
            if best is None: break
            used.add(best[1]); cuts.append(inner[best[1]]); last = inner[best[1]][1]
        if len(cuts) < n - 1:  # not enough pauses found: spread evenly instead
            out[sid] = {"dur": round(dur, 3), "segs": [[round(lead + (tail - lead) * k / n, 3), round(lead + (tail - lead) * (k + 1) / n, 3)] for k in range(n)]}
            continue
        starts = [lead] + [e for s, e in cuts]
        ends = [s for s, e in cuts] + [tail]
        out[sid] = {"dur": round(dur, 3), "segs": [[round(a, 3), round(b, 3)] for a, b in zip(starts, ends)]}
    json.dump(out, open(os.path.join(folder, "audio", "timing.json"), "w"), separators=(",", ":"))
    print(f"timing for {len(out)} slides -> {folder}/audio/timing.json")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__); sys.exit(1)
    main(sys.argv[1])
