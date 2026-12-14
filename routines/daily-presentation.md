# Daily presentation (daily ~3:20 AM ET)

Read `routines/common.md` first. Routine name for the log: `daily-presentation`.
Build TODAY's narrated presentation at `present/<YYYY-MM-DD>/` (today's date, America/New_York).
It must be finished and pushed before 6:30 AM: the morning text links to it.
If `present/<today>/index.html` already exists, stop (no commit, no log line).

## What Braeden wants (keep every point)
- One topic a day that is genuinely interesting and that most people don't know: the math or statistics
  behind something real. Favourites: money and everyday decisions, sports, and random fascinating things.
  Military only if it is unusually interesting. Never repeat a topic in `present/topics.md`.
- Every brief has real analysis: a simulation, an optimization, a model fit, a probability calculation,
  or a statistical test. Do the analysis yourself (Python, or JS in the page), get real numbers, and
  check them. Use real public data when the topic needs it (WebSearch/WebFetch, put month and year in queries).
- He is the stakeholder and does not know the methodology. The narrator (Alana) briefs him and calls him
  "sir" (2–4 times in the whole brief, not every slide). Plain words, short sentences, no jargon without a
  one-line meaning. Bottom line first in the result slides.
- Flow: title → why it matters (context) → the intuition or analogy → methodology (simply) →
  2–3 results slides → real-world caveats → bottom line → THE TOOL (always the LAST slide). 9–12 slides,
  4–6 minutes spoken. The last slide's narration ends with "That concludes today's brief."
- VERY nice visuals and a LOT of animation, most of all in the results, but also in the context and
  methodology slides: charts that draw themselves, counters, particles, simulations running live,
  things that move in time with the narration (cues). Every slide needs a visual, not just text.
- The tool: something he could actually use or show friends, very interactive, personalizable
  (presets + sliders/inputs, saved in localStorage, a Share button), and it must not look AI-made:
  no emoji icons, no generic gradients-and-cards look, a clear custom design. Build one EVERY day.
  The tool is its OWN page at `present/tools/<short-slug>/index.html` (copy the layout of
  `present/tools/stopping-coach/`: back link to /present/, link to the brief, how-it-works note).
  The deck's LAST slide (id "tool") shows an animated preview of it and a big link button
  `<a class="open" href="/present/tools/<slug>/">Open the ...</a>` (class "open" is required: the checker uses it).
- Phone first (he opens it from the morning text), must also look right on a laptop.

## How the page works (the shared engine; don't change engine.js/engine.css)
Copy the structure of the newest finished brief (see `present/list.json`, e.g. `present/2026-12-08/index.html`).
- `<script>window.DECK={title, sub, date:"Tue 8 Dec 2026", voice:"Alana", minutes}</script>` before the slides.
- Each slide: `<section class="slide" id="s01" data-name="Short name" data-say="Narration...">`.
  Slide ids are the audio file names. Use `class="slide alt"` on every other slide for rhythm.
- Cues: put `[[name]]` inside data-say where an animation should fire. Elements with `class="rv" data-cue="name"`
  appear at that moment; `Deck.on("s05",{enter(slide){...}, cue:{name(){...}}})` runs code at it. In "Read it
  myself" mode the cues fire on their own one after another, so everything still plays.
- `.rv` elements fade in when the slide arrives (`style="--d:2"` staggers them).
- Helpers: `Deck.canvas(c)` (sharp canvas, returns {g,w,h}), `Deck.loop(slide, t=>...)` (animation loop that
  only runs while the slide is on screen), `Deck.count(el, to, {suf:"%", dec:1})`, `Deck.ease`, `Deck.reduce`.
- Use the page's own colours: one colour per idea, kept the same on every slide. Fonts are already loaded.
- EVERY SLIDE MUST FIT ON ONE PHONE SCREEN (375x620). Never make a slide that scrolls. Short text, one visual.
- Include `<script src="/present/engine.js"></script>` after the slides, then the page's own script.
- Narration: plain sentences that end with . ! or ?, numbers written as words when spoken
  ("thirty-seven percent"), no symbols, no parentheses. About 40–70 words per slide.
- Sources go in small text on the last slide.

## Voice (ElevenLabs connector, voice "Alana")
1. Load the `mcp__ElevenLabs__*` tools with ToolSearch. Call `account_get_usage`. If fewer than 6,000
   characters are left, skip steps 2–5 (the page still works with the phone's own voice) and note it in the log.
2. `creative_create_flow` named "Daily brief <date> · <title>".
3. For EACH slide, call `creative_generate_speech` with that flow_id, model_id "eleven_v4",
   voice_id "GNNHfA70qSrbkQtRy6bh" (Alana, British, calm), generations_count 1, and the slide's narration as
   the prompt with the [[cue]] markers removed (exactly the words on the slide, so captions match).
   Never call it twice for the same slide (each call charges).
4. Wait ~20 seconds, then `creative_get_generations` (up to 4 ids per call) until every one is "completed".
   Download each with curl from its `preview_url` to `present/<date>/audio/<slide id>.mp3`
   and check it is a real MP3 (`file`, over 20 KB).
5. Run `python3 tools/brief_timing.py present/<date>` (writes audio/timing.json so captions keep pace).

## Check before publishing (never skip; a bugged brief must never reach him)
1. Serve the repo from its root: `python3 -m http.server 8765 &`.
2. Run `python3 tools/brief_check.py present/<date>`. It tests 4 screen sizes, Read mode and Brief mode, every
   slide, every animation, every canvas, the audio, and the tool page. Fix every FAIL line and run it again
   until it prints PASS.
3. Open and LOOK at every image: `/tmp/brief_check/sheet_*.png` and `/tmp/brief_check/tool_*.png`. Fix anything
   that looks wrong (overlaps, text over busy backgrounds, empty or squashed charts, ugly wrapping).
4. After the last fix, run the checker ONE MORE full time. It must print PASS. If it still fails at 6:00 AM,
   do not publish: log FAIL with the reasons (the health check will tell him).
5. Re-run any number the narration states and make sure the page shows the same number.
6. Changed a slide's narration after making audio? Re-make that slide's audio (one call) and re-run brief_timing.py.

## Publish
- Add today at the TOP of `present/list.json`: {date, title, topic, blurb (one line), tool (tool name),
  toolBlurb (one line), toolUrl: "/present/tools/<slug>/", minutes, url: "/present/<date>/"}.
  The presentations page lists every tool under "Tools" from these. Add a line at the top of `present/topics.md`.
- Files this routine may stage: `present/<date>/**`, `present/tools/<slug>/**`, `present/list.json`,
  `present/topics.md`, `routines/runs.log`.
- Commit and push as in common.md. Then check `https://braedenfonte.com/present/<date>/` answers 200 within a
  few minutes (GitHub Pages can take 1–2 minutes).
- Log: `<time> | daily-presentation | OK | <title> (<n> slides, voice ok/none, tool: <name>) |`
