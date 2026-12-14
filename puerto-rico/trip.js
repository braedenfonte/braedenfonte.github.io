// Puerto Rico trip. Everything shown comes from DAYS below; road lines and drive times are in roads.json (OpenStreetMap routing), photos and credits in photos.json.
// Each stop: id = photo file name, at = [lon, lat], road = which lines lead here (key in roads.json, or a hand-drawn boat line in BOATS), cam = [zoom, pitch, bearing] for the arrival view.
const BOATS = {
  "ceiba-dock": [[-65.6366, 18.2283], [-65.63635, 18.22824], [-65.63558, 18.22805], [-65.63457, 18.2278], [-65.63228, 18.22725], [-65.63059, 18.22632], [-65.62778, 18.22409], [-65.62481, 18.22131], [-65.61869, 18.21519], [-65.61571, 18.21247], [-65.61289, 18.21043], [-65.61117, 18.20975], [-65.60883, 18.20975], [-65.60775, 18.20971], [-65.60685, 18.20959], [-65.60643, 18.20943], [-65.60607, 18.20907], [-65.60551, 18.20891], [-65.60419, 18.20879], [-65.60255, 18.20875], [-65.59895, 18.20875], [-65.59691, 18.20919], [-65.59439, 18.21051], [-65.59223, 18.21227], [-65.58827, 18.21623], [-65.58231, 18.21801], [-65.56839, 18.21939], [-65.55115, 18.21991], [-65.51335, 18.22009], [-65.48945, 18.22341], [-65.45556, 18.23318], [-65.42297, 18.24615], [-65.35908, 18.2753], [-65.33069, 18.28825], [-65.3094, 18.29796], [-65.3023, 18.3012]],
};
const DAYS = [
  { name: "Arrival", date: "Sunday, December 27", stops: [
    { id: "sju", name: "Touchdown", where: "San Juan airport, Carolina", at: [-66.003, 18.437], cam: [13.4, 55, 70], fact: "Flights into Puerto Rico are known for one thing: everyone claps when the wheels touch down." },
    { id: "mar", name: "Mar Chiquita", where: "Manatí", at: [-66.4853, 18.4733], road: ["sju-mar"], cam: [15.5, 78, 262], fact: "The name means “little sea.” Waves push through a gap in the limestone and fill the cove behind it." },
    { id: "are", name: "Arecibo", where: "First night", at: [-66.7155, 18.4731], road: ["mar-are"], cam: [14.6, 58, 200], fact: "For 53 years the world’s largest radio dish sat in the hills behind this town. It was 1,000 feet wide." } ] },
  { name: "Caves and waterfalls", date: "Monday, December 28", stops: [
    { id: "indio", name: "Cueva del Indio", where: "Arecibo", at: [-66.6428, 18.4945], road: ["are-indio"], cam: [16, 60, 150], fact: "This sea cave is named for the carvings the Taíno people left on its walls." },
    { id: "goz", name: "Gozalandia", where: "San Sebastián", at: [-66.9843, 18.3629], road: ["indio-goz"], cam: [15, 62, 200], fact: "The pool under the falls hides a cave that sits partly under the water." },
    { id: "agu", name: "Aguada", where: "Second night", at: [-67.1888, 18.3797], road: ["goz-agu"], cam: [14.8, 60, 110], fact: "Aguada and its neighbor Aguadilla have argued for generations over which one Columbus landed at in 1493." } ] },
  { name: "The west coast", date: "Tuesday, December 29", stops: [
    { id: "crash", name: "Crash Boat", where: "Aguadilla", at: [-67.1641, 18.4581], road: ["agu-crash"], cam: [15.8, 58, 60], fact: "Named for the Air Force rescue boats once kept here to pick up bomber crews who missed the runway." },
    { id: "sug", name: "The sugar pier", where: "Aguadilla, by water", at: [-67.1607, 18.4452], road: ["crash-sug"], trip: ["A 0.9 mile swim", "South along the coast from Crash Boat"], cam: [15.8, 60, 40], fact: "Built in the 1950s to load sugar onto ships bound for the mainland. It has been abandoned for decades." },
    { id: "pena", name: "Peña Blanca", where: "Aguadilla", at: [-67.1689, 18.4724], road: ["sug-pena"], cam: [16, 60, 110], fact: "The name means “white rock,” after the pale cliffs around this small cove." },
    { id: "rin", name: "Rincón", where: "Puntas", at: [-67.2648, 18.3659], road: ["pena-rin"], cam: [14.6, 77, 258], fact: "The World Surfing Championships came here in November 1968, and surfers have been coming ever since." },
    { id: "may", name: "Mayagüez", where: "Plaza Colón", at: [-67.1397, 18.2015], road: ["rin-may"], cam: [16, 58, 40], fact: "Columbus has stood in the middle of this plaza since 1896, with 16 bronze statues around him." },
    { id: "cabo", name: "Cabo Rojo", where: "Third night", at: [-67.1459, 18.0870], road: ["may-cabo"], cam: [14.6, 58, 30], fact: "The name means “red cape,” after the red cliffs at its tip. The salt flats next to them turn pink." } ] },
  { name: "Coast to mountains", date: "Wednesday, December 30", stops: [
    { id: "par", name: "La Parguera", where: "Lajas", at: [-67.0482, 17.9735], road: ["cabo-par"], cam: [14.2, 60, 170], fact: "The water here glows at night. Of the island’s three glowing bays, this is the one where you can usually swim." },
    { id: "mime", name: "Cerro Mime", where: "Orocovis", at: [-66.4388, 18.2466], road: ["par-mime"], cam: [14.6, 70, 20], fact: "A short, steep walk along a ridge, with drop-offs on both sides." },
    { id: "azul", name: "Charco Azul", where: "Río Morovis, Vega Baja", at: [-66.389715, 18.36136], road: ["mime-azul"], cam: [15.6, 60, 330], fact: "Float past a giant cave and through a canyon the river carved, and you end up in the blue pool." },
    { id: "osj", name: "Old San Juan", where: "Fourth night", at: [-66.11618, 18.46543], road: ["azul-osj"], cam: [15.6, 60, 330], fact: "The blue street stones are made of iron slag, the waste left over from making iron." } ] },
  { name: "Culebra and New Year’s Eve", date: "Thursday, December 31", stops: [
    { id: "ceiba", name: "Ceiba ferry", where: "Ceiba", at: [-65.6366, 18.2283], road: ["osj-ceiba"], cam: [14.6, 58, 80], fact: "The ferry leaves from Roosevelt Roads, which used to be a huge Navy base." },
    { id: "flam", name: "Flamenco Beach", where: "Culebra", at: [-65.3195, 18.3297], road: ["ceiba-dock", "dock-flam"], trip: ["Ferry, then a 2.7 mile walk", "Ceiba to Flamenco, no car needed"], cam: [15, 60, 340], fact: "Two rusting tanks still sit by the sand, left over from when the Navy trained here until 1975." },
    { id: "cul", name: "Culebrita", where: "Playa Tortuga", at: [-65.2282, 18.3185], road: ["flam-east", "east-isle", "isle-cul"], trip: ["Walk 6.6 miles, then swim", "About a mile of open water"], cam: [15.2, 60, 190], fact: "Nobody lives on this island. Its lighthouse was finished in 1886, when Spain still ruled Puerto Rico." },
    { id: "nye", name: "New Year’s Eve", where: "Fifth night, Old San Juan", at: [-66.11618, 18.46543], road: ["cul-isle", "isle-east", "east-dock", "dock-ceiba", "ceiba-osj"], trip: ["Swim, walk, ferry, then drive", "Culebrita back to Old San Juan"], cam: [14.8, 64, 150], fact: "At midnight, the tradition is to eat twelve grapes, one for each month of the new year." } ] },
  { name: "Rainforest and coast", date: "Friday, January 1", stops: [
    { id: "tin", name: "Las Tinajas", where: "Río Fajardo, near El Yunque", at: [-65.73098, 18.27378], road: ["osj-tin"], cam: [15.2, 64, 230], fact: "Tinajas are big clay jars. The river wore the rock here into smooth slides and round pools." },
    { id: "vac", name: "Vacía Talega", where: "Piñones, Loíza", at: [-65.906, 18.4503], road: ["tin-vac"], cam: [15.6, 58, 170], fact: "Loíza, the town next door, is famous for bomba drumming and horned coconut masks." },
    { id: "pin", name: "Piñones", where: "Sixth night, on the beach", at: [-65.9583, 18.4508], road: ["vac-pin"], cam: [15.4, 60, 160], fact: "The road along this beach is lined with stands frying alcapurrias and bacalaítos over open fires." } ] },
  { name: "Heading home", date: "Saturday, January 2", stops: [
    { id: "home", name: "Home", where: "San Juan airport, Carolina", at: [-66.003, 18.437], road: ["pin-sju"], cam: [13.6, 55, 250], fact: "" } ] }
];

