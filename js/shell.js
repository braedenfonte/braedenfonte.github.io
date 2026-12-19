/* Campus shell: the home-screen map (flat 2D first, 3D when the device can handle it),
   landmark labels with live status chips, low-power mode, sound, and the first-visit intro.
   Reads PUBLIC data only (data/brief.json, data/daily.json, data/bills.json). Nothing decrypted is used here. */
(function(){
"use strict";
const $ = s => document.querySelector(s);
const root = document.documentElement;
const store = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
const BF = window.BF || { view: "home", unlocked: () => false, flights: () => [], place: () => null, bills: () => null };
const stage = $("#campus"), map2d = $("#campus2d"), labels = $("#campusLabels");
if (!stage) return;

/* ---------- landmarks: one list drives the 2D map, the 3D campus and the labels ----------
   p = position on the wide map (160 x 100), pm = position on the tall phone map (100 x 124). North is up, the Hudson is on the right. */
const LANDMARKS = [
  {id:"barracks", name:"Pershing Barracks",      views:["brief","schedule"],          at:{b:"Pershing Barracks"}, mine:true},
  {id:"library",  name:"Jefferson Hall Library", views:["courses","study"],           at:{b:"Jefferson Hall Library"}},
  {id:"thayer",   name:"Thayer Hall",            views:["projects"],                  at:{b:"Thayer Hall"}},
  {id:"math",     name:"Math Dept · 2nd floor",  views:["projects"],                  at:{xy:[490,530], h:7}},   // Braeden's department, Thayer Hall river side
  {id:"hq",       name:"Taylor Hall",            views:["about","resume","business"], at:{b:"Taylor Hall"}},
  {id:"stadium",  name:"Michie Stadium",         views:["football"],                  at:{a:"Michie Stadium", h:17}},
  {id:"golf",     name:"Golf Course",            views:["daily"],                     at:{xy:[-1010,430], h:16}, sign:true},   // real course is 1.5 mi west, off this map
  {id:"dock",     name:"South Dock",             views:["flights"],                   at:{xy:[395,70], h:4}},   // the real South Dock port, by the USGS gauge
  {id:"trophy",   name:"Trophy Point",           views:["place","personal"],          at:{n:"Battle Monument", h:22}},
  {id:"gate",     name:"Thayer Gate",            views:["contact"],                   at:{b:"Thayer Gate"}},
  {id:"vault",    name:"West Point Mint",        views:["finance","memory"],          at:{xy:[-1010,1180], h:16}, sign:true},  // real Mint is west of the cadet area, off this map
  // direction signs only: they point toward real places that are off this map and do not open anything (except The Compound, which flies to the dream house)
  {id:"josh",     name:"The Compound",           views:[], go:"house", at:{xy:[2150,1800], h:16},  sign:true, note:"Fishkill · across the river"},
  {id:"home",     name:"Home",                   views:[], at:{xy:[-1010,820], h:16},  sign:true, note:"Caledonia, NY · far west"},
  {id:"nyc",      name:"New York City",          views:[], at:{xy:[-150,-1360], h:16},  sign:true, note:"about 50 miles south"},
  {id:"hfalls",   name:"Highland Falls",         views:[], at:{xy:[-60,-1060], h:16}, sign:true, note:"just past Thayer Gate"}
];
const VIEW_NAMES = {brief:"Morning Brief", schedule:"Schedule", courses:"Courses", study:"Study", projects:"Projects", about:"About", resume:"Resume",
  business:"Business", football:"Football", daily:"Daily Golf", flights:"Weekend Flights", place:"Place of the Day", personal:"Personal", contact:"Contact", finance:"Finance", memory:"Memory"};


/* ---------- live status chips (public data only) ---------- */
let BRIEF = null;
const todayKey = () => { const d = new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
function dueThisWeek(){
  if (!BRIEF || !Array.isArray(BRIEF.due)) return null;
  const now = Date.now(), wk = now + 7*864e5;
  return BRIEF.due.filter(d => { const t = +new Date(d.due); return t >= now && t <= wk; }).length;
}
function chipFor(id){
  try{
    const info = LANDMARKS.find(l => l.id === id); if (info && info.note) return info.note;
    if (id === "vault") return BF.unlocked() ? "Unlocked" : "Locked";
    if (id === "barracks"){
      if (BRIEF && BRIEF.date === todayKey() && Array.isArray(BRIEF.classes)){
        const d = new Date(), hm = String(d.getHours()).padStart(2,"0")+String(d.getMinutes()).padStart(2,"0");
        const next = BRIEF.classes.map(c => String(c).split(" ")).filter(c => c[1] && c[1] > hm)[0];
        if (next) return "Next class "+next[1];
      }
      const n = dueThisWeek(); return n == null ? "Today's brief" : n+" due this week";
    }
    if (id === "library"){
      const t = BRIEF && Array.isArray(BRIEF.tests) ? BRIEF.tests.filter(x => x.date >= todayKey())[0] : null;
      if (t){ const d = new Date(t.date+"T12:00"); return t.course+" "+(/quiz/i.test(t.title) ? "quiz" : /wpr/i.test(t.title) ? "WPR" : /tee/i.test(t.title) ? "TEE" : "event")+" · "+DOW[d.getDay()]; }
      const n = dueThisWeek(); return n ? n+" due this week" : "Notes & flashcards";
    }
    if (id === "thayer") return "3 live demos";
    if (id === "hq") return "Resume · About";
    if (id === "golf") return "1.5 mi west · 3 holes today";
    if (id === "stadium"){ const b = BF.bills(); if (b && b.record){ const g = (b.schedule || [])[0]; return "Bills "+b.record.w+"-"+b.record.l+(g ? " · "+(g.home ? "vs " : "at ")+String(g.opp).split(" ").pop() : ""); } return "Bills & college"; }
    if (id === "golf") return "3 new holes today";
    if (id === "dock"){ const f = BF.flights().slice().sort((a,b) => a.price - b.price)[0]; return f ? "$"+f.price+" · "+String(f.city).split(",")[0] : "Weekend deals"; }
    if (id === "trophy"){ const p = BF.place(); return p && p.name ? p.name : "Place of the day"; }
    if (id === "gate") return "Email · LinkedIn";
  }catch(e){}
  return "";
}
function paintChips(){
  LANDMARKS.forEach(l => { if (!l.el) return; const c = l.el.querySelector(".lm-chip"), t = chipFor(l.id);
    c.textContent = t; c.classList.toggle("lock", l.id === "vault");
    l.el.querySelector(".lm-b").setAttribute("aria-label", l.name+". "+t+(l.views.length ? ". Opens "+l.views.map(v => VIEW_NAMES[v]).join(", ")+"." : l.go ? ". Flies to the dream house." : ". Direction sign only.")); });
}
fetch("/data/brief.json", {cache:"no-store"}).then(r => r.ok ? r.json() : null).then(j => { BRIEF = j; paintChips(); }).catch(() => {});
document.addEventListener("bf:data", paintChips);
document.addEventListener("bf:auth", paintChips);
setInterval(paintChips, 60000);

/* ---------- labels (real buttons: keyboard + screen-reader friendly, shared by 2D and 3D) ---------- */
LANDMARKS.forEach(l => {
  const el = document.createElement("div"); el.className = "lm"; el.dataset.lm = l.id;
  el.innerHTML = (l.views.length > 1 ? '<div class="lm-links">'+l.views.map(v => '<a href="#'+v+'">'+VIEW_NAMES[v]+'</a>').join("")+'</div>' : '')+
    '<button class="lm-b" type="button"><span class="lm-name">'+l.name+'</span><span class="lm-chip"></span><span class="lm-pin" aria-hidden="true"></span></button>';
  labels.appendChild(el); l.el = el;
  const b = el.querySelector(".lm-b");
  b.addEventListener("click", () => openLandmark(l)); if (l.go === "house"){ b.addEventListener("pointerenter", warmHouse); b.addEventListener("focus", warmHouse); }
  const hot = on => { setHot(on ? l.id : null); };
  b.addEventListener("pointerenter", () => hot(true)); b.addEventListener("pointerleave", () => hot(false));
  b.addEventListener("focus", () => hot(true)); b.addEventListener("blur", () => hot(false));
});
let hotId = null;
function setHot(id, from3d){
  if (id === hotId) return; hotId = id;
  LANDMARKS.forEach(l => l.el.classList.toggle("hot", l.id === id));
  map2d.querySelectorAll(".m-lm").forEach(g => g.classList.toggle("hot", g.dataset.lm === id));
  stage.classList.toggle("hot", !!id);
  if (id) Sound.tick();
  if (campus && !from3d) campus.highlight(id);
}

/* ---------- flat 2D map: the real West Point map, painted from /campus/westpoint.json (it is the whole home screen in low-power mode) ---------- */
const MAP = window.BFMap, tall = matchMedia("(max-width:860px)");
const isDark = () => { const b = getComputedStyle(root).getPropertyValue("--bg").trim(); return parseInt(b.slice(1, 3), 16) < 128; };
const cv2 = document.createElement("canvas"); map2d.appendChild(cv2);
let full = null, fullKey = "", ready = false; const MINORS = [];
LANDMARKS.forEach(l => { l.el.hidden = true; if (!l.views.length && !l.go) l.el.classList.add("info"); if (l.sign) l.el.classList.add("sign"); });
const tipEl = document.createElement("div"); tipEl.className = "lm-tip"; tipEl.hidden = true; stage.appendChild(tipEl);
function resolveLandmarks(){
  if (ready) return;
  LANDMARKS.forEach(l => { const p = MAP.locate(l.at); l.x = p.x; l.y = p.y; l.h = p.h || 0; l.bi = p.bi; });
  const seen = {}; LANDMARKS.forEach(l => { seen[l.name] = 1; });
  MAP.data.buildings.forEach(b => { if (!b.n || seen[b.n] || !(b.k === "barracks" || ["Washington Hall", "Cadet Chapel", "Eisenhower Hall", "Arvin Gymnasium", "Grant Barracks"].indexOf(b.n) >= 0) || b.n === "Old Central Barracks") return; seen[b.n] = 1;
    const el = document.createElement("span"); el.className = "lm-minor"; el.textContent = b.n; el.hidden = true; labels.appendChild(el); MINORS.push({ name: b.n, x: b.c[0], y: b.c[1], h: b.h, el }); });
  ready = true;
}
function putLabel(l, x, y, off){ l.el.hidden = false; l.el.classList.toggle("off", !!off); l.el.style.transform = "translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px) translate(-50%,-100%)"; }
function drawMap(){
  if (!ready) return;
  const key = (tall.matches ? "t" : "w") + (isDark() ? "d" : "l");
  if (key !== fullKey){ full = document.createElement("canvas"); fullKey = key;
    MAP.paint(full, { pxPerM: tall.matches ? 0.8 : 1.15, dark: isDark(), labels: true, hillshade: true, hot: LANDMARKS.filter(l => l.mine).map(l => l.bi), skip: LANDMARKS.map(l => l.name) }); }
  place2D();
}
let picked = null;   // the place chosen in "Where is it?"
const V2 = { x: 0, y: 0, z: 1, set: false, moved: false, s: 1 };   // 2D view: centre (map metres) + zoom
function zoom2D(f, px, py){   // zoom toward a point on the screen (default: the middle)
  const r = stage.getBoundingClientRect(), z = Math.min(8, Math.max(0.7, V2.z*f)), k = z/V2.z, dx = (px == null ? 0 : px - r.width/2)/V2.s, dy = (py == null ? 0 : py - r.height/2)/V2.s;
  V2.x += dx*(1 - 1/k); V2.y -= dy*(1 - 1/k); V2.z = z; V2.moved = true; place2D();
}
function place2D(){
  if (!ready || !full || stage.dataset.state === "3d") return;
  const r = stage.getBoundingClientRect(); if (!r.width) return;
  const T = tall.matches, b = MAP.bounds, dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (!V2.set){ V2.set = true; V2.x = T ? 400 : 480; V2.y = T ? 350 : 600; V2.z = 1; V2.moved = false; }
  V2.x = Math.min(b.x1, Math.max(b.x0, V2.x)); V2.y = Math.min(b.y1, Math.max(b.y0, V2.y));
  // phones: most of the post. wide screens: the cadet area from Trophy Point to Michie Stadium, plus the whole Hudson out to the Garrison shore.
  // Places outside the view are pinned to the edge.
  const cy = V2.y, s = r.height/(T ? 2300 : 1450)*V2.z, cx = V2.x, PX = x => (x - cx)*s + r.width/2, PY = y => (cy - y)*s + r.height/2;
  cv2.width = Math.round(r.width*dpr); cv2.height = Math.round(r.height*dpr); cv2.style.width = r.width+"px"; cv2.style.height = r.height+"px";
  const x = cv2.getContext("2d"), pal = MAP.palette(isDark()); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.fillStyle = pal.forest; x.fillRect(0, 0, r.width, r.height);   // the map now reaches past the far (Garrison) shore, so the edge is land
  V2.s = s;
  x.imageSmoothingQuality = "high"; x.drawImage(full, PX(b.x0), PY(b.y1), (b.x1 - b.x0)*s, (b.y1 - b.y0)*s);
  const lw = T ? 132 : 176, lh = T ? 44 : 54, top = T ? 96 : 110;
  LANDMARKS.forEach(l => { l.px = PX(l.x); l.py = PY(l.y); l.sx = l.px; l.sy = l.py - 12; });
  const clamp = l => { l.sx = Math.min(r.width - lw/2 - 4, Math.max(lw/2 + 4, l.sx)); l.sy = Math.min(r.height - 6, Math.max(top, l.sy)); };
  LANDMARKS.forEach(clamp);
  for (let it = 0; it < 60; it++){ let moved = false;   // nudge overlapping labels apart
    for (let i = 0; i < LANDMARKS.length; i++) for (let j = i + 1; j < LANDMARKS.length; j++){ const a = LANDMARKS[i], c = LANDMARKS[j], dx = c.sx - a.sx, dy = c.sy - a.sy, ox = lw - Math.abs(dx), oy = lh - Math.abs(dy);
      if (ox > 0 && oy > 0){ moved = true; if (ox < oy){ const m = ox/2*(dx < 0 ? -1 : 1); a.sx -= m; c.sx += m; } else { const m = oy/2*(dy < 0 ? -1 : 1); a.sy -= m; c.sy += m; } } }
    LANDMARKS.forEach(clamp); if (!moved) break; }
  x.strokeStyle = pal.accent; x.fillStyle = pal.accent; x.lineWidth = 1.5;
  LANDMARKS.forEach(l => { const inside = l.px > 0 && l.px < r.width && l.py > 0 && l.py < r.height;
    if (inside){ x.beginPath(); x.moveTo(l.px, l.py); x.lineTo(l.sx, l.sy); x.stroke(); x.beginPath(); x.arc(l.px, l.py, 3.5, 0, 7); x.fill(); }
    putLabel(l, l.sx, l.sy, !inside); if (!inside && V2.moved) l.el.hidden = true; });
  if (picked){ const px = PX(picked.x), py = PY(picked.y);   // "Where is it?" pin
    x.save(); x.translate(px, py); x.fillStyle = pal.accent; x.strokeStyle = "#fff"; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-5, -12, -14, -17, -14, -28); x.arc(0, -28, 14, Math.PI, 0); x.bezierCurveTo(14, -17, 5, -12, 0, 0); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = "#fff"; x.beginPath(); x.arc(0, -28, 5, 0, 7); x.fill(); x.restore(); }
  MINORS.forEach(m => { m.el.hidden = true; });
}
{ const pts = new Map(); let moved = 0, raf2 = 0; const redraw = () => { if (!raf2) raf2 = requestAnimationFrame(() => { raf2 = 0; place2D(); }); };
  const at = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const span = () => { const [a, c] = [...pts.values()]; return { d: Math.hypot(a[0] - c[0], a[1] - c[1]) || 1, x: (a[0] + c[0])/2, y: (a[1] + c[1])/2 }; };
  map2d.addEventListener("pointerdown", e => { if (!ready || e.button) return; if (!pts.size) moved = 0; pts.set(e.pointerId, at(e)); try{ map2d.setPointerCapture(e.pointerId); }catch(x){} });
  map2d.addEventListener("pointermove", e => { if (!pts.has(e.pointerId)) return; const p = at(e), q = pts.get(e.pointerId);
    if (pts.size === 1){ moved += Math.hypot(p[0] - q[0], p[1] - q[1]); pts.set(e.pointerId, p); if (moved > 5){ V2.moved = true; V2.x -= (p[0] - q[0])/V2.s; V2.y += (p[1] - q[1])/V2.s; redraw(); } return; }
    const A = span(); pts.set(e.pointerId, p); const Z = span(); moved = 99; V2.x -= (Z.x - A.x)/V2.s; V2.y += (Z.y - A.y)/V2.s; zoom2D(Z.d/A.d, Z.x, Z.y); });
  const up = e => { if (!pts.delete(e.pointerId) || e.type !== "pointerup" || pts.size || moved > 5) return; const [mx, my] = at(e);
    const near = LANDMARKS.filter(l => l.views.length).map(l => [Math.hypot(l.px - mx, l.py - my), l]).sort((m, n) => m[0] - n[0])[0]; if (near && near[0] < 24) openLandmark(near[1]); };
  map2d.addEventListener("pointerup", up); map2d.addEventListener("pointercancel", up);
  map2d.addEventListener("wheel", e => { if (!ready) return; e.preventDefault(); const [mx, my] = at(e); zoom2D(Math.exp(-Math.max(-120, Math.min(120, e.deltaY))*0.002), mx, my); }, { passive: false }); }
(tall.addEventListener ? tall.addEventListener("change", drawMap) : tall.addListener(drawMap));
if ("ResizeObserver" in window) new ResizeObserver(place2D).observe(stage); else addEventListener("resize", place2D);
document.addEventListener("bf:theme", drawMap);

/* ---------- sound: tiny synthesized UI sounds + quiet ambience. OFF by default, choice is remembered. ---------- */
const Sound = (() => {
  let on = !!store.get("bf-sound", false), ctx = null, out = null, amb = null;
  const btn = $("#soundBtn"), lbl = $("#soundLbl");
  function paint(){ if (!btn) return; btn.setAttribute("aria-pressed", on ? "true" : "false"); btn.setAttribute("aria-label", on ? "Sound is on. Turn sound off" : "Sound is off. Turn sound on"); lbl.textContent = on ? "Sound on" : "Sound off"; }
  function ensure(){
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.6; out.connect(ctx.destination); return true;
  }
  function noiseBuf(sec, brown){
    const b = ctx.createBuffer(1, ctx.sampleRate*sec, ctx.sampleRate), d = b.getChannelData(0); let last = 0;
    for (let i = 0; i < d.length; i++){ const w = Math.random()*2 - 1; if (brown){ last = (last + 0.02*w)/1.02; d[i] = last*3.5; } else d[i] = w; }
    return b;
  }
  function blip(f1, f2, dur, vol){
    if (!on || !ensure()) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  function whoosh(){
    if (!on || !ensure()) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf(0.7, false); f.type = "bandpass"; f.Q.value = 0.8; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1800, t + 0.35); f.frequency.exponentialRampToValueAtTime(500, t + 0.65);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    s.connect(f); f.connect(g); g.connect(out); s.start(t);
  }
  function ambience(){
    if (!ctx) return;
    if (!on){ if (amb){ try{ amb.g.gain.setTargetAtTime(0, ctx.currentTime, 0.2); const a = amb; setTimeout(() => { try{ a.s.stop(); }catch(e){} }, 900); }catch(e){} amb = null; } return; }
    if (amb) return;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = noiseBuf(4, true); s.loop = true; f.type = "lowpass"; f.frequency.value = 420;
    g.gain.value = 0; g.gain.setTargetAtTime(0.035, ctx.currentTime, 1.2);
    lfo.frequency.value = 0.07; lg.gain.value = 0.012; lfo.connect(lg); lg.connect(g.gain);
    s.connect(f); f.connect(g); g.connect(out); s.start(); lfo.start(); amb = {s, g};
  }
  function set(v){ on = v; store.set("bf-sound", on); paint(); if (on){ if (ensure()){ ambience(); blip(520, 780, 0.12, 0.05); } } else ambience(); }
  if (btn) btn.addEventListener("click", () => set(!on));
  paint();
  // A saved "on" can only start after a tap or key press (browser rule).
  if (on){ const kick = () => { removeEventListener("pointerdown", kick); removeEventListener("keydown", kick); if (on && ensure()) ambience(); }; addEventListener("pointerdown", kick); addEventListener("keydown", kick); }
  document.addEventListener("visibilitychange", () => { if (ctx) { if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); } });
  let lastTick = 0;
  return {
    on: () => on,
    tick(){ const n = performance.now(); if (n - lastTick < 70) return; lastTick = n; blip(1500, 1100, 0.035, 0.012); },
    click(){ blip(700, 520, 0.06, 0.03); },
    open(){ blip(440, 660, 0.14, 0.04); setTimeout(() => blip(660, 990, 0.16, 0.03), 90); },
    whoosh
  };
})();
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("#nav a,.btn,.small-btn,.seg button,.tabs button")) Sound.click(); });
document.addEventListener("bf:auth", e => { if (e.detail) Sound.open(); });

