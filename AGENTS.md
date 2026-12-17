# Working on this site with an AI coding agent

This repo is braedenfonte.com, a static site served by GitHub Pages from the `main` branch. No build step: every file is served as-is. This guide is for any AI coding agent (Claude Code, Codex, Cursor, and so on) working on it, mostly on the dream house.

## The dream house (`dreamhouse/`)

The dream house is a walk-through 3D lodge made with Three.js ES modules (`/vendor/three.module.min.js`). Each file is a long one-line-per-statement JavaScript module.

| File | What it builds |
|---|---|
| `house.js` | `buildHouse()`: calls everything below and holds the shared helpers (`pine`, `tableLamp`, `can`, ...) |
| `kit.js` | Geometry helpers: `box(mat,x0,y0,z0,x1,y1,z1)`, `soft(mat,cx,y,cz,w,h,d,r)`, `cyl(mat,cx,y,cz,r,h,seg)`, `ball`, `tube(mat,pts,r,seg)`, `sheet`, `quad`, `lathe`, `at(x,y,z,ry,fn)` (local frame), `zone(name,fn)`, `blockAt` (collider), `light(...)` |
| `lodge.js` | Main house shell, stairs, bedroom tower, roof deck, spiral stair, fly-in path, walking heights (`stairY`) |
| `wing.js` | The six bedrooms' shared layout (bed, TV, desk, closet, drapes) |
| `boys.js`, `decor.js` | Each boy's own props, posters and moving bits |
| `kitchen.js`, `rooms.js`, `grounds.js`, `backyard.js`, `lowerlevel.js` | Kitchen, other rooms, front grounds, back yard and slide, basement and garage |
| `models.js` | Placement list (`PLACES`) for the CC0 glTF furniture in `models/` |
| `app.js` | Renderer, materials (`LOOK` table: texture, tile size, tint, roughness), walking, flying, culling |
| `wingapp.js`, `sportsapp.js`, `games.js` | Clickable and moving things: closets, blinds, TVs, slide ride, games |
| `tex/` | Photo textures (Poly Haven, CC0) as `.webp`, plus `-n` normal and `-r` roughness maps |

### Rules that keep it from breaking

1. **Bump the cache version on every change.** The string (for example `20261217j`) appears in 9 files. Replace it everywhere with a new value, or browsers keep the old files:
   ```
   grep -rl OLD --include=*.js --include=*.html . | xargs sed -i 's/OLD/NEW/g'
   ```
2. **Re-bake the lighting after any geometry change.** Geometry means anything built with the kit helpers in house, lodge, wing, boys, kitchen, rooms, grounds, backyard, lowerlevel or kit. Without a re-bake, `light.bin` no longer matches and the whole house turns flat. The browser console then says "light.bin doesn't match the model". Texture, `LOOK`, app.js or model placement changes do not need a bake. The bake takes about 25 minutes:
   ```
   node dreamhouse/src/bake.mjs 160 <scratch-folder>
   python -I dreamhouse/src/light_nonumpy.py <scratch-folder>
   ```
   It writes `dreamhouse/light.bin`, `dreamhouse/chart.bin` and `dreamhouse/tex/klight.webp`. Commit all three.
3. **Never put a `//` comment in the middle of a line.** Most lines hold many statements, so it comments out the rest. Use `/* ... */`.
4. **Test locally before pushing.** Serve the repo root (for example `python -m http.server 8765`) and open `http://localhost:8765/#map`, then the Compound. In the browser console:
   ```js
   await import('/dreamhouse/src/test.js?' + Date.now())   // opens the house and exposes window.__dh
   await import('/dreamhouse/src/walk.js?' + Date.now())   // adds __fwalk([[x, z], ...]) which really walks and reports where it gets stuck
   ```
   `__dh.ROOMS` lists every room with `at` and `look` positions. `__dh.goRoom(room)` jumps there. Walk every route you touched. Stairs, doors and the spiral are where things break.

   To find see-through walls, load `/dreamhouse/src/leak.js`. Then `__leaksBy([x, y, z])` lists every one-sided surface whose back is visible from that spot, which is exactly where you would see through it. `__spots(__leaks(p))` combined with `__what(p, points)` gives exact positions. Overlapping two-sided panels show up as small false alarms, so always check with a screenshot. Usual causes:
   - a `wall(...)` with `null` for one side
   - a `sheet` with `flip` instead of `both: true`
   - a floor edge that faces an open space
5. **Ship with a pull request.** Branch, commit, push, open a PR into `main`, merge. Pages goes live about a minute later.

### Conventions

- Units are meters. y is up. The lake is toward -z. Floors are `UP` = 3.3 m apart. Room ceilings are 3 m.
- Every mesh belongs to a `zone` (a room name). The renderer hides far-away zones, so new geometry must be built inside the right `zone(...)`.
- Props should be real CC0 3D models (Poly Haven) or photo textures, not hand-drawn shapes, wherever possible.

## How to hand it a job

Point the agent at this folder and tell it what to change in plain words, with a screenshot if you can. For example:

> In the dream house, the gym by the basketball court looks fake. Make it look like a real home gym. Follow AGENTS.md.

The agent should then:

1. find the code,
2. make the change,
3. bump the version,
4. re-bake if it changed geometry,
5. walk-test it,
6. open and merge a PR.