const $ = s => document.querySelector(s), el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a)*t, ease = t => t*t*t*(t*(6*t - 15) + 10), part = (v, a, b) => clamp((v - a)/(b - a));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, small = () => innerWidth <= 760;
const [roads, photos] = await Promise.all(["./roads.json?v=26", "./photos.json?v=26"].map(u => fetch(u).then(r => r.json())));
const STOPS = DAYS.flatMap((d, day) => d.stops.map((s, i) => ({ ...s, day, first: i === 0 })));
const time = m => m < 60 ? m + " min" : Math.floor(m/60) + " h" + (m%60 ? " " + m%60 + " min" : "");
const flip = key => key.split("-").reverse().join("-"), path = key => roads[key]?.c || BOATS[key] || [...(roads[flip(key)]?.c || BOATS[flip(key)])].reverse();
const how = key => { const r = roads[key] || roads[flip(key)]; return !r ? "boat" : r.foot ? "walk" : r.swim ? "swim" : "car"; };
const ground = c => c.reduce((a, p, i) => i ? a + Math.hypot((p[0] - c[i - 1][0])*.949, p[1] - c[i - 1][1])*69.05 : 0, 0);
for (const s of STOPS){ const keys = s.road || []; s.mi = 0; s.min = 0; s.walk = 0; s.swim = 0; s.boat = 0; for (const k of keys){ const r = roads[k] || roads[flip(k)], h = how(k); if (h === "car"){ s.mi += r.mi; s.min += r.min; } else if (h === "boat") s.boat += ground(path(k)); else s[h] += r.mi; }
  s.line = keys.flatMap(path); s.ways = keys.flatMap(k => path(k).map(() => how(k))); let L = 0; s.len = s.line.map((p, i) => i ? L += Math.hypot((p[0] - s.line[i - 1][0])*.95, p[1] - s.line[i - 1][1]) : 0); }