/* ---------- toast ---------- */
function toast(msg){ const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }

/* ---------- display mode: 3D campus or low-power flat 2D ---------- */
const MODE = window.BF_MODE || {pref:"auto", lite:false, why:""};
const zin = $("#campusIn"), zout = $("#campusOut");
const modeBtn = $("#modeBtn"), modeLbl = $("#modeLbl"), modeChip = $("#campusMode"), resetBtn = $("#campusReset"), help = $("#campusHelp");
let campus = null, loading = false, want3D = false;   // the map always opens in 2D; want3D is only true after someone taps "3D view"
function webglOK(){ try{ const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }catch(e){ return false; } }
function paintMode(){
  const lite = MODE.lite;
  root.setAttribute("data-mode", lite ? "lite" : "3d");
  modeBtn.setAttribute("aria-pressed", lite ? "true" : "false");
  modeBtn.setAttribute("aria-label", lite ? "Low-power mode is on. Turn it off" : "Low-power mode is off. Turn it on for less motion and no 3D");
  modeLbl.textContent = lite ? "Low power on" : "Low power";
  modeChip.textContent = campus ? "2D map" : want3D ? "Loading 3D…" : "3D view";
  modeChip.setAttribute("aria-label", campus ? "Switch to the flat 2D map" : "Switch to the 3D view");
  resetBtn.hidden = zin.hidden = zout.hidden = false;
  help.textContent = campus ? "Drag to move around, scroll to zoom where your mouse points, right-drag (or Shift-drag) to turn and tilt, arrow keys or WASD to move. Hover a labeled building for its status, click to fly there. Everything is also in the menu."
    : "Drag to move, scroll or pinch to zoom. Click a landmark to open that part of the site, or tap 3D view.";
}
/* A disposed WebGL canvas can't always be reused, so each 3D session gets a clean one. */
function freshCanvas(){ const c = $("#campus3d"), n = c.cloneNode(false); c.replaceWith(n); }
function to2D(){
  want3D = false;
  if (campus){ try{ campus.dispose(); }catch(e){} campus = null; freshCanvas(); }
  stage.dataset.state = "2d"; stage.classList.remove("flying","playing"); $("#intro").hidden = true;
  place2D(); paintMode();
}
function setLite(lite, auto){
  MODE.lite = lite;
  if (!auto){ MODE.pref = lite ? "lite" : "3d"; store.set("bf-mode", MODE.pref); if (!lite) store.set("bf-slow", false); }
  if (lite) to2D(); else paintMode();
}
modeBtn.addEventListener("click", () => setLite(!MODE.lite, false));
modeChip.addEventListener("click", () => { if (campus || want3D) to2D(); else { want3D = true; paintMode(); start3D(); } });
const rm = matchMedia("(prefers-reduced-motion: reduce)");
(rm.addEventListener ? rm.addEventListener.bind(rm, "change") : rm.addListener.bind(rm))(() => { if (rm.matches && MODE.pref !== "3d") setLite(true, true); });

