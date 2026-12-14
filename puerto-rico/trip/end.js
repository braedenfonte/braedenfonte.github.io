// The ending: a plane takes off straight at the viewer, then the trip summary
const $ = s => document.querySelector(s), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a)*t, part = (v, a, b) => clamp((v - a)/(b - a)), soft = t => t*t*(3 - 2*t);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, SAND = "#fff3dc";

/* ---------- the plane ---------- */
// Meters, seen from the front: x right, y up, z back from the nose tip. Every point gets its own depth, so it is real perspective
const START = [-66.0125, 18.4333], LIFT = [-65.9995, 18.4333];
let pen = null, box = null, live = false, U = 0, M = null, spin = 0, loop = false;
export function takeoff(q, map, flat){
  if (!pen){ box = $("#plane"); pen = box.getContext("2d"); }
  U = q/.82; M = map; live = q > 0 && !flat; box.style.visibility = live ? "visible" : "hidden";
  if (live && !loop){ loop = true; requestAnimationFrame(frame); } }
function frame(now){ if (!live){ loop = false; return; } spin = now*.02; paint(); requestAnimationFrame(frame); }
const cream = t => `rgb(${Math.round(mix(255, 236, t))} ${Math.round(mix(243, 219, t))} ${Math.round(mix(220, 186, t))})`;
function paint(){
  const W = innerWidth, H = innerHeight, r = Math.min(devicePixelRatio, 1.5), c = pen;
  if (box.width !== Math.round(W*r) || box.height !== Math.round(H*r)){ box.width = Math.round(W*r); box.height = Math.round(H*r); }
  c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H); if (U < .12) return;
  if (U >= .985){ c.fillStyle = SAND; c.fillRect(0, 0, W, H); return; }
  // on the runway its place and size come from the map itself, then it leaves the ground and closes in on the viewer
  const F = H*1.5, run = part(U, .22, .5)**1.7, air = part(U, .46, .97), at = [mix(START[0], LIFT[0], run), START[1]], g = M.project(at), n = M.project([at[0], at[1] + 17/110900]), s = M.project([at[0], at[1] - 17/110900]);
  const px = Math.max(.2, Math.abs(n.x - s.x)/34)*1.9*part(U, .12, .2)+.01, D0 = F/px, D = D0*Math.pow(.12/D0, air**1.12);
  const climb = Math.sin(Math.PI*clamp(air*1.1))*H*.16, cx = mix(g.x, W/2, soft(part(air, 0, .8))), cy = mix(g.y - 3.9*px, H*.5, soft(part(air, .15, 1))) - climb;
  const nose = part(U, .42, .5)*.1*(1 - part(air, .3, .8)) - part(air, .35, .8)*.05, bank = Math.sin(air*7)*.07*(1 - part(air, .7, 1)), sn = Math.sin(nose), cn = Math.cos(nose), sb = Math.sin(bank), cb = Math.cos(bank);
  if (air < .5){ c.fillStyle = `rgb(4 24 38 / ${.45*(1 - air*2)})`; c.beginPath(); c.ellipse(mix(g.x, W/2, air*.5), g.y + air*H*.2, 16*px*(1 + air*3), Math.max(1.2, 2.4*px*(1 + air*3)), 0, 0, 7); c.fill(); }
  const P = (x, y, z) => { const zz = z - 16, y1 = y*cn - zz*sn, z1 = 16 + y*sn + zz*cn, x2 = x*cb - y1*sb, y2 = x*sb + y1*cb, k = F/Math.max(.02, D + z1); return [W/2 + ((cx - W/2)/F*D + x2)*k, H/2 + ((cy - H/2)/F*D - y2)*k, k]; };
  const poly = (pts, fill, edge) => { c.beginPath(); pts.forEach((p, i) => { const a = P(...p); i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]); }); c.closePath(); c.fillStyle = fill; c.fill(); if (edge){ c.strokeStyle = edge; c.lineWidth = 1; c.stroke(); } };
  const ring = (x, y, z, rad, fill) => { const a = P(x, y, z), R = Math.min(9000, rad*a[2]); c.beginPath(); c.arc(a[0], a[1], Math.max(.3, R), 0, 7); c.fillStyle = typeof fill === "function" ? fill(a[0], a[1], R) : fill; c.fill(); };
  const hull = (x, y, R) => { const G = c.createLinearGradient(x, y - R, x, y + R); G.addColorStop(0, "#fffaf0"); G.addColorStop(.45, SAND); G.addColorStop(.72, "#e6d3b0"); G.addColorStop(.8, "#12b5bd"); G.addColorStop(1, "#0a7d8c"); return G; };
  // tail
  poly([[-.25, 1.6, 29], [.25, 1.6, 29], [.12, 8.6, 37], [-.12, 8.6, 37]], "#ff5f4a");
  for (const m of [-1, 1]) poly([[m*.8, 1.1, 32], [m*6.3, 1.7, 36], [m*6.3, 1.55, 37.4], [m*.8, .8, 36]], "#d9c7a4");
  // wings
  for (const m of [-1, 1]){
    poly([[m*1.6, -1.1, 12], [m*17.2, .95, 21], [m*17.2, .8, 22.5], [m*6, -.7, 19], [m*1.6, -1.6, 19]], "#cbb88f");
    poly([[m*1.6, -.95, 12], [m*17.2, 1, 21], [m*17.2, .86, 21], [m*1.6, -1.45, 12]], "#fff8e8");
    poly([[m*17.1, .9, 21], [m*17.7, 3.1, 22.6], [m*17.7, 3.1, 23.4], [m*17.1, .9, 22.6]], "#ff5f4a");
    ring(m*17.3, 1, 21, Math.floor(spin/9)%5 === 0 ? .5 : .22, m < 0 ? "#8dffb0" : "#ff8d7c"); }
  // wheels
  const gear = 1 - part(air, .18, .4), foot = -1.6 - 2.1*gear, STEEL = "#8d9aa2", TIRE = "#16242c";
  if (gear > .02) for (const m of [-1, 1]){ poly([[m*3.6, -1.5, 18], [m*3.9, -1.5, 18], [m*3.9, foot + .3, 18], [m*3.6, foot + .3, 18]], STEEL); for (const o of [-.5, .1]) poly([[m*3.75 + o, foot + .9, 18], [m*3.75 + o + .42, foot + .9, 18], [m*3.75 + o + .42, foot - .2, 18], [m*3.75 + o, foot - .2, 18]], TIRE); }
  // body, from the back to the front
  for (let z = 34; z > 6; z -= .8) ring(0, z > 26 ? (z - 26)*.14 : 0, z, z > 24 ? 2 - (z - 24)*.15 : 2, hull);
  // engines, with fans that really turn
  for (const m of [-1, 1]){ for (let z = 15; z >= 11; z -= .5) ring(m*5.75, -2.1, z, 1.16, hull); ring(m*5.75, -2.1, 10.9, 1.16, "#fffaf0"); ring(m*5.75, -2.1, 11.1, 1, "#0b2c40");
    const a = P(m*5.75, -2.1, 11.3), R = a[2]*.95; if (R > 2 && R < 4000){ c.strokeStyle = "#5d7c8c"; c.lineWidth = Math.max(.6, R*.07); c.beginPath(); for (let i = 0; i < 14; i++){ const t = spin*m + i*Math.PI/7; c.moveTo(a[0], a[1]); c.lineTo(a[0] + Math.cos(t)*R, a[1] + Math.sin(t)*R); } c.stroke(); }
    ring(m*5.75, -2.1, 10.7, .3, "#ffc94a"); }
  if (gear > .02){ poly([[-.1, -1.4, 5], [.1, -1.4, 5], [.1, foot + .3, 5], [-.1, foot + .3, 5]], STEEL); for (const o of [-.42, .1]) poly([[o, foot + .6, 5], [o + .32, foot + .6, 5], [o + .32, foot - .2, 5], [o, foot - .2, 5]], TIRE); }
  // nose cone
  for (let z = 6; z > .02; z *= .9) ring(0, -.45*(1 - z/6.2), z, 2*Math.sqrt(1 - (1 - z/6.2)**2), z > 2.4 ? hull : (x, y, R) => { const G = c.createRadialGradient(x, y - R*.4, 0, x, y, R*1.2); G.addColorStop(0, "#fffaf0"); G.addColorStop(1, cream(z/2.4)); return G; });
  const skin = (x, y) => { const q = Math.min(.98, Math.hypot(x, y + .22)/2); return [x, y, 6.2*(1 - Math.sqrt(1 - q*q)) - .06]; }, pane = (...p) => poly(p.map(a => skin(...a)), "#0b2c40", "#fffaf0");
  for (const m of [-1, 1]){ pane([m*.05, .72], [m*.72, .68], [m*.66, 1.2], [m*.05, 1.25]); pane([m*.8, .67], [m*1.28, .56], [m*1.12, 1.03], [m*.74, 1.18]); pane([m*1.35, .54], [m*1.6, .45], [m*1.42, .84], [m*1.2, .99]); }
  // landing lights
  if (air > 0 && air < .75) for (const m of [-1, 1]){ const a = P(m*2.1, -1.1, 11.8), R = Math.max(1, a[2]*1.9*(1 - part(air, .45, .75))), G = c.createRadialGradient(a[0], a[1], 0, a[0], a[1], R); G.addColorStop(0, "rgb(255 250 225 / .95)"); G.addColorStop(.2, "rgb(255 240 190 / .5)"); G.addColorStop(1, "rgb(255 240 190 / 0)"); c.fillStyle = G; c.fillRect(a[0] - R, a[1] - R, R*2, R*2); }
  // the nose is the same color as the next screen, so flying into it opens the summary
  const full = part(U, .9, .985); if (full > 0){ c.globalAlpha = full; c.fillStyle = SAND; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } }

/* ---------- the summary ---------- */
const one = n => (Math.round(n*10)/10).toLocaleString("en-US", { maximumFractionDigits: 1 });
const svg = (tag, a = {}) => { const n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in a) n.setAttribute(k, a[k]); return n; };
export function ending({ STOPS, DAYS, el, go, restart }){
  const sum = k => STOPS.reduce((a, s) => a + s[k], 0), T = { mi: sum("mi"), min: sum("min"), walk: sum("walk"), swim: sum("swim") }, places = new Set(STOPS.map(s => s.at.join())).size, longest = STOPS.reduce((a, s) => s.min > a.min ? s : a);
  $("#again").onclick = restart;
  $("#sub").textContent = `${DAYS.length} days, ${places} places, ${Math.round(T.mi)} miles in the car and ${one(T.swim)} miles of swimming that nobody made us do.`;

  /* replay map */
  const K = 1000/(2.16*.949), X = lon => (lon + 67.34)*.949*K, Y = lat => (18.545 - lat)*K, map = $("#replay"); map.setAttribute("viewBox", "0 0 1000 345");
  fetch("./sea.json?v=26").then(r => r.json()).then(j => { const d = j.geometry.coordinates.slice(1).filter(r => r.every(p => p[0] > -67.4 && p[0] < -65.1 && p[1] > 17.8 && p[1] < 18.6)).map(r => { let o = "", last = null; for (const p of r){ const q = [X(p[0]), Y(p[1])]; if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 1){ o += (last ? "L" : "M") + q.map(v => v.toFixed(1)); last = q; } } return o + "Z"; }).join(""); map.prepend(svg("path", { d, class: "land" })); });
  const legs = STOPS.map((s, i) => { const runs = []; s.line.forEach((p, k) => { const w = s.ways[k], r = runs.at(-1); if (!r || r.w !== w) runs.push({ w, p: r ? [r.p.at(-1), p] : [p] }); else r.p.push(p); });
    const parts = runs.filter(r => r.p.length > 1).map(r => { const n = svg("polyline", { points: r.p.map(p => X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" "), class: "way " + r.w }); map.append(n); const len = n.getTotalLength() || .01; n.style.strokeDasharray = `${len} ${len + 5}`; return { n, len, w: r.w }; }), len = parts.reduce((a, b) => a + b.len, 0);
    return { s, parts, len, weight: i ? .6 + Math.sqrt(len)/9 : .5 }; });
  const dots = STOPS.map(s => { const n = svg("circle", { cx: X(s.at[0]), cy: Y(s.at[1]), r: 5, class: "dot" }); map.append(n); return n; }), me = svg("circle", { r: 9, class: "me" }); map.append(me);
  const all = legs.reduce((a, l) => a + l.weight, 0), bar = $("#scrub"), play = $("#play"), VERB = { car: "Driving to", walk: "Walking to", swim: "Swimming to", boat: "Ferry to" }, MILES = s => s.mi + s.walk + s.swim + s.boat; let t = 0, playing = false, was = 0, said = -1;
  const show = v => { t = clamp(v); bar.value = Math.round(t*1000); bar.style.setProperty("--done", t*100 + "%"); let w = t*all, k = 0; while (k < legs.length - 1 && w > legs[k].weight) w -= legs[k++].weight;
    const f = clamp(clamp(w/legs[k].weight)/.82), s = STOPS[k]; let way = "", pt = [X(s.at[0]), Y(s.at[1])];
    legs.forEach((l, i) => { let left = i < k ? l.len : i > k ? 0 : l.len*f; for (const p of l.parts){ const d = clamp(left, 0, p.len); p.n.style.strokeDashoffset = p.len - d; p.n.style.opacity = d > 0 ? 1 : 0; if (i === k && left > 0 && left <= p.len && f < 1){ const a = p.n.getPointAtLength(d); pt = [a.x, a.y]; way = p.w; } left -= p.len; } dots[i].classList.toggle("on", i < k || i === k && f >= 1 || i === 0); });
    me.setAttribute("cx", pt[0]); me.setAttribute("cy", pt[1]);
    $("#now").textContent = f >= 1 || !s.line.length ? s.name : `${VERB[way] || "Off to"} ${s.name}`; $("#when").textContent = `Day ${s.day + 1}, ${DAYS[s.day].date.split(",")[0]}`; $("#far").textContent = `${Math.round(STOPS.slice(0, k).reduce((a, x) => a + MILES(x), 0) + MILES(s)*f)} miles so far`;
    if (said !== s.day){ said = s.day; [...$("#pick").children].forEach((b, i) => b.setAttribute("aria-pressed", i === s.day)); } };
  const label = () => { play.textContent = playing ? "Pause" : t >= 1 ? "Play again" : "Play"; }, stop = () => { playing = false; label(); };
  const run = now => { if (!playing) return; show(t + clamp(now - was, 0, 60)/34000); was = now; if (t >= 1) stop(); else requestAnimationFrame(run); }, start = () => { if (t >= 1) show(0); was = performance.now(); if (!playing){ playing = true; requestAnimationFrame(run); } label(); };
  play.onclick = () => playing ? stop() : start(); bar.oninput = () => { const v = bar.value/1000; stop(); show(v); label(); };
  DAYS.forEach((d, i) => { const b = el("button", { type: "button", textContent: String(i + 1) }); b.setAttribute("aria-label", `Play day ${i + 1}, ${d.name}`); b.onclick = () => { let w = 0; for (const l of legs){ if (l.s.day === i) break; w += l.weight; } show((w + .001)/all); start(); }; $("#pick").append(b); });
  show(0);

  /* receipt */
  const rows = [["Driving", one(T.mi) + " mi", `About ${Math.round(T.min/60)} hours, snack stops not included`], ["Longest drive", `${Math.floor(longest.min/60)} h ${longest.min%60} min`, `La Parguera to ${longest.name}. Are we there yet?`], ["Walking across Culebra", one(T.walk) + " mi", "The car was right there in Ceiba"], ["Swimming", one(T.swim) + " mi", "Boats exist"], ["Ferry rides", "2", "The only part where we sat still"], ["Beds", "5", "For six nights. Old San Juan got us twice"], ["Grapes at midnight", "12", "Per person, one per chime"], ["Columbus statues", "1", "Plus 16 smaller ones keeping an eye on him"], ["Rusty tanks on a beach", "2", "Not ours"], ["Clapping when the plane landed", "Free", ""], ["Sand in the car", "Yours", "No returns"]];
  $("#rows").append(...rows.map(r => el("li", {}, el("span", { textContent: r[0] }), el("b", { textContent: r[1] }), el("small", { textContent: r[2] }))));

  /* guessing game */
  const Q = [{ q: "What percent of the whole week was spent driving?", min: 1, max: 60, step: 1, a: Math.round(T.min/60/168*100), u: " percent", why: `About ${Math.round(T.min/60)} hours out of 168. It felt like more.` },
    { q: "How many steps did Culebra take?", min: 2000, max: 80000, step: 1000, a: Math.round(T.walk*2)*1000, u: " steps", why: "That is at about 2,000 steps a mile, and it does not count the swimming." },
    { q: "How wide was Arecibo’s giant radio dish?", min: 100, max: 2000, step: 50, a: 1000, u: " feet", why: "That is almost three football fields, end zones included." },
    { q: "When was the Culebrita lighthouse finished?", min: 1700, max: 1980, step: 2, a: 1886, u: "", why: "Spain still ruled Puerto Rico. It beat us there by 140 years." }];
  let n = 0, score = 0, done = false; const range = $("#dial"), out = $("#dialv"), btn = $("#check"), say = $("#verdict"), mark = $("#truth"), fmt = (v, u) => (u ? Number(v).toLocaleString("en-US") : v) + u;
  const turn = () => { out.textContent = fmt(range.value, Q[n].u); range.style.setProperty("--done", (range.value - range.min)/(range.max - range.min)*100 + "%"); };
  const ask = () => { done = false; const x = Q[n]; $("#ask").textContent = x.q; $("#count").textContent = `Question ${n + 1} of ${Q.length}`; range.min = x.min; range.max = x.max; range.step = x.step; range.value = x.min + Math.round((x.max - x.min)/2/x.step)*x.step; range.disabled = range.hidden = out.hidden = false; mark.hidden = true; say.textContent = ""; btn.textContent = "Lock it in"; turn(); };
  range.oninput = turn;
  btn.onclick = () => { if (n >= Q.length){ n = score = 0; return ask(); }
    if (done){ if (++n < Q.length) return ask(); $("#count").textContent = "Final score"; $("#ask").textContent = `${score} out of 100`; range.hidden = out.hidden = mark.hidden = true; say.textContent = score > 85 ? "Suspicious. Were you in the trunk?" : score > 60 ? "Good enough to navigate. You can sit up front." : score > 35 ? "You can come, but you are not holding the map." : "You would have us in the ocean. To be fair, we ended up there anyway."; btn.textContent = "Try again"; return; }
    const x = Q[n], off = Math.abs(range.value - x.a)/(x.max - x.min); done = true; range.disabled = true; score += Math.round(25*clamp(1 - off*2.4)); mark.hidden = false; mark.style.setProperty("--at", (x.a - x.min)/(x.max - x.min)); mark.textContent = fmt(x.a, x.u);
    say.textContent = (off < .02 ? "Nailed it. " : off < .12 ? "Close. " : range.value < x.a ? "Too low. " : "Too high. ") + x.why; btn.textContent = n < Q.length - 1 ? "Next question" : "See my score"; };
  ask();

  /* coquí frogs: two short notes, made on the spot, no sound file */
  let ac = null, frogs = 0; const night = $("#night"), LINES = ["Tap anywhere in the dark", "That’s a coquí", "They only say one thing", "It’s the males. They are very proud of it", "Each one is about the size of a quarter", "Now try to sleep", "Welcome to every night of this trip"];
  const sing = (pan, pitch) => { try { ac ||= new AudioContext(); if (ac.state === "suspended") ac.resume(); const t0 = ac.currentTime + .03, note = (at, f0, f1, len, v) => { const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); o.frequency.setValueAtTime(f0*pitch, at); o.frequency.exponentialRampToValueAtTime(f1*pitch, at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .012); g.gain.setValueAtTime(v, at + len*.7); g.gain.linearRampToValueAtTime(0, at + len); p.pan.value = pan; o.connect(g).connect(p).connect(ac.destination); o.start(at); o.stop(at + len + .02); }; note(t0, 1180, 1200, .1, .09); note(t0 + .19, 1950, 2500, .17, .11); } catch {} };
  const FROG = `<svg viewBox="0 0 64 46" aria-hidden="true"><path d="M8 38q-6-12 6-18l8 14Zm48 0q6-12-6-18l-8 14Z" fill="#8a5a24"/><ellipse cx="32" cy="30" rx="20" ry="14" fill="#b07a35"/><ellipse class="sac" cx="32" cy="38" rx="9" ry="6" fill="#f6dc9c"/><circle cx="21" cy="15" r="7" fill="#b07a35"/><circle cx="43" cy="15" r="7" fill="#b07a35"/><circle cx="21" cy="14" r="4.6" fill="#ffc94a"/><circle cx="43" cy="14" r="4.6" fill="#ffc94a"/><circle cx="21" cy="14" r="2.1" fill="#0b1c22"/><circle cx="43" cy="14" r="2.1" fill="#0b1c22"/><path d="M22 28q10 6 20 0" fill="none" stroke="#5b3a14" stroke-width="2" stroke-linecap="round"/></svg>`;
  const hop = (x, y) => { const w = night.clientWidth, pitch = .92 + Math.random()*.2, f = el("button", { type: "button", className: "frog", innerHTML: FROG + "<i>ko-KEE!</i>" }); f.setAttribute("aria-label", "Coquí frog, tap to hear it"); f.style.cssText = `left:${x}px;top:${y}px;--z:${(.7 + Math.random()*.7).toFixed(2)}`;
    const call = () => { f.classList.remove("call"); void f.offsetWidth; f.classList.add("call"); sing(clamp(x/w*2 - 1, -1, 1)*.8, pitch); }; f.onclick = e => { e.stopPropagation(); call(); }; night.append(f); call(); frogs++;
    const L = night.querySelectorAll(".frog"); if (L.length > 26) L[0].remove(); $("#hint").textContent = LINES[frogs > 9 ? 6 : frogs > 6 ? 5 : Math.min(frogs, 4)]; };
  night.addEventListener("click", e => { const b = night.getBoundingClientRect(); e.target.closest("#one") ? hop(b.width*(.1 + Math.random()*.8), b.height*(.45 + Math.random()*.4)) : hop(e.clientX - b.left, e.clientY - b.top); });

  /* start things when they come into view */
  const eye = new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting){ eye.unobserve(e.target); e.target.classList.add("seen"); if (e.target.id === "replaybox" && !calm) start(); } }, { threshold: .3 }); for (const id of ["replaybox", "receipt"]) eye.observe($("#" + id)); if (calm) show(1);
}