const total = STOPS.reduce((a, s) => [a[0] + s.min, a[1] + s.mi], [0, 0]);
STOPS.at(-1).fact = `Seven days, ${new Set(STOPS.map(s => s.at.join())).size} places and about ${Math.round(total[1]/10)*10} miles of driving.`;

/* ---------- build the page ---------- */
import { takeoff, ending } from "./end.js?v=26";
const maps = s => "https://www.google.com/maps/dir/?api=1&destination=" + s.at[1] + "," + s.at[0];
STOPS.forEach((s, i) => {
  const ph = photos[s.id], d = DAYS[s.day], img = el("img", { alt: ph.alt, decoding: "async" }); img.style.objectPosition = img.style.transformOrigin = ph.pos || "50% 50%"; s.img = img;
  const dayMin = STOPS.filter(x => x.day === s.day).reduce((a, x) => a + x.min, 0);
  s.shot = el("div", { className: "shot" }, img,
    el("a", { className: "credit", href: ph.page, target: "_blank", rel: "noopener", textContent: (ph.note ? ph.note + ". " : "") + "Photo: " + ph.by }),
    el("div", { className: "words" }, el("p", { className: "where", textContent: s.where }), el("h2", { textContent: s.name }), el("p", { className: "fact", textContent: s.fact }), el("a", { className: "go", href: maps(s), target: "_blank", rel: "noopener", textContent: "Directions" })));
  s.card = s.first ? el("div", { className: "daycard" }, el("span", { textContent: `Day ${s.day + 1} · ${d.date}` }), el("strong", { textContent: d.name }), el("em", { textContent: dayMin ? time(dayMin) + " of driving today" : "" })) : null;
  const t = s.trip || (s.min ? [time(s.min), `${s.mi} miles to ${s.name === "Home" ? "the airport" : s.name}`] : null);
  s.chip = t ? el("div", { className: "drive" }, el("b", { textContent: t[0] }), el("span", { textContent: t[1] })) : null;
  s.sec = el("section", { className: "stop", id: s.id }, el("div", { className: "stage" }, ...[s.card, s.chip, s.shot].filter(Boolean))); $("#stops").append(s.sec);
});
DAYS.forEach((d, i) => {
  const b = el("button", { type: "button" }, el("i", { textContent: "Day" }), String(i + 1)); b.setAttribute("aria-label", `Day ${i + 1}, ${d.name}`); b.onclick = () => go(STOPS.findIndex(s => s.day === i), true); $("#days").append(b);
  $("#list").append(el("li", {}, el("div", {}, el("h3", { textContent: d.name }), el("p", { textContent: `Day ${i + 1} · ${d.date}` })), el("ul", {}, ...STOPS.filter(s => s.day === i).map(s => {
    const c = el("button", { type: "button" }, el("img", { src: `./photos/${s.id}-s.webp?v=26`, alt: "", loading: "lazy" }), s.name, el("small", { textContent: s.trip ? s.trip[0] : s.min ? `${time(s.min)} drive` : "Start here" })); c.onclick = () => go(STOPS.indexOf(s)); return el("li", {}, c); }))));
});
for (const s of STOPS) $("#credits ul").append(el("li", {}, el("a", { href: photos[s.id].page, target: "_blank", rel: "noopener", textContent: s.name }), ": " + photos[s.id].by + ", " + photos[s.id].lic + ", cropped or brightened"));
$("#credits ul").append(el("li", { textContent: "Satellite pictures: Esri, Maxar, Earthstar Geographics" }), el("li", { textContent: "Land height: AWS Open Data terrain tiles" }), el("li", { textContent: "Roads and drive times: © OpenStreetMap contributors, FOSSGIS routing" }));