async function start3D(){
  if (campus || loading || !want3D) return;
  if (!webglOK()){ want3D = false; paintMode(); toast("3D isn't available in this browser."); return; }
  loading = true;
  try{
    await MAP.load(); resolveLandmarks();
    const mod = await import("/js/westpoint3d.js?v=20261218x7");
    if (!want3D) { loading = false; return; }
    const made = await mod.create({
      stage, canvas: $("#campus3d"),
      map: MAP, dark: isDark, minor: MINORS,
      landmarks: LANDMARKS.map(l => ({id: l.id, x: l.x, y: l.y, h: l.h, bi: l.bi, sign: l.sign, mine: l.mine})),
      placeMinor: (i, x, y, vis) => { const el = MINORS[i].el; el.hidden = !vis; if (vis) el.style.transform = "translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px) translate(-50%,-50%)"; },
      onHover: id => setHot(id, true),
      onOpen: id => openLandmark(LANDMARKS.find(l => l.id === id)),
      place: (id, x, y, vis, off) => { const l = LANDMARKS.find(q => q.id === id); if (l) putLabel(l, x, y, off); },
      tip: (name, cx, cy) => { if (!name){ tipEl.hidden = true; return; } const r = stage.getBoundingClientRect(); tipEl.textContent = name; tipEl.hidden = false; tipEl.style.transform = "translate("+(cx - r.left + 14)+"px,"+(cy - r.top + 16)+"px)"; },
      watch: MODE.pref !== "3d",
      onSlow: () => { to2D(); toast("3D was running slowly, so I switched to the fast 2D map."); }
    });
    if (!want3D){ made.dispose(); freshCanvas(); loading = false; return; }   // they left the map while 3D was loading
    campus = made; stage.dataset.state = "3d";
    campus.setActive(BF.view === "map");
    if (picked) campus.goTo(picked);
    paintMode();
    if (!picked && !store.get("bf-intro", false) && BF.view === "map") playIntro();
  }catch(e){ console.warn("3D campus unavailable, staying on the 2D map.", e); campus = null; want3D = false; freshCanvas(); stage.dataset.state = "2d"; paintMode(); toast("3D couldn't load, so this is the 2D map."); }
  loading = false;
}
resetBtn.addEventListener("click", () => { if (campus) campus.flyHome(); else { V2.set = false; place2D(); } });
zin.addEventListener("click", () => { if (campus) campus.zoom(0.75); else zoom2D(1.4); });
zout.addEventListener("click", () => { if (campus) campus.zoom(1.33); else zoom2D(1/1.4); });

