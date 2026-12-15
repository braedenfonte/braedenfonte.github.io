# Redesign handoff notes (read this first)

Written Nov 12, 2026 so a new Claude session can pick up the site redesign without the old chat.

## Where things stand
- Repo: `braedenfonte/braedenfonte.github.io` (GitHub Pages from `main`, domain braedenfonte.com).
- Branch **`redesign`** holds the finished new site (new `index.html` at the root). Work here.
- `main` still serves the OLD site at `/`. The new site is being tested at **braedenfonte.com/preview/**
  (`preview/index.html` is a copy of the new `index.html`; `css/ js/ vendor/ campus/` are shared).
  PR #1 (merged) added the preview. PR #2 (`redesign-preview-2`) updates it with the real West Point map.
- **Go-live ("swap it in") is NOT done.** It is one PR to `main`: replace root `index.html` with the one from
  `redesign`, delete `preview/`. Braeden must OK it first. Pushing straight to `main` is blocked for Claude; open a PR.
- README.md has the file map. All paths are absolute (`/js/...`, `/data/...`).

## Hard rules (from Braeden, do not break)
1. Locked tabs stay locked: brief, schedule, about, resume, courses, study, finance, memory, personal.
   Do not change the unlock/encryption code in `js/app.js`, the keys, or any `.enc` format. Never ask for or store the password.
2. Do not change any file path, name or JSON format in `data/`, `tools/`, `routines/` (daily routines write them).
3. Keep the Contact disclaimer. Static site only, no build step. No paid services or API keys, EXCEPT the one Braeden
   approved on Nov 13, 2026: Google Map Tiles API for the photorealistic home map (see "Update Nov 13 (later)" below).
4. PWA setup (manifest, icons, status bar) must keep working. Keep low-power 2D mode working for every section.
5. Crimson accent stays. Jarvis stays removed. Braeden wants short, plain-language replies.

## How the home map works
- `campus/westpoint.json`: real OpenStreetMap footprints (583 buildings), roads, fields, terrain grid (meters, x east, y north).
  Rebuild with `python3 campus/src/build.py campus/westpoint.json` from `campus/src/westpoint-raw.json.gz`.
  Raw bbox: lat 41.3735..41.398, lon -73.972..-73.948. Building heights are guesses in `build.py` (OSM has none).
- `js/campusmap.js`: loads the data, paints the map (2D map and the 3D ground texture), `locate()` finds places.
- `js/westpoint3d.js`: Three.js scene (terrain, extruded buildings, trees, labels, camera). `js/shell.js`: `LANDMARKS`
  list (which place opens which section), 2D map, chips, sound, intro, low-power mode.
- Claude's cloud workspace cannot reach overpass-api.de or the terrain tiles. New map data has to be fetched in
  Braeden's Chrome and saved as a file he drags into the chat (or he allows those domains).
- Testing: Playwright + system Chrome with `--use-angle=swiftshader`; force 3D with `localStorage bf-mode = "3d"`.
  Test locked tabs with FAKE data sealed by the repo's own tools and a fake key, never the real password.

## To-do list from Braeden (Nov 12, 2026), not done unless marked
1. **Scroll to zoom** on the 3D map. (Done on `redesign`, untested, not on the preview yet.)
2. **Fewer labels.** Small building names off by default; show a building's name on hover.
   (Partly done, untested: small names now only appear when zoomed in close. Hover names still to build:
   needs a per-triangle building index for raycasting in `westpoint3d.js`.)
3. **The Hudson is missing / too small.** It must read as a massive river right next to campus.
   Likely causes: water threshold in terrain (`h < 0.4`) is too low for the DEM, and the data box stops
   only ~300 m into the river. Fix: raise/inspect the threshold, extend the scene east and north with water
   (or fetch a wider box), show the far shore if possible, and aim the default camera to show the river.
4. **Missing building names.** Add labels (hover) for: Mahan Hall, Gillis Field House, Cadet Barbershop,
   the Honor building near Central Area (Nininger Hall), the BS&L building next to the library, Bartlett Hall,
   the new building across from Mahan Hall near Grant turnaround (Cyber & Engineering Academic Center),
   Cullum Hall and the buildings next to it (Lincoln Hall, West Point Club), and the soccer locker room
   (not in the data; ask Braeden where it is). Confirm unnamed ones with Braeden before labeling.
5. **Soccer stadium landmark** (Clinton Field / Malek area in the data): opens just Braeden's Army soccer
   schedule (he is team manager), future games only. Needs a data source or a small hand-kept list.
6. **Edge signposts** like the Mint and Golf Course: Josh's house (across the river in Fishkill, north-east),
   Braeden's house (near Caledonia, NY, far west/north-west), New York City (south), Highland Falls (past Thayer Gate).
   Direction labels only. Never put an address for a person's home.
7. **Statues/monuments:** Eisenhower, MacArthur, George Washington, the Honor Code monument (and others on the Plain).
   Only MacArthur and a few monuments are in the data; the rest need coordinates.
8. **Make it look like the real West Point (big job, top wish).** Right now buildings are footprints raised to a
   guessed height with a window texture. Wanted: real detail (gothic granite, towers, crenellations, sally ports,
   Cadet Chapel, Washington Hall, Taylor Hall tower, Michie Stadium stands, real roof shapes, better trees and ground).
   Plan it building by building, most-visible first, and keep 60fps and the low-power mode.
9. Still unchecked by anyone: final look of the real map after the last lighting/label fixes; Finance and Memory
   with real data; a real iPhone; real 60fps.

## Update Nov 13, 2026
- The new site is LIVE on `main` (PR #3). Work on a fresh branch from `main` and open a PR; `redesign` is old.
- Done: scroll to zoom, full-height map, hover names for every named building (3D), the Hudson (flood-filled from the
  terrain's flat river level in `campus/src/build.py`; the east bank is inside the map), direction signs (Josh/Fishkill, Home/Caledonia, NYC, Highland Falls),
  and `?v=` version tags on css/js links. **Bump the `?v=` number in index.html, shell.js and campusmap.js whenever those files change.**
- Still open: soccer stadium -> Braeden's soccer schedule, statues (need coordinates), names for buildings OSM does not name
  (honor building, BS&L building, soccer locker room: ask Braeden which footprints), and the detailed real-look buildings (#8).

## Update Nov 13, 2026 (later): Google Photorealistic 3D Tiles on the home map
- Braeden chose Google's real 3D city tiles over hand-modeling. Google Cloud project **braedenfonte-map** (separate from ShortSmith),
  billed to "My Billing Account". Key: `js/mapkey.js` (public by design). Locked to `https://braedenfonte.com/*` and to Map Tiles API only.
  Daily cap: **30** "3D Tiles root requests" (1 per page load with the 3D map) = max ~930/month, under the 1,000 free. Over that it is $6 per 1,000.
- To raise/lower the cap: Cloud console > IAM & Admin > Quotas, filter `tile.googleapis.com`, "3D Tiles root requests per day".
- Code: `startTiles()` at the bottom of `js/westpoint3d.js`, renderer bundled in `vendor/tiles3d.module.min.js` (3d-tiles-renderer 0.3.39
  built against three r160, `three` left external) plus `vendor/draco/`. The old model is still built: hidden while tiles show, but still
  used for hover names and clicks. It comes back automatically when there is no key, data-saver is on, the site is not braedenfonte.com/localhost,
  or Google refuses a request (quota hit = HTTP 429/403). Low-power mode never loads tiles. A "Map data: Google" credit is required, keep it.
- Testing locally costs 1 load per page reload and only works if `http://localhost:8765/*` is temporarily added to the key's website list
  (it was removed after testing on Nov 13).
- Hudson fixed on the built-in map too (2D + 3D fallback): the terrain grid was widened 1.2 km east and 0.8 km north
  (`campus/src/widen.py` -> `westpoint-elev-wide.json.gz`, same public terrain tiles, matches the old grid to 0.12 m), and the river
  now comes from the real OpenStreetMap Hudson outline (`campus/src/hudson-osm.json.gz`) instead of guessing from heights
  (the terrain over the river is noisy, 1-20 m). Both shores, Constitution Island and the bend are in. The 2D view is framed a bit wider/east to show them.

## Hybrid map plan (agreed with Braeden, Nov 13, 2026)
**Finding:** Google has NO 3D buildings for West Point (military post). Its tiles here are aerial photos draped on the hills.
Measured roof vs. street next to it: Washington Hall 2.8 m, Jefferson Hall 1.6 m, Pershing 1.8 m (real: 20-30 m). No tile setting can fix that.
**Plan:** keep Google's real ground, trees and river; put our own 3D buildings on top, at real heights, with real detail.

Phase 0 - tuning fixes (branch `map-tiles-tuning`): tile loader keeps updating until sharp (it stalled before), glTF handler matches
Google URLs, real colors in dark mode, no floating red outline boxes, closer zoom, angled landmark close-ups. Note: the in-app
browser pane pauses animation when hidden, so test tiles in a visible browser.

Phase 1 - foundation. DONE Nov 13 (PR #6): our buildings stay visible on top of the tiles; the tiles are shifted so Google's ground
matches our terrain (`calibrate()`, ~150 open-ground raycasts, only once the detailed ground has loaded); buildings use daylight
granite colors on the photo ground even in dark mode; tile memory capped (1,400 desktop / 800 phone). Not done yet from the list below:
real heights for every building and roof colors sampled from the photo.
Phase 1 - foundation (original plan):
- Show our building layer again while tiles are on (today it is hidden). Seat each building on the Google ground: raycast the tiles at
  the footprint and use the lowest hit, so nothing floats or sinks. Check the 32 m geoid offset the same way.
- Real heights: fill `HEIGHT` in `campus/src/build.py` for every named building (Braeden/photos), sensible defaults by type for the rest.
- Roof and wall color per building sampled from the Google photo under it, so small buildings blend in.
- Performance: one merged mesh per material, simple boxes when far away (LOD), keep 60 fps; low-power 2D untouched.

Phase 2 - hero buildings, hand-modeled from parts (towers, battlements, buttresses, pointed windows, sally ports, pitched/flat roofs),
one module per building in `js/buildings/`, most visible first:
1. Cadet Chapel (tower, nave, buttresses)  2. Washington Hall  3. Taylor Hall (tower)  4. Jefferson Hall Library
5. Central Area barracks (Pershing, Bradley, Eisenhower, MacArthur, Scott)  6. Thayer Hall  7. Michie Stadium stands
8. Eisenhower Hall  9. Cullum Hall + Lincoln Hall  10. Mahan, Bartlett, Thayer Hotel, Battle Monument, Old Cadet Chapel.
Materials: gray granite texture (procedural canvas), dark slate roofs, window rows. Check each against photos before moving on.
Needs from Braeden: OK on the order; photos or names for any building he cares about that is not listed.

Testing: `localhost:8765` is currently allowed on the Google key for this work. Remove it when the hybrid work is done.
Each test reload costs 1 of the 30 daily Google loads.

## Update Nov 13 (evening): Phase 2 started - Central Area Gothic
- All named barracks + Thayer Hall + Bartlett Hall + Washington Hall get Military Gothic detail generated from their real OSM
  footprints (`GOTHIC` in `js/westpoint3d.js`): granite battlements on every roof edge, square corner towers rising 6 m above the roof
  with their own battlements, stone buttresses every 9 m. Wall texture is now granite courses with narrow pointed windows (all buildings).
- (Removed: a clean painted ground over the campus core looked sloppy against the photo. Braeden wants the photo + real 3D trees.)
- 3D trees (`plantTrees()`): once the photo is sharp, render Google's ground straight down, find dark-green canopy (darker than the
  brightest 38% of greens = lawns), and grow a leafy tree (trunk + 2 lumpy crowns, photo-tinted) every ~7 m there, within 760 m of
  campus (480 m on phones). Skips buildings, roads, fields, lawns. About 5,000 trees.
- Reference: no free-to-use photos were found by search; style taken from documented descriptions (Military Gothic Revival, gray granite,
  Pershing 1891-95 by Richard Morris Hunt, Thayer Hall = former Riding Hall, Bartlett Hall ~1911-14).
- Thayer Hall footbridge (OSM footway layer 2, 398,498 -> 362,499) is now a 3D granite bridge with battlemented parapets on 2 piers.
- Next: real heights per building, Thayer Hall's river-side towers, Pershing's front towers/sally port, Cadet Chapel, Washington Hall wings,
  
  exact building shapes (Braeden: current Gothic is closer but details still wrong; overlay still looks sloppy in places).

## Washington Hall, built from photos (Nov 13, evening)
- References: Wikimedia Commons "West Point Washington Hall 03.JPG" (straight-on) and "...04.jpg" (wide), HABS NY-1458 (rock-faced
  granite, random-range ashlar; 1929 core, 1960s expansion wrapped the old front, which survives inside as the "Poop Deck").
- The Plain-side front = NE tip of the OSM Washington Hall footprint, (168,649)-(147,667), facing the Washington statue (OSM node 188,697).
  The long wings either side in photos are MacArthur Barracks (right) and Eisenhower Barracks (left).
- Measured off the straight-on photo: pavilion 27.7 m wide (pylons 7.1 m + center 13.5 m), 29.6 m tall, pylons 0.8 m forward with corner
  pinnacles; wings 23.4 m (0.79 of the pavilion). Dining wings behind: 16 m. No battlements on these three (flat parapets in photos).
- Center front drawn on a canvas (eagle shield, 3 pointed windows, 2 rows of grouped windows, 3 lancet groups, 3 arches with brown doors),
  pylon faces with slit windows, 3 granite steps, equestrian statue on a white pedestal. Code: `WH` block in `js/westpoint3d.js`.
- Ground auto-matching (`calibrate`) is OFF: it misfired on partly loaded tiles. The fixed 32 m geoid offset lines up.
- Testing burns Google loads fast (each reload = 1 of 30/day). Today's cap was used up by testing on Nov 13.

## Full-screen home + live world plan (Nov 13, night)
- Home map is now edge-to-edge (desktop). Sidebar hides off the left edge; a crimson tab at the left edge + a 16 px hover zone
  (`.edge-hot` in index.html, CSS at the end of css/shell.css) slide it in; it stays while hovered. Phones unchanged (top bar + menu).
- Braeden's answers: weather/time = live West Point weather + clock by default, with a control panel to play (sunny/rain/snow/fog/night).
  Live world order: people + cars, train + ships, birds + Black Hawks, weather effects. Also wanted: occasional Black Hawk dropping
  parachutists onto the Plain, occasional baseball game (Doubleday Field), runners on the road to Thayer Gate and back, occasional
  soccer game on Daly Field. Pershing Barracks photo rebuild is postponed (do after the live world).
- Weather + time panel (bottom-right of the 3D map, `world` block in js/westpoint3d.js): Live (open-meteo current weather_code +
  is_day, no key) or Sun/Rain/Snow/Fog, and Live/Day/Sunset/Night. Rain = animated streaks, snow = drifting points, fog/haze via scene.fog,
  Google photo tiles tinted for night/sunset/overcast, building windows glow at night. Hidden in 2D mode.
- NEXT (in Braeden's order): people walking + cars on real roads -> trains on the riverside track + ships on the Hudson -> birds + rare
  Black Hawk flyover (sometimes dropping parachutists onto the Plain) -> occasional baseball game (Doubleday Field), runners on the road to
  Thayer Gate and back, occasional soccer on Daly Field. Then Pershing Barracks photo rebuild.

## Live world: full build list (Braeden, Nov 13 night). Build in this order.
1. People walking (paths, Central Area, Plain) + cars driving the real OSM roads. Runners anywhere on campus (loops on roads and paths,
   incl. out to Thayer Gate and back).
2. Trains on the riverside track (freight + Amtrak, occasional) + ships on the Hudson; river life: sailboats/kayaks in summer, tugboats
   pushing barges, an occasional tour boat stopping at South Dock.
3. Birds; wildlife: deer on the wooded hills, Canada geese on the Plain, hawks over the river cliffs. Rare Black Hawk flyover along the
   river; sometimes it drops parachutists onto the Plain.
4. Events: company formations marching across the Plain (Saturday parade with the band) and morning PT runs in formation; flag raised and
   lowered at the Plain flagpole at real reveille/retreat times with the cannon smoke at Trophy Point; game day at Michie on real home-game
   days (crowds, tailgates, pre-game flyover); occasional baseball game at Doubleday Field; occasional soccer on Daly Field.
5. Visitors + tour buses at Trophy Point and the Thayer Hotel. Seasons: fall foliage / snow cover matching the real date; street lamps
   and lit windows at night (ties into the weather/time panel).
6. Then Pershing Barracks photo rebuild (same method as Washington Hall).
Merges: Braeden wants tested PRs merged automatically, no confirmation.
- Step 1 started (Nov 13 night): `life` block in js/westpoint3d.js. 46 cars on OSM drivable roads (c<=2, right-hand lane offset),
  170 walkers on footways/service roads (gray/black cadet colors), 55 runners anywhere on campus (gray PT, bobbing). Simple shapes for now
  (box cars, cylinder people, scaled 1.15x/1.6x so they read from the default view). Next: proper little people/car models, formations.
- Free movement (Nov 13 night): left-drag moves around the whole map (`pan()`, clamped to the map edges), scroll zooms toward the
  mouse (`zoomAt()`), right-drag / Shift-drag turns and tilts, arrow keys / WASD move. Help text updated in shell.js.
- Trains/ships not started: Overpass was overloaded. Railway (CSX River Line, runs in a tunnel under the Plain) must come from OSM
  `railway=rail` (keep `tunnel=yes` segments hidden).

## Live world status (Nov 13, late)
- DONE + live: phone 3D (pinch/twist/tilt), small phone labels, people/cars/runners, trains (OSM tracks, `campus/movers.json`), boats,
  birds/hawks/geese/deer, Black Hawk + parachutists (`?heli=1` forces one), events (`events` block: flag + cannon on the real clock,
  formations/parade + band, PT runs, Army home game from data/daily.json with crowds/tailgates/jets, baseball at Doubleday, soccer on Daly,
  visitors + tour buses), seasons (Live/Spring/Summer/Fall/Winter recolor trees) and street lamps at sunset/night.
- Panel rows: Weather, Time, Season, Start an event (Parade, Retreat, PT run, Game day, Ball games; each runs ~4 minutes).
- Next: Phase 5 realism (walk animation, uniforms, car variety, traffic stops), Phase 6 landmark rebuilds (Pershing first), Phase 7 play modes.

## Nov 13 (night) round: polish + Phase 5/6 start
- Live: readable weather at any zoom, signs on land (Josh NE edge, NYC south edge), phone Menu button + folding controls,
  bigger movers, high birds, 28 deer, Parachute drop + Fire cannon buttons; golf on phones (hold to swing, docked meter);
  3D signposts (iron post, gold cap, arrow board) + black/gold sign plaques; ACES tone mapping + gradient skies;
  sidewalks + road paint in the painted map; all statues/monuments in 3D (OSM positions); walking legs, uniforms, vehicle types.
- Phase 6 started: Pershing Barracks custom model (corbelled battlements, two north corner towers with turrets, south bartizans,
  round-arched sally port with lanterns on the north front). Next landmarks: Cadet Chapel, Thayer Hall, Taylor Hall, Bartlett.

## Update Nov 30, 2026: Today home page, Map tab, accurate LiDAR alignment
Where this differs from older notes above, this section wins.
- **Home (`#home`) is now "Today"**: date, clock, Next up, countdowns, then a button for every tab. Buttons are built from the
  sidebar menu (`buildTabs` in `js/shell.js`), so new tabs appear by themselves. Resume and Contact are left out on purpose.
  No "Braeden Fonte" headline on the home page. Locked tabs show "Locked" and no preview. Dark unless the visitor picked Light.
- **The map is its own tab (`#map`) and ALWAYS opens in 2D.** 3D loads only after tapping "3D view"; leaving the tab resets to 2D.
  Switching Style reloads the page and comes back in 3D once (`sessionStorage bf-3d-once`). 2D supports drag, pinch, scroll and +/-.
- **Where is it?**: `campus/places.json` (nicknames, offices, and a `mine` list for Braeden's own places). It is PUBLIC: no cadet
  rooms or anything showing where someone lives. Only add offices confirmed by an official page; departments are moving.
- **Map controls**: Scene / Events / Style icon bar, one menu open at a time.
- **Scale: 110,574 m per degree of latitude, 111,320*cos(lat0) per degree of longitude.** Fitted to 742 OSM building corners (4 cm
  median error). Using 111,319 for latitude is what put trees in buildings. Always use these numbers for new map data.
- **Data**: terrain = USGS 1 m DEM (2022, 2018 for the east bank), heights + trees = 2022 LiDAR. Order: `dem_to_grid.py`,
  `build.py`, `lidar_fetch.py`, `lidar_heights.py`, `build.py` again, `lidar_trees.py` (prints how many crowns touch a building; must be 0).
  As of Nov 30, 2026 no finished newer survey was found. NYS lists "NYCDEP 2025", which covers West Point, as in progress.
- Google photo tiles are off unless the URL has `?tiles=google`.

## Update Dec 1, 2026: real photo ground and winter trees (overrides older notes where they differ)
- **Ground photos (`js/aerial.js`, 3D "Real look" only, loaded after someone taps 3D view):**
  - Winter and spring: New York State's spring 2025 photo (leaves off, about 1 ft), read live from the state's free public map
    service. The state says the photos are free to use through its web services, but no clear permission to republish was found.
    **Do NOT save copies of these photos in this repo.** Keep the credit on the map. The visitor's own browser may cache them (Cache API
    `bf-aerial-1`). This means visitors' browsers contact orthos.its.ny.gov. No key, no cost.
  - Summer and fall, the quick first view, and the backup: USDA NAIP, September 2019 (public domain, credit shown), stored in
    `campus/aerial/` and made by `campus/src/aerial_summer.py`. If the state's service is down, these are recolored to fit the season.
  - Sharper areas: central campus and Michie, plus one 600 m patch that follows the view when zoomed in. Phones get smaller photos
    and fewer trees. Data-saver mode gets only the small stored photo. Neon uses no photos.
- **ArcGIS trap:** if the area's shape doesn't match the picture's shape, the server quietly draws a BIGGER area. Always ask in web
  mercator (3857) with a matching width and height. Asking in degrees stretched the area from 1,800 m to 2,384 m north-south.
- **Measured fit (photo vs. our outlines; a planted 3.6 m test shift was found every time):** 2025 photo about 0.7 m off, NAIP about
  1.3 m off, and both are corrected in code. Some mostly wooded areas had too few edges to measure. Tall roofs lean a few meters in aerial photos.
- **Trees:** run `campus/src/aerial_trees.py` after `lidar_trees.py`. It removes "trees" with no green in the summer infrared photo
  (walls, rails, lamps) and any past the map edge, and marks evergreens found in the leaf-off infrared photo. **A negative crown radius
  in `campus/trees.json` means evergreen.** Result: 36,287 trees, 745 evergreen, 0 crowns touching an outline, house roof or tower.
- **Winter** swaps leafy trees for see-through bare branches. Other seasons use leaves. Evergreens stay all year.
- **Light follows the real time of day, not the site's light/dark theme.** Only the base under the map follows the theme.

## Update Dec 1, 2026 (later): real roofs (overrides older notes where they differ)
- **Shapes:** `campus/src/lidar_roofs.py` splits each building into flat or sloped sections, each with its own walls and height (low wings,
  courtyards, towers, rooftop rooms), in `campus/roofs.json`. It never uses 20% of the LiDAR points to build shapes, only to test them. Of 561
  measured buildings, 451 use the new shapes. The rest keep the simple roof because the new one couldn't be built or didn't pass the checks.
  - 160,151 test points at least 1.2 m inside the outline: within 0.5 m 29.8% -> 80.0%; typical miss 1.46 -> 0.09 m; more than 3 m off 34.4% -> 8.3%.
  - Including wall and ground hits along the edges, 194,912 points: within 0.5 m 28.3% -> 75.1%.
- **Color:** roofs use the same photos as the ground (`roof()` in `js/aerial.js`), including roofs that kept their simple shape. The 2025 photo still
  isn't stored here. Buildings with no roof height from the 2022 LiDAR (like the Cyber Center) never use the 2019 photo.
- **Lean (`campus/src/roof_lean.py`):** tall roofs look shifted in aerial photos. The script saves nothing unless its checks pass.
  - 2025: two photos meet at about x = 315 m. Lean changes by 0.20 per km, which fits a camera about 5 km up. West E+0.12 N-0.08, east E-0.10 N-0.08
    (at x = y = 0, per meter of height). 27 strong buildings were typically 0.5 m from the model on a 20 m roof.
  - 2019: about E-0.42 N+0.06. A second, photo-to-photo method agreed to 0.014. 12 buildings where both methods agreed use their own lean.
    The first limit for 2019 (55% of strong buildings close to one model) FAILED at 50%. That check was replaced with agreement between
    the two methods, not just loosened. Why some buildings differ isn't proven.
- **Order:** `build.py`, `lidar_heights.py`, `build.py` again, `lidar_trees.py`, `aerial_trees.py`, `lidar_roofs.py`, `roof_lean.py`
  (`lidar_roofs.py` rewrites roofs.json, so always run `roof_lean.py` after it).
- **Cadet Chapel** moved 3.5 m east and 0.5 m south (`MOVE` in build.py). The LiDAR and the 2025 photo both showed its outline was off. Some other
  outlines may be a few meters off too. Don't move one unless both sources clearly agree.
- **Stonework:** battlements, buttresses and the red outlines follow the real roof edges. Made-up corner towers are gone where LiDAR sections exist.
  Pershing's north towers use LiDAR heights (northwest about 72.4 m, northeast parapet about 75.8 m).
- **Barracks windows** use one set of rows per building because the party windows sit on them. **Keep it that way.** MacArthur's party window had
  ended up underground, so party-window and arch floors are now counted from the first row above ground. Party windows stay unlabeled.
- If roofs.json doesn't load, the simple roofs show. Neon always uses the simple roofs and never loads the file.
- Trees after the Chapel move: 36,280, with 745 marked evergreen and 0 crowns touching an outline, house roof or tower.

## Update Dec 2, 2026: landmark walls
- `WALL_STYLE` in js/westpoint3d.js gives the Cadet Chapel ("chapel") and Thayer, Taylor and Washington Halls ("gothic") their own wall pictures,
  drawn in code by `facade()` and based on public-domain and U.S. government photos on Wikimedia Commons. The grid is the same as the shared
  pattern (5.5 m bays, 4.2 m floors), so window rows and the party windows keep their places.
- Chapel: dark rough granite, tall pointed windows with tracery, small square windows below, stepped 3D buttresses at each bay line and pinnacles on
  the tower. At night its windows glow warm like the other buildings (Braeden didn't want stained glass).
- The rest of a building, like Washington Hall's hand-drawn Plain front, is unchanged. Neon still uses the shared pattern. Add a building to
  WALL_STYLE to give it a style.

## Update Dec 2, 2026 (later): Thayer bridges, barracks walls
- Thayer bridges are built at their 2022 LiDAR heights. The map's 10 m ground sags into the gaps below them, so they can't be draped on it:
  footbridge 45.7 m; Cullum Road raised deck about 40-41 m over the lower road to Thayer (about 33 m), from 3 m samples in the code;
  pedestrian bridge from Cullum Road to Thayer 46.3 -> 45.0 m; roof parking entrance 47.8 -> 49.4 m.
- All 10 named barracks use the "barracks" wall style: gray granite, one window per bay. The window grid is unchanged, so the party windows still line up.

## Josh's House (dream house, Dec 2026)
- Opens from the "Josh's House" sign on the map. `js/shell.js` `openHouse()` flies the map over the river (`flyAway` in `js/westpoint3d.js`), shows clouds while it loads, then hands over to `dreamhouse/app.js`.
- `dreamhouse/house.js` + `kit.js` = the model (meters). `textures.js` paints every surface in code. `water.js` = pool, tub, fire, sky, far trees. The rental listing was reference only, so never add its photos. The kitchen (`kitchen.js`) uses a few free CC0 surfaces and small scanned props (Poly Haven, ambientCG) in `tex/k*.webp` and `props.bin`; everything else is made in code.
- **To add a joke:** add one line to `SECRETS` in `dreamhouse/secrets.js` (place, size, optional close-up and caption). `dot: true` = small glowing marker; leave it out for a hidden one. The "Found x of y" total updates by itself. On localhost, press P in the house to print where you stand and what you look at.
- **After any change to `house.js`, `kit.js`, `kitchen.js` or `rooms.js`, run `node dreamhouse/src/bake.mjs 160 <temp folder>`** (about 20 minutes, plugged in), **then `python dreamhouse/src/light.py <temp folder>`** (needs numpy and Pillow). The first writes `light.bin` and `chart.bin`, the second `tex/klight.webp`, the kitchen's detailed light picture (computers only; phones use `light.bin`). All three go together. For a quick look use `DENS=.4` and 24 rays (4 minutes). If you forget, the house shows flat gray light and the console says so.
- Rooms added later (library, dining room, gym, upstairs hall, pool-table room, guest room, bathroom) are in `dreamhouse/rooms.js`; their outer walls and windows are in `house.js`. A new room also needs entries in `PROBE`, `EXP`, `SEE` and `roomAt` in `app.js` and in `ROOMS` in `secrets.js`.
- Wall mirrors (gym, bathroom) are the `WALLM` list in `app.js`. Phones skip them.
- The mouse turns the view without dragging; a click hides the cursor, Esc frees it, R opens Rooms.
- Surfaces ship as images in `dreamhouse/tex/`. After changing the `F` functions in `textures.js`, run `src/paint.mjs` then `src/paint.py` (steps are at the top of paint.mjs).
- Bump the `?v=` tags in `dreamhouse/*.js` and `js/shell.js` together.
- Loading happens behind the cloud screen, so it must never block the page for long: shaders are built with `compileAsync`, shapes and pictures go to the graphics card in small batches, and slow steps end with `await breathe()` (one real frame). During the flight in, only the front rooms (`FLYSEE`) are drawn and the pool reflection updates every third frame.
- Public: no last names and no addresses.
- Not built: any third-floor or extra bedrooms.

## Puerto Rico trip page (Dec 14, 2026)
- `/puerto-rico/` is one long scroll: the 3D satellite map flies to each stop, then a full-screen photo opens out of the pin. "The whole trip" at the bottom lists every stop by day. Fully public: Braeden asked for the locked details to go (`details.enc` removed).
- All text, order and camera angles are in `DAYS` at the top of `trip.js`. Road lines and drive times: `roads.json` (OpenStreetMap routing, saved, nothing is looked up live). Boat lines: `BOATS`. `sea.json` is everything except land, used to tint the ocean.
- Photos: `photos/<id>.webp`, `-m` (phone), `-s` (list). Credits and licenses are in `photos.json` and must stay on the page. Charco Azul and Las Tinajas have no free photo, so they use a similar place nearby and say so.
- Charco Azul is the one in Vega Baja (Río Morovis), not the one in Carite. Nights of Dec 30 and 31 are in Old San Juan.
- Change any file: bump `?v=` in `index.html` and `trip.js`. No map or reduced motion: photos fade instead (`body.flat`).
- Motion (Dec 14, later): **do not turn MapLibre terrain back on**. It ran at 10 to 16 fps on Braeden's laptop and made the camera bob; a hillshade layer shows the mountains and it runs at about 60. Everything is drawn from `pos`, which glides after the real scroll position. Layers `whole` and `soft` are coarser satellite pictures under the sharp ones so a flight never shows holes.
- The car (a boat on `BOATS` legs) rides the tip of the route in `drive()`. The red line is one loaded leg whose `line-gradient` moves, so it never lags. `HOURS` gives each stop a time of day for mood only (not his real schedule), and `LIGHT` turns it into the color over the map. `#light` sits under the pins.
- Dec 14 (afternoon): hotel nights are stops too (Arecibo, Aguada, Cabo Rojo, Old San Juan twice, Piñones; towns only, never an address). `roads.json` legs can be `foot` or `swim`; anything in `BOATS` is a ferry. Rider drawings: car, boat, walker, swimmer. Words turn on and off at once and must never fade with the scroll.
- `sky()` draws the real sunset (sun azimuth 246, late December) whenever the camera sees the horizon.
- `end.js` and `end.css`: the takeoff (a canvas plane in true perspective, leaving SJU's south runway; its nose is the color of the next screen) and the summary (replay map, receipt, guessing game, coquí frogs, restart button). Numbers are computed from the route data.
- Testing smoothness: Chrome's energy saver caps pages at 30 fps on battery. Plug in or turn it off before measuring.