/* ---------- map ---------- */
let sharp = 1; const ratio = () => Math.min(devicePixelRatio, small() ? 2 : 1.5)*sharp; let map = null, ready = false, settled = false; const line = c => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: c.length > 1 ? c : [[0, 0], [0, 0]] } });
const HOME = () => ({ center: small() ? [-66.25, 17.75] : [-66.2, 17.82], zoom: small() ? 6.75 : 8.3, pitch: small() ? 30 : 50, bearing: -12 });
const SAT = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", LOOK = { "raster-saturation": .34, "raster-contrast": .04, "raster-brightness-min": .04 };
try {
  map = new maplibregl.Map({ container: "map", interactive: false, attributionControl: false, ...HOME(), maxPitch: 82, maxTileCacheSize: 900, fadeDuration: 150, pixelRatio: Math.min(devicePixelRatio, small() ? 2 : 1.5), style: { version: 8,
    // whole: a low-detail island that loads with the opening and stays in memory, so there is never a hole
    // soft: the same pictures two zoom levels coarser, so a fast flight always has land under it while the sharp ones arrive
    sources: { whole: { type: "raster", tiles: [SAT], tileSize: small() ? 128 : 256, maxzoom: 9 }, soft: { type: "raster", tiles: [SAT], tileSize: 1024, maxzoom: 16 }, sat: { type: "raster", tiles: [SAT], tileSize: 256, maxzoom: 18 },
      dem: { type: "raster-dem", tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"], tileSize: 256, maxzoom: 13, encoding: "terrarium" },
      sea: { type: "geojson", data: "./sea.json?v=26", maxzoom: 8, tolerance: .1 },
      all: { type: "geojson", data: { type: "FeatureCollection", features: STOPS.filter(s => s.line.length).map(s => line(s.line)) } }, done: { type: "geojson", lineMetrics: true, data: line([]) } },
    layers: [{ id: "bg", type: "background", paint: { "background-color": "#0f5f78" } }, { id: "whole", type: "raster", source: "whole", paint: { ...LOOK, "raster-fade-duration": 0 } }, { id: "soft", type: "raster", source: "soft", minzoom: 10, paint: { ...LOOK, "raster-fade-duration": 0 } }, { id: "sat", type: "raster", source: "sat", paint: LOOK },
      { id: "hills", type: "hillshade", source: "dem", paint: { "hillshade-exaggeration": ["interpolate", ["linear"], ["zoom"], 9, .45, 12, .32, 14, .1], "hillshade-shadow-color": "#04222c", "hillshade-highlight-color": "#fff6dc", "hillshade-accent-color": "#0b3a3a", "hillshade-illumination-direction": 315 } },
      { id: "sea", type: "fill", source: "sea", paint: { "fill-color": "#14b4c4", "fill-antialias": false, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 7, .58, 10, .46, 13, .2, 15, .1] } },
      { id: "all", type: "line", source: "all", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#fff", "line-width": ["interpolate", ["linear"], ["zoom"], 8, 3, 12, 2.5], "line-opacity": .8 } },
      { id: "case", type: "line", source: "done", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#fff", "line-width": 9 } },
      { id: "done", type: "line", source: "done", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#ff5f4a", "line-width": 5 } }] } });
  map.on("error", () => {});
  map.on("load", () => { // no setTerrain here on purpose: it dropped the page from 60 to 15 frames a second and made the camera bob. The hillshade layer shows the mountains instead
    const seen = new Map(); STOPS.forEach(s => { const k = s.at.join(); if (!seen.has(k)){ const e = el("div", { className: "pin" }); seen.set(k, e); new maplibregl.Marker({ element: el("div", { className: "spot" }, e), anchor: "center", opacityWhenCovered: "1" }).setLngLat(s.at).addTo(map); } s.pin = seen.get(k); });
    map.getCanvas().after($("#light"), $("#sun")); // under the pins and the car, so those stay bright at night
    ready = true; map.once("idle", () => { settled = true; last = -1; draw(); scout(Math.max(cur, 0)); scout(cur + 1); }); last = -1; draw(); });
} catch { map = null; }
if (calm || !map) document.body.classList.add("flat");

/* ---------- scrolling ---------- */
// progress inside one stop: 0 to FLY the map travels, FLY to OPEN the photo grows out of the pin, then it holds, then it closes again
const FLY = .46, OPEN = .6, CLOSE = .88, flat = document.body.classList.contains("flat");
const RUNWAY = { center: [-65.9962, 18.4333], zoom: small() ? 15 : 15.6, pitch: 80, bearing: 270 };
const view = s => ({ center: s.at, zoom: s.cam[0] - (small() ? .5 : 0), pitch: s.cam[1], bearing: s.cam[2] });
// smooth pan and zoom (van Wijk and Nuij): the ground goes by at an even speed, zooming out only as far as the distance needs
const mx = l => l/360 + .5, my = l => .5 - Math.log(Math.tan(Math.PI/4 + l*Math.PI/360))/(2*Math.PI), lat = y => Math.atan(Math.sinh(Math.PI*(1 - 2*y)))*180/Math.PI;
function glide(a, b, e){ const R = 1.35, wide = z => innerWidth/(512*2**z), x0 = mx(a.center[0]), y0 = my(a.center[1]), dx = mx(b.center[0]) - x0, dy = my(b.center[1]) - y0, w0 = wide(a.zoom), w1 = wide(b.zoom), d = Math.hypot(dx, dy);
  let f, w; if (d < w0*.02){ const S = Math.log(w1/w0); w = w0*Math.exp(S*e); f = e; }
  else { const R2 = R*R, R4 = R2*R2, q = (w, k) => (w1*w1 - w0*w0 + k*R4*d*d)/(2*w*R2*d), r = b => Math.log(Math.sqrt(b*b + 1) - b), r0 = r(q(w0, 1)), r1 = r(q(w1, -1)), S = (r1 - r0)/R, h = R*S*e + r0; w = w0*Math.cosh(r0)/Math.cosh(h); f = w0/(R2*d)*(Math.cosh(r0)*Math.tanh(h) - Math.sinh(r0)); }
  return { f: clamp(f), center: [(x0 + dx*f - .5)*360, lat(y0 + dy*f)], zoom: Math.log2(innerWidth/(512*w)) }; }
function fly(a, b, t){ const e = t*t*(3 - 2*t), up = Math.sin(Math.PI*clamp(t))**2, turn = ((b.bearing - a.bearing + 540)%360) - 180, p = mix(a.pitch, b.pitch, e);
  const g = glide(a, b, e); map.jumpTo({ center: g.center, zoom: g.zoom, pitch: mix(p, Math.min(p, 44), up), bearing: a.bearing + turn*e }); return g.f; }
// fetch the soft pictures along flight i ahead of time, so they are already in the browser's cache
const asked = new Set(); function scout(i){ const b = STOPS[i]; if (!b || flat || !ready) return; const A = i ? view(STOPS[i - 1]) : HOME(), B = view(b);
  for (let t = 0; t <= 1.001; t += .1){ const c = glide(A, B, t), z = clamp(Math.round(c.zoom - 1), 0, 16), n = 2**z, w = innerWidth/(512*2**c.zoom)*n, x = mx(c.center[0])*n, y = my(c.center[1])*n;
    for (let X = Math.floor(x - w*.6); X <= x + w*.6; X++) for (let Y = Math.floor(y - w*.6); Y <= y + w*.4; Y++){ const u = SAT.replace("{z}", z).replace("{y}", Y).replace("{x}", X); if (!asked.has(u)){ asked.add(u); fetch(u, { priority: "low" }).catch(() => {}); } } } }
// the little car rides at the tip of the route, under the middle of the camera, and turns into a boat on water
const CAR = `<svg class="car" viewBox="0 0 40 72"><path class="beam" d="M9 8-14-78Q20-96 54-78L31 8Z" fill="url(#beam)"/><defs><linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#fff3c4" stop-opacity=".85"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient></defs><rect x="1" y="11" width="7" height="13" rx="3" fill="#12242e"/><rect x="32" y="11" width="7" height="13" rx="3" fill="#12242e"/><rect x="1" y="48" width="7" height="13" rx="3" fill="#12242e"/><rect x="32" y="48" width="7" height="13" rx="3" fill="#12242e"/><path d="M11 3q9-3 18 0 6 3 6 13v42q0 9-6 11-9 2-18 0-6-2-6-11V16Q5 6 11 3Z" fill="#ffc94a" stroke="#fff" stroke-width="2.5"/><path d="M9 27q11-6 22 0l-2 8q-9-3-18 0Z" fill="#0b2c40"/><path d="M11 56q9 3 18 0l1 6q-10 3-20 0Z" fill="#0b2c40"/><rect x="11" y="36" width="18" height="18" rx="4" fill="#ffdd85"/><circle cx="11" cy="8" r="2.4" fill="#fff"/><circle cx="29" cy="8" r="2.4" fill="#fff"/></svg>`;
const BOAT = `<svg class="boat" viewBox="0 0 44 104"><path d="M12 92q-8 6-9 12h38q-1-6-9-12Z" fill="#fff" opacity=".55"/><path d="M22 2Q40 22 40 46v42q0 6-6 6H10q-6 0-6-6V46Q4 22 22 2Z" fill="#fff" stroke="#0b2c40" stroke-width="2"/><path d="M22 12q11 14 11 30H11q0-16 11-30Z" fill="#12b5bd"/><rect x="11" y="46" width="22" height="40" rx="4" fill="#e3f8f6"/><rect x="11" y="46" width="22" height="8" rx="3" fill="#0b2c40"/><rect x="16" y="64" width="12" height="13" rx="3" fill="#ff5f4a"/></svg>`;
const WALK = `<svg class="walk" viewBox="0 0 48 48"><g class="feet"><ellipse cx="17" cy="20" rx="4.5" ry="8" fill="#0b2c40"/><ellipse cx="31" cy="28" rx="4.5" ry="8" fill="#0b2c40"/></g><rect x="6" y="16" width="36" height="16" rx="8" fill="#ff5f4a" stroke="#fff" stroke-width="2.5"/><rect x="15" y="25" width="18" height="14" rx="5" fill="#12b5bd" stroke="#fff" stroke-width="2"/><circle cx="24" cy="22" r="9.5" fill="#ffc94a" stroke="#fff" stroke-width="2.5"/><path d="M15 19q9-9 18 0" fill="none" stroke="#0b2c40" stroke-width="2.5"/></svg>`;
const SWIM = `<svg class="swim" viewBox="0 0 60 84"><g fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"><path class="wake" d="M16 60q-8 10-10 20"/><path class="wake" d="M44 60q8 10 10 20"/></g><g class="kick"><path d="M25 52v22" stroke="#8d5a3b" stroke-width="7" stroke-linecap="round"/><path d="M35 52v18" stroke="#8d5a3b" stroke-width="7" stroke-linecap="round"/></g><path class="arm" d="M20 30Q8 22 12 6" fill="none" stroke="#8d5a3b" stroke-width="7" stroke-linecap="round"/><path class="arm two" d="M40 30q12-8 8-24" fill="none" stroke="#8d5a3b" stroke-width="7" stroke-linecap="round"/><rect x="18" y="24" width="24" height="32" rx="11" fill="#8d5a3b"/><path d="M19 44h22v6q0 8-11 8t-11-8Z" fill="#ff5f4a"/><circle cx="30" cy="17" r="9.5" fill="#ffc94a" stroke="#fff" stroke-width="2"/></svg>`;
let car = null, carBox = null; const spot = (s, L) => { L = clamp(L, 0, s.len.at(-1)); let lo = 0, hi = s.len.length - 1; while (hi - lo > 1){ const m = lo + hi >> 1; s.len[m] <= L ? lo = m : hi = m; } const f = (L - s.len[lo])/(s.len[hi] - s.len[lo] || 1); return [mix(s.line[lo][0], s.line[hi][0], f), mix(s.line[lo][1], s.line[hi][1], f), s.ways[hi]]; };
function drive(s, f, show){ if (!car){ carBox = el("div", { className: "rider", innerHTML: CAR + BOAT + WALK + SWIM }); car = new maplibregl.Marker({ element: el("div", {}, carBox), anchor: "center", rotationAlignment: "map", pitchAlignment: "map", opacityWhenCovered: "1" }).setLngLat([-66, 18.4]).addTo(map); }
  carBox.classList.toggle("on", show); if (!show) return;
  // look a little behind and ahead so it leans through bends instead of twitching at every corner
  const all = s.len.at(-1), L = all*f, near = Math.min(all*.03, 12/2**map.getZoom()), p = spot(s, L), a = spot(s, L - near), b = spot(s, L + near); if (carBox.dataset.way !== p[2]) carBox.dataset.way = p[2];
  car.setLngLat([p[0], p[1]]); if (a[0] !== b[0] || a[1] !== b[1]) car.setRotation(Math.atan2((b[0] - a[0])*.95, b[1] - a[1])*180/Math.PI); }
// the light over the map: [hour, color at the top, color at the bottom], multiplied over it. White means plain daylight
const LIGHT = [[5, 112, 128, 196, 98, 116, 182], [6.6, 255, 206, 192, 255, 226, 178], [8.5, 255, 243, 218, 255, 248, 232], [10.5, 255, 255, 255, 255, 255, 255], [15, 255, 255, 255, 255, 255, 255], [16.6, 255, 232, 188, 255, 220, 168], [18, 255, 158, 138, 255, 188, 104], [19.2, 186, 146, 208, 236, 158, 172], [20.6, 118, 134, 202, 104, 122, 188], [29, 112, 128, 196, 98, 116, 182]];
const HOURS = { sju: 10, mar: 18, are: 21, indio: 9, goz: 14, agu: 20.8, crash: 8.4, sug: 9.6, pena: 13, rin: 17.6, may: 19, cabo: 21, par: 8, mime: 12, azul: 15, osj: 20.8, ceiba: 7, flam: 11, cul: 14.5, nye: 22, tin: 10, vac: 16.9, pin: 20.8, home: 10.6 };
let lit = ""; function light(h){ h %= 24; if (h < 5) h += 24; const k = LIGHT.findIndex(x => x[0] > h), b = LIGHT[k] || LIGHT.at(-1), a = LIGHT[k - 1] || LIGHT[0], t = part(h, a[0], b[0]), c = n => Math.round(mix(a[n], b[n], t)), v = `${c(1)} ${c(2)} ${c(3)}|${c(4)} ${c(5)} ${c(6)}`; if (v === lit) return; lit = v; const [x, y] = v.split("|"), L = $("#light"); L.style.visibility = v === "255 255 255|255 255 255" ? "hidden" : "visible"; L.style.background = `linear-gradient(rgb(${x}), rgb(${y}))`; }
// the real sky above the horizon: it turns with the hour, and late in the day a sun goes down in the west-southwest, where it sets in December
const SKY = [[5, 14, 24, 58, 40, 52, 96], [6.6, 120, 150, 200, 255, 196, 160], [9, 79, 195, 221, 217, 246, 244], [15.5, 79, 195, 221, 217, 246, 244], [17, 108, 150, 205, 255, 206, 132], [18, 104, 70, 140, 255, 122, 66], [19.2, 44, 34, 92, 196, 84, 104], [20.6, 10, 18, 46, 34, 48, 92], [29, 14, 24, 58, 40, 52, 96]]; let above = "";
function sky(h){ const g = h < 5 ? h + 24 : h, k = Math.max(1, SKY.findIndex(x => x[0] > g)), a = SKY[k - 1], b = SKY[k], t = part(g, a[0], b[0]), c = n => Math.round(mix(a[n], b[n], t)), v = `rgb(${c(1)},${c(2)},${c(3)})|rgb(${c(4)},${c(5)},${c(6)})`; if (v !== above){ above = v; const [x, y] = v.split("|"); map.setSky({ "sky-color": x, "horizon-color": y, "fog-color": y, "sky-horizon-blend": .8, "horizon-fog-blend": .6, "fog-ground-blend": .8 }); }
  const S = $("#sun"), H = innerHeight, F = H*1.5, line = H/2 - F*.85*Math.tan((90 - map.getPitch())*Math.PI/180), turn = ((246 - map.getBearing() + 540)%360) - 180, on = h > 16.4 && h < 18.7 && line > 0 && Math.abs(turn) < 60; S.style.visibility = on ? "visible" : "hidden"; $("#veil").style.opacity = on ? .4 : 1; for (const s of STOPS) if (s.pin) s.pin.style.visibility = line > 0 && map.project(s.at).y < line + 12 ? "hidden" : ""; if (on){ S.style.height = line + 2 + "px"; const size = H*.2; S.style.setProperty("--x", innerWidth/2 + F*Math.tan(turn*Math.PI/180) + "px"); S.style.setProperty("--y", line - (18.12 - h)/1.6*H*.5 + "px"); S.style.setProperty("--r", size/2 + "px"); } }
const hours = (a, b, t) => { const h = mix(a, b < a ? b + 24 : b, t); light(h); sky(h%24); if (carBox) carBox.classList.toggle("dark", h > 18.8 && h < 30.6); };
// the whole leg is loaded once, then only its color moves, so the red line keeps up with the car exactly
let leg = -1, shown = -1; function route(i, f){ if (leg !== i && i >= 0){ leg = i; map.getSource("done").setData(line(STOPS[i].line)); } if (i < 0) f = 0; if (f === shown) return; shown = f; for (const [id, c] of [["case", "#fff"], ["done", "#ff5f4a"]]) map.setPaintProperty(id, "line-gradient", ["step", ["line-progress"], f > 0 ? c : "rgba(0,0,0,0)", Math.max(f, 1e-4), "rgba(0,0,0,0)"], { validate: false }); }
let tops = [], last = -1, cur = -1, spin = 0, queued = false, warm = "";
let tall = 1, trip = 0; const measure = () => { tops = STOPS.map(s => s.sec.offsetTop); tall = STOPS[0].sec.offsetHeight; trip = $("#trip").offsetTop; last = -1; draw(); };
const load = i => { const s = STOPS[i]; if (s && !s.img.src) s.img.src = `./photos/${s.id}${small() ? "-m" : ""}.webp?v=26`; };
// if this computer can't keep up, draw the map at a lower resolution
let before = 0, slow = [], soften = false; function pace(){ const n = performance.now(), d = n - before; before = n; if (d > 200 || sharp < 1) return; slow.push(d); if (slow.length === 50){ if (slow.reduce((a, b) => a + b)/50 > 27) soften = true; slow = []; } }
let pos = scrollY, clock = 0;
function tick(now){ const dt = Math.min(50, now - clock); clock = now; const gap = scrollY - pos; pos = calm || Math.abs(gap) < .4 || Math.abs(gap) > innerHeight*5 ? scrollY : pos + gap*(1 - Math.exp(-dt/130)); draw(); if (pos !== scrollY) requestAnimationFrame(tick); else queued = false; }
const wake = () => { if (!queued){ queued = true; clock = performance.now(); requestAnimationFrame(tick); } };
function draw(){ const y = pos, H = innerHeight; if (y === last) return; last = y;
  let i = -1; while (i + 1 < tops.length && y >= tops[i + 1]) i++;
  const span = tall, inTrip = y > trip - H*.1;
  if (i !== cur){ cur = i; load(i); load(i + 1); scout(Math.max(i, 0)); scout(i + 1); if (i < 0) load(0); [...$("#days").children].forEach((b, k) => k === STOPS[i]?.day && !inTrip ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")); }
  $("#next").hidden = i < 0 || y > trip - H*.75;
  STOPS.forEach((s, k) => { const live = k === i; if (s.live !== live){ s.live = live; s.sec.firstChild.classList.toggle("live", live); if (!live) s.shot.style.visibility = "hidden"; } if (!live) return; const p = (y - tops[k])/span;
    const a = part(p, flat ? .25 : FLY, flat ? .3 : OPEN), z = part(p, CLOSE, .995), o = ease(a)*(1 - ease(z)); if (flat){ s.shot.style.clipPath = "none"; s.shot.style.opacity = o > .5 ? 1 : 0; } else s.shot.style.clipPath = `circle(${(o*72).toFixed(2)}vmax at 50% 50%)`;
    s.shot.style.visibility = flat || o > .001 ? "visible" : "hidden"; if (!flat) s.img.style.transform = `scale(${(1.16 - .12*part(p, FLY, 1)).toFixed(4)})`;
    const w = s.words ||= s.shot.querySelector(".words"), say = (n, on) => n && n.classList.toggle("on", on); say(w, p > OPEN - .045 && p < CLOSE + .03); say(s.card, p > .015 && p < FLY - .05); say(s.chip, p > .06 && p < FLY - .02);
  });
  document.body.classList.toggle("on-sand", y > trip - 110);
  if (!ready) return;
  pace();
  if (i < STOPS.length - 1 || y < tops[i] + span){ takeoff(0, map, flat); if (map.getLayoutProperty("all", "visibility") === "none") map.setLayoutProperty("all", "visibility", "visible"); }
  if (i < 0){ light(12); if (ready) sky(12); if (car) carBox.classList.remove("on"); const t = part(y, H*.1, tops[0] || H); $("#veil").style.opacity = 1; STOPS.forEach(s => s.pin.className = "pin on"); route(-1, 0); if (!t) idle(); else map.jumpTo({ ...HOME(), bearing: HOME().bearing + spin }); return; }
  const s = STOPS[i], p = clamp((y - tops[i])/span), from = i ? view(STOPS[i - 1]) : { ...HOME(), bearing: HOME().bearing + spin };
  const last1 = i === STOPS.length - 1 && p >= 1, q = last1 ? part(y, tops[i] + span, trip) : 0; if (last1){ light(12); if (ready) sky(12); if (car) carBox.classList.remove("on"); s.pin.classList.remove("named"); document.querySelectorAll(".pin.on").forEach(e => e.classList.remove("on")); route(-1, 0); if (!flat){ map.setLayoutProperty("all", "visibility", "none"); fly(view(s), RUNWAY, part(q, 0, .3)); } takeoff(q, map, flat); return; }
  const covered = !flat && p > OPEN + .01 && p < CLOSE - .01;
  if (covered){ if (car) carBox.classList.remove("on"); if (soften && p < .7){ soften = false; sharp = .75; map.setPixelRatio(ratio()); } // the photo hides the map, so use the time to load the middle of the next flight
    const n = STOPS[i + 1], k = n && (p < .72 ? "far" : p < .84 ? "near" : "back"), id = i + "" + k; if (n && warm !== id){ warm = id; k === "far" ? fly(view(s), view(n), .5) : k === "near" ? map.jumpTo(view(n)) : map.jumpTo(view(s)); } return; }
  warm = ""; const t = p >= FLY ? 1 : flat ? (p > .04 ? 1 : 0) : part(p, .02, FLY);
  const gone = fly(from, view(s), t); hours(i ? HOURS[STOPS[i - 1].id] : 12, HOURS[s.id], t*t*(3 - 2*t)); if (s.line.length && !flat) drive(s, gone, t > .03 && t < .97); else if (car) carBox.classList.remove("on");
  route(s.line.length ? i : -1, flat ? t : gone);
  STOPS.forEach(x => x.pin.classList.remove("named")); STOPS.forEach((x, k) => x.pin.classList.toggle("on", STOPS.some(v => v.pin === x.pin && v.day === s.day) || x.pin === STOPS[i - 1]?.pin)); s.pin.dataset.name = s.name; s.pin.classList.toggle("named", t > .55 && p < OPEN); }
// slow turn over the island on the opening screen
let turning = false; function idle(){ if (turning || flat || !settled) return; turning = true; let t0 = performance.now(); const f = now => { if (scrollY > innerHeight*.1 || document.hidden){ turning = false; return; } spin += (now - t0)*.0022; t0 = now; map.jumpTo({ ...HOME(), bearing: HOME().bearing + spin }); requestAnimationFrame(f); }; requestAnimationFrame(f); }
document.addEventListener("visibilitychange", () => { if (!document.hidden){ last = -1; draw(); } });
addEventListener("scroll", wake, { passive: true });
// phones fire resize whenever the address bar hides, so leave the map alone unless the window really changed
let shape = ""; const shaped = () => innerWidth + "/" + devicePixelRatio + (small() ? "" : "/" + innerHeight); shape = shaped(); addEventListener("resize", () => { if (map && shaped() !== shape){ shape = shaped(); map.setPixelRatio(ratio()); map.resize(); } measure(); });

/* ---------- buttons and keys ---------- */
let ride = 0; const stopRide = () => { ride++; };
function go(i, atDay = false){ const s = STOPS[i]; if (!s) return; const span = tall, goal = tops[i] + span*(atDay ? .05 : .7), y0 = scrollY, near = Math.abs(goal - y0) < tall*1.3; ride++; load(i);
  if (flat || !near){ scrollTo(0, goal); if (!near && !flat) load(i + 1); return; }
  glideTo(goal, 5000*clamp(Math.abs(goal - y0)/span, .25, 1.1)); }
function glideTo(goal, ms){ const me = ++ride, y0 = scrollY, t0 = performance.now(), f = now => { if (me !== ride) return; const t = clamp((now - t0)/ms), e = t*t*(3 - 2*t); scrollTo(0, y0 + (goal - y0)*e); if (t < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
const forward = () => { const i = cur, span = tall; if (i < 0) return go(0); (scrollY - tops[i])/span < .58 ? go(i) : i + 1 < STOPS.length ? go(i + 1) : glideTo(trip, 7500); };
$("#start").onclick = () => go(0); $("#next").onclick = forward;
for (const e of ["wheel", "touchstart", "pointerdown"]) addEventListener(e, stopRide, { passive: true, capture: true });
addEventListener("keydown", e => { if (e.target.closest("button, a, summary") && e.key !== "ArrowRight" && e.key !== "ArrowLeft") return; if (e.key === "ArrowRight"){ e.preventDefault(); forward(); } else if (e.key === "ArrowLeft"){ e.preventDefault(); go(Math.max(0, cur - 1)); } else stopRide(); });
ending({ STOPS, DAYS, el, go, restart: () => { ride++; scrollTo(0, 0); } }); measure(); document.fonts.ready.then(measure);
if (location.hash.length > 1 && STOPS.some(s => "#" + s.id === location.hash)) go(STOPS.findIndex(s => "#" + s.id === location.hash));