/* ---------- first-visit intro (3D only, under 6 seconds, skippable, never replays) ---------- */
let introEnd = null;
function playIntro(){
  store.set("bf-intro", true);
  const box = $("#intro"); box.hidden = false; stage.classList.add("playing");
  const end = () => { introEnd = null; box.hidden = true; stage.classList.remove("playing"); removeEventListener("keydown", key); stage.removeEventListener("pointerdown", skip); };
  const skip = () => { if (campus) campus.skip(); end(); };
  const key = e => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") skip(); };
  $("#introSkip").onclick = skip; addEventListener("keydown", key); stage.addEventListener("pointerdown", skip);
  introEnd = skip; Sound.whoosh();
  campus.playIntro(end);
}

/* ---------- Josh's House: lift off from the map, cross the river, drop through the clouds to the dream house (dreamhouse/app.js) ---------- */
let house = null;
function cloudPuff(){ const n = 320, c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"); let s = 9; const r = () => (s = (s*16807) % 2147483647)/2147483647; for (let i = 0; i < 60; i++){ const a = r()*6.28, q = Math.sqrt(r())*.28, R = (.07 + r()*.13)*n, X = n*(.5 + Math.cos(a)*q), Y = n*(.5 + Math.sin(a)*q*.62), g = x.createRadialGradient(X, Y, 0, X, Y, R), w = Y/n; g.addColorStop(0, `rgba(${Math.round(255 - w*40)},${Math.round(238 - w*62)},${Math.round(240 - w*36)},.34)`); g.addColorStop(1, "rgba(220,190,210,0)"); x.fillStyle = g; x.fillRect(0, 0, n, n); } return c.toDataURL(); }
// start downloading as soon as someone reaches for the sign
let warmed = false; function warmHouse(){ if (warmed) return; warmed = true; import("/dreamhouse/app.js?v=20261218x7").catch(() => {}); fetch("/dreamhouse/light.bin?v=20261218x7").catch(() => {}); }
async function openHouse(){
  if (house || stage.classList.contains("playing")) return;
  if (!webglOK()){ toast("The Compound needs 3D, and this browser can't show it."); return; }   // low-power mode still opens it (they asked), just without the map flight
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, wait = ms => new Promise(r => setTimeout(r, ms)), me = house = { gone: false };
  if (!document.querySelector("link[data-dh]")){ const c = document.createElement("link"); c.rel = "stylesheet"; c.href = "/dreamhouse/house.css?v=20261218x7"; c.dataset.dh = ""; document.head.appendChild(c); await Promise.race([new Promise(r => { c.onload = r; }), wait(1500)]); }
  const cloud = document.createElement("div"); cloud.className = "dh-cloud"; cloud.innerHTML = "<p>Almost there…</p>"; document.body.appendChild(cloud);
  if(!calm){
    const puff=cloudPuff();
    for(let i=0;i<8;i++){
      const p=document.createElement("i"), a=i*2.4;
      p.style.cssText="background-image:url("+puff+");--d:4.8s;--w:"+(-i*.6)+"s;--x:"+Math.round(Math.cos(a)*34)+"vw;--y:"+Math.round(Math.sin(a)*27)+"vh;--r:"+i*43+"deg";
      cloud.prepend(p);
    }
  }
  const back = focusEl => { if (me.gone) return; me.gone = true; house = null; removeEventListener("popstate", onPop); cloud.remove(); stage.classList.remove("flying"); document.documentElement.style.overflow = ""; if (me.undo) me.undo(); if (campus){ campus.setActive(BF.view === "map"); campus.flyHome(); } const b = focusEl && LANDMARKS.find(l => l.go === "house").el.querySelector(".lm-b"); if (b) b.focus({ preventScroll: true }); };
  const onPop = () => { const a = me.api; if (a) a.close(); else back(true); };
  history.pushState({ house: 1 }, ""); addEventListener("popstate", onPop);
  document.documentElement.style.overflow = "hidden"; stage.classList.add("flying"); Sound.whoosh();
  let openGate; const gate = new Promise(r => { openGate = r; });   // the heavy part of loading waits until the clouds cover the screen, so the map flight stays smooth
  const opened = import("/dreamhouse/app.js?v=20261218x7").then(m => me.gone ? null : m.open({ gate, soundOn: () => Sound.on(), onClose: () => { if (history.state && history.state.house) history.back(); back(true); } }));
  // 3D map: the camera lifts off and crosses the river. Flat map: push in toward the sign right away instead of waiting for 3D to start.
  const l = LANDMARKS.find(q => q.go === "house"), zoom2D = !campus && !calm;
  const flat = zoom2D && [...stage.querySelectorAll("canvas")].find(c => c.offsetWidth > 100 && c.width > 100);
  if (flat){ const r = stage.getBoundingClientRect(), f = flat.getBoundingClientRect(), b = l.el.querySelector(".lm-b").getBoundingClientRect(), box = document.createElement("div"), c = document.createElement("canvas"); c.width = flat.width; c.height = flat.height; c.getContext("2d").drawImage(flat, 0, 0); box.style.cssText = `position:fixed;z-index:398;overflow:hidden;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; c.style.cssText = `position:absolute;left:${f.left - r.left}px;top:${f.top - r.top}px;width:${f.width}px;height:${f.height}px;transform-origin:${b.left + b.width/2 - f.left}px ${b.top + b.height/2 - f.top}px;will-change:transform`; box.appendChild(c); document.body.appendChild(box);
    c.animate([{ transform: "scale(1)" }, { transform: "scale(6)" }], { duration: 800, easing: "cubic-bezier(.5,0,.9,.5)", fill: "forwards" }); me.undo = () => box.remove(); }
  const flown = campus && !calm ? new Promise(r => { campus.flyAway(870, r, l.at); setTimeout(r, 950); }) : wait(0);
  opened.catch(() => {});
  if (!calm) await wait(campus ? 475 : 340);
  cloud.classList.add("in"); await wait(calm ? 0 : 510); if(campus&&!me.gone)campus.setActive(false); openGate();
  const slow = setTimeout(() => cloud.classList.add("wait"), 4000);
  try{
    await flown; const api = await opened; clearTimeout(slow);
    if (!api || me.gone){ if (api) api.close(); return; }
    me.api = api; if (campus) campus.setActive(false); api.arrive(); if (me.undo) me.undo(); Sound.whoosh(); await Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))), wait(900)]); await wait(150); clearTimeout(slow); cloud.classList.remove("in", "wait"); cloud.classList.add("out"); setTimeout(() => cloud.remove(), 1100);   /* the first frames of the house (the slow ones) are drawn behind the white, then it fades */
  }catch(e){ clearTimeout(slow); console.warn("Dream house couldn't load.", e); if (history.state && history.state.house) history.back(); back(); toast("The dream house couldn't load. Try again in a minute."); }
}

/* ---------- opening a landmark ---------- */
function openLandmark(l, view){
  if (l && l.go === "house"){ openHouse(); return; }
  if (!l || !l.views.length) return; view = view || l.views[0];
  if (campus && BF.view === "map" && !stage.classList.contains("playing")){
    Sound.whoosh(); stage.classList.add("flying");
    campus.focus(l.id, () => { stage.classList.remove("flying"); location.hash = "#"+view; });
  } else location.hash = "#"+view;
}
/* If a locked section asks for the password and it is cancelled, pull the camera back out. */
const gate = $("#gate");
if (gate && "MutationObserver" in window) new MutationObserver(() => { if (gate.hidden && campus && BF.view === "map") campus.flyHome(); }).observe(gate, {attributes:true, attributeFilter:["hidden"]});

/* ---------- "Where is it?": search buildings, fields, monuments, nicknames and offices (campus/places.json). Works in 2D and 3D. ---------- */
const fIn = $("#findIn"), fList = $("#findList"), pCard = $("#placeCard");
let FIND = null, hits = [], sel = -1;
const norm = t => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
let findJob = null;
function loadFind(){
  return findJob || (findJob = Promise.all([MAP.load(), fetch("/campus/places.json?v=20261130b").then(r => { if (!r.ok) throw new Error("places"); return r.json(); })]).then(([D, P]) => {
    const list = [], seen = {}, add = (n, k, at, note, alias, src) => { const key = norm(n); if (!key || seen[key] || (P.hide || []).includes(n)) return; const p = MAP.locate(at); if (!p.x && !p.y) return;
      seen[key] = 1; list.push({ n, k, note: note || "", src: src || "", x: p.x, y: p.y, h: p.h || 0, bi: p.bi, keys: [key].concat((alias || []).map(norm)) }); };
    const al = n => (P.alias || {})[n];
    (P.mine || []).concat(P.places || []).forEach(q => add(q.n, q.k || "Place", q.at || {}, q.note, q.alias, q.src));
    D.buildings.forEach(b => { if (b.n) add(b.n, /Barracks/.test(b.n) ? "Barracks" : "Building", { b: b.n }, "", al(b.n)); });
    D.areas.forEach(a => { if (a.n) add(a.n, a.k === "parking" ? "Parking" : /^pitch|stadium/.test(a.k) ? "Field" : "Place", { a: a.n }, "", al(a.n)); });
    D.nodes.forEach(n => { if (n.n && !/^Hudson River/.test(n.n)) add(n.n, "Landmark", { n: n.n }, "", al(n.n)); });
    return (FIND = list);
  }).catch(e => { findJob = null; throw e; }));
}
function score(q, p){ let best = 0; const words = q.split(" ");
  p.keys.forEach((k, i) => { const v = k === q ? 100 : k.startsWith(q) ? 80 : (" " + k).includes(" " + q) ? 60 : words.every(w => (" " + k).includes(" " + w)) ? 45 : q.length > 2 && k.includes(q) ? 25 : 0; best = Math.max(best, v ? v - (i ? 5 : 0) : 0); });
  return best; }
function closeFind(){ fList.hidden = true; fIn.setAttribute("aria-expanded", "false"); fIn.removeAttribute("aria-activedescendant"); sel = -1; }
function mark(i){ sel = i; [...fList.children].forEach((li, j) => { const on = j === i; li.setAttribute("aria-selected", on ? "true" : "false"); if (on){ fIn.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); } }); }
function runFind(){
  const q = norm(fIn.value); if (!q || !FIND){ closeFind(); return; }
  hits = FIND.map(p => [score(q, p), p]).filter(r => r[0]).sort((a, b) => b[0] - a[0] || a[1].n.length - b[1].n.length).slice(0, 7).map(r => r[1]);
  fList.textContent = ""; fIn.removeAttribute("aria-activedescendant");
  if (!hits.length){ const li = document.createElement("li"); li.className = "none"; li.textContent = "Nothing found. Try a building name or nickname."; fList.append(li); }
  hits.forEach((p, i) => { const li = document.createElement("li"), b = document.createElement("b"), sm = document.createElement("small"); li.id = "find-" + i; li.setAttribute("role", "option");
    b.textContent = p.n; sm.textContent = p.note ? p.k + " · " + p.note : p.k; li.append(b, sm);
    li.addEventListener("pointerdown", e => e.preventDefault()); li.addEventListener("click", () => pick(p)); fList.append(li); });
  fList.hidden = false; fIn.setAttribute("aria-expanded", "true"); sel = -1; if (hits.length) mark(0);
}
function clearPick(){ picked = null; pCard.hidden = true; if (campus) campus.goTo(null); }
function pick(p){
  closeFind(); fIn.value = p.n; fIn.blur(); picked = p;
  pCard.textContent = ""; const x = document.createElement("button"), k = document.createElement("span"), b = document.createElement("b");
  x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "Close"); x.onclick = () => { clearPick(); fIn.value = ""; place2D(); };
  k.className = "eyebrow"; k.textContent = p.k; b.textContent = p.n; pCard.append(x, k, b);
  if (p.note){ const d = document.createElement("p"); d.textContent = p.note; pCard.append(d); }
  if (p.src){ const f = document.createElement("small"); f.textContent = "Source: " + p.src + ". Offices are moving during renovations, so check before you go."; pCard.append(f); }
  pCard.hidden = false;
  if (campus) campus.goTo(p); else { V2.set = true; V2.moved = true; V2.x = p.x; V2.y = p.y; V2.z = Math.max(V2.z, tall.matches ? 3.6 : 2.6); place2D(); }
}
const startFind = () => loadFind().then(runFind).catch(() => { fList.innerHTML = '<li class="none">Search couldn\'t load. Check your connection.</li>'; fList.hidden = false; });
fIn.addEventListener("focus", () => { if (fIn.value) fIn.select(); startFind(); });
fIn.addEventListener("input", () => { if (FIND) runFind(); else startFind(); });
fIn.addEventListener("blur", () => setTimeout(closeFind, 120));
fIn.addEventListener("keydown", e => {
  if (e.key === "Escape"){ if (!fList.hidden) closeFind(); else fIn.blur(); return; }
  if (fList.hidden || !hits.length) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); mark((sel + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length); }
  else if (e.key === "Enter"){ e.preventDefault(); pick(hits[Math.max(0, sel)]); }
});

/* ---------- Today (home page): date, clock and a button for every tab. Buttons come from the menu, so new tabs show up by themselves.
   Public info only. Locked tabs show a lock and never preview what's inside. ---------- */
const SKIP_TABS = ["home", "resume", "contact"], TAB_INFO = { football: "stadium", flights: "dock", place: "trophy" };
function buildTabs(){
  const box = $("#homeTabs"); if (!box) return; let g = null; box.textContent = "";
  const group = t => { g = document.createElement("div"); g.className = "tdy-group"; const h3 = document.createElement("h3"); h3.textContent = t; const d = document.createElement("div"); d.className = "tdy-row"; g.append(h3, d); box.append(g); };
  group("Everything");
  const spare = $('#nav a[data-v="games"] svg');   // menu items without their own icon use the games one
  [...$("#nav").children].forEach(n => {
    if (n.tagName !== "A" || SKIP_TABS.includes(n.dataset.v)) return;
    const a = document.createElement("a"); a.className = "tdy-tab"; a.href = n.getAttribute("href"); if (n.dataset.v) a.dataset.tab = n.dataset.v;
    const svg = n.querySelector("svg") || spare, w = document.createElement("span"), b = document.createElement("b"), sm = document.createElement("small");
    b.textContent = n.textContent.trim(); w.append(b, sm); if (svg) a.append(svg.cloneNode(true)); a.append(w); if (n.classList.contains("lk")) a.classList.add("tdy-lk");
    g.querySelector(".tdy-row").append(a);
  });
  box.querySelectorAll(".tdy-group").forEach(q => { if (!q.querySelector(".tdy-tab")) q.remove(); });
}
function paintToday(){
  const d = new Date(), hr = d.getHours(), set = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };
  set("#tdHello", hr < 5 ? "Late night" : hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening");
  set("#tdDate", d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }));
  set("#tdClock", String(hr).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"));
  const open = BF.unlocked(), wk = $(".tdy-week"); if (wk) wk.hidden = !/\d/.test($("#stWeek").textContent);
  document.querySelectorAll("#homeTabs .tdy-tab").forEach(a => { const v = a.dataset.tab, locked = a.classList.contains("tdy-lk") && !open, sm = a.querySelector("small");
    const t = locked ? "Locked" : v === "map" ? "Find anything on campus" : v === "daily" ? "3 new holes today" : TAB_INFO[v] ? chipFor(TAB_INFO[v]) : ""; a.classList.toggle("locked", locked); if (sm.textContent !== t) sm.textContent = t; sm.hidden = !t; });
}
buildTabs(); paintToday(); setInterval(paintToday, 5000);
document.addEventListener("bf:data", paintToday); document.addEventListener("bf:auth", paintToday);

/* ---------- lazy extras: KaTeX for Study, OR demos for Projects ---------- */
const once = {};
function loadScript(src){ return once[src] || (once[src] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); })); }
function loadKatex(){
  if (once.katex) return; once.katex = true;
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/vendor/katex/katex.min.css"; document.head.appendChild(l);
  loadScript("/vendor/katex/katex.min.js").then(() => { try{ BF.rerenderStudy && BF.rerenderStudy(); }catch(e){} }).catch(() => {});
}
function onView(v){
  if (v !== "map"){ if (introEnd) introEnd(); if (campus || want3D) to2D(); V2.set = false; clearPick(); $("#findIn").value = ""; closeFind(); }   // every visit to the map starts in 2D
  else {
    MAP.load().then(() => { resolveLandmarks(); drawMap(); paintChips(); }).catch(err => console.warn("Map data did not load.", err));
    let again = false; try{ again = sessionStorage.getItem("bf-3d-once") === "1"; sessionStorage.removeItem("bf-3d-once"); }catch(e){}
    if (again){ want3D = true; paintMode(); start3D(); }   // only after switching Style inside 3D, which reloads the page
  }
  if (v === "home") paintToday();
  if (v === "study" || v === "courses") loadKatex();
  if (v === "projects") loadScript("/js/demos.js?v=20261201").catch(() => { const m = $("#demoMount"); if (m) m.innerHTML = '<p class="fine">The demos could not load. Check your connection and reload.</p>'; });
}
document.addEventListener("bf:view", e => onView(e.detail));
document.addEventListener("bf:auth", e => { if (e.detail) loadKatex(); });
document.addEventListener("bf:theme", () => { if (campus) campus.retheme(); });

paintMode();
if (BF.view) onView(BF.view);
{ const mm = $("#mapMenu"); if (mm) mm.addEventListener("click", () => document.body.classList.add("nav-open")); }   // phones: open the menu from the map
window.BFShell = { sound: Sound, mode: MODE };
})();
