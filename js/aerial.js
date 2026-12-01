/* Real aerial photos on the 3D map's ground and roofs.
   Winter + spring: New York State, spring 2025, leaves off, about 1 ft. Read live from the state's free public map service
     (nothing is copied onto this site; the visitor's own browser may keep its copy so the next visit is fast).
   Summer + fall: USDA NAIP, September 2019, public domain, stored in /campus/aerial (made by campus/src/aerial_summer.py).
   A small summer photo shows first and is recolored to match the season, so the ground is never blank.
   If the state's service is slow or down, the stored photos stay. If everything fails, the painted map stays. */
import * as THREE from "/vendor/three.module.min.js";

const KY = 110574, R = 6378137, RAD = Math.PI/180, V = "?v=20261201a", CACHE = "bf-aerial-1";
const NYS = "https://orthos.its.ny.gov/arcgis/rest/services/wms/2025/MapServer/export?";
const OFF = [-0.5, -0.5];   // measured: where the 2025 photo sits compared with our map (m)
const CREDIT = { ny: "Aerial: NYS ITS Geospatial Services, 2025", naip: "Aerial: USDA NAIP, 2019" };
const CORE = [-150, 350, 850, 1350], WEST = [-800, -300, -100, 500];   // sharper patches: central campus; Michie and Lusk (x0, y0, x1, y1 in meters)
const CELL = 300, SPAN = 600, NEAR = 42;   // zoomed in anywhere else: one more sharp patch, 600 m wide, that follows the view in 300 m steps

export function aerialGround(o){
  const { mat, renderer, bounds: B, lat0, lon0, phone, redraw, stage } = o, W = B.x1 - B.x0, H = B.y1 - B.y0, KX = 111320*Math.cos(lat0*RAD);
  const saver = !!(navigator.connection && navigator.connection.saveData), blank = new THREE.DataTexture(new Uint8Array([90, 100, 70, 255]), 1, 1); blank.needsUpdate = true;
  const rect = r => new THREE.Vector4((r[0] - B.x0)/W, (r[1] - B.y0)/H, (r[2] - B.x0)/W, (r[3] - B.y0)/H);
  const U = { aAll: { value: blank }, aCore: { value: blank }, aWest: { value: blank }, aSpot: { value: blank }, aSpotOn: { value: 0 }, aRS: { value: new THREE.Vector4(0, 0, 1, 1) }, aOn: { value: 0 }, aHas: { value: new THREE.Vector2(0, 0) }, aRC: { value: rect(CORE) }, aRW: { value: rect(WEST) },
    aLook: { value: new THREE.Vector3(0, 0, 0) } };   // aLook: x = turn leaves brown (winter), y = fall colors, z = fresh green (spring)
  U.aNy = { value: 0 };   // 1 = the 2025 photo is showing, 0 = 2019: roofs lean differently in each
  const GLSL = `#include <common>
uniform sampler2D aAll, aCore, aWest, aSpot; uniform float aOn, aSpotOn; uniform vec4 aRS; uniform vec2 aHas; uniform vec4 aRC, aRW; uniform vec3 aLook;
float inRect(vec2 p, vec4 r){ vec2 q = (p - r.xy)/(r.zw - r.xy), e = smoothstep(vec2(0.0), vec2(0.06), q)*(1.0 - smoothstep(vec2(0.94), vec2(1.0), q)); return e.x*e.y; }
float lumOf(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 season(vec3 c, vec2 p){
  float L = lumOf(c), green = smoothstep(0.02, 0.2, (c.g - max(c.r, c.b))/(L + 0.004)), canopy = green*(1.0 - smoothstep(0.075, 0.15, L));
  float n = fract(sin(dot(floor(p*vec2(420.0, 460.0)), vec2(12.9898, 78.233)))*43758.5453);
  c = mix(c, vec3(1.25, 0.98, 0.78)*(L*1.15 + 0.02), canopy*aLook.x);
  c = mix(c, vec3(L)*vec3(1.1, 1.05, 0.8), (green - canopy)*aLook.x*0.45);
  c = mix(c, mix(vec3(2.1, 0.75, 0.22), vec3(1.9, 1.25, 0.25), n)*(L*1.1 + 0.01), canopy*aLook.y*0.72);
  c *= mix(vec3(1.0), vec3(0.95, 1.1, 0.88), aLook.z);
  float sh = 1.0 - smoothstep(0.012, 0.075, L);   // the photo has its own shadows baked in: soften them so they don't fight the map's sun
  return c*(1.0 + sh*vec3(0.95, 0.8, 0.62)) + sh*0.006; }
vec3 photoAt(vec2 p){ vec3 ph = texture2D(aAll, p).rgb, pc = texture2D(aCore, (p - aRC.xy)/(aRC.zw - aRC.xy)).rgb, pw = texture2D(aWest, (p - aRW.xy)/(aRW.zw - aRW.xy)).rgb, ps = texture2D(aSpot, (p - aRS.xy)/(aRS.zw - aRS.xy)).rgb;
  ph = mix(ph, ps, inRect(p, aRS)*aSpotOn); ph = mix(ph, pw, inRect(p, aRW)*aHas.y); return mix(ph, pc, inRect(p, aRC)*aHas.x); }`;
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", GLSL)
      .replace("#include <map_fragment>", `#include <map_fragment>
  diffuseColor.rgb = mix(diffuseColor.rgb, season(photoAt(vMapUv), vMapUv), aOn);`); };
  mat.needsUpdate = true;
  /* Roofs: the same photos, read from where each roof point really appears. aLean (m east, north) undoes the lean: xy = 2025 photo, zw = 2019.
     No season recoloring here: green copper and turf roofs stay green. k = world units per meter. */
  function roof(m, k){ m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { aBox: { value: new THREE.Vector4(B.x0, B.y0, W, H) } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aLean; uniform float aNy; uniform vec4 aBox; varying vec2 vRoof; varying float vUse;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoof = (vec2(position.x, -position.z)/" + k.toFixed(6) + " + mix(aLean.zw, aLean.xy, aNy) - aBox.xy)/aBox.zw; vUse = aNy > 0.5 || aLean.z < 1e5 ? 1.0 : 0.0;");   // newer buildings aren't in the 2019 photo
    s.fragmentShader = s.fragmentShader.replace("#include <common>", GLSL + "\nvarying vec2 vRoof; varying float vUse;")
      .replace("#include <color_fragment>", `#include <color_fragment>
{ vec3 c = photoAt(vRoof); float sh = 1.0 - smoothstep(0.008, 0.05, lumOf(c));   // lift dark photo shadows a little
  diffuseColor.rgb = mix(diffuseColor.rgb, (c*(1.0 + sh*vec3(0.7, 0.6, 0.5)) + sh*0.004)*diffuse, aOn*step(0.99, vUse)); }`); }; m.needsUpdate = true; }

  const merc = (x, y) => [R*(lon0 + x/KX)*RAD, R*Math.log(Math.tan(Math.PI/4 + (lat0 + y/KY)*RAD/2))];
  // Web mercator, and a picture shape that matches the area: otherwise the server quietly draws a bigger area than we ask for
  function nysUrl(r, w){ const a = merc(r[0] + OFF[0], r[1] + OFF[1]), b = merc(r[2] + OFF[0], r[3] + OFF[1]);
    return NYS + "bbox=" + [...a, ...b].map(v => v.toFixed(3)).join(",") + "&bboxSR=3857&imageSR=3857&size=" + w + "," + Math.round(w*(b[1] - a[1])/(b[0] - a[0])) + "&format=jpg&f=image"; }
  let dead = false; const made = [], aborts = new Set();
  async function photo(url, live){
    let res = null, store = null;
    if (live) try{ store = await caches.open(CACHE); res = await store.match(url); }catch(e){}
    if (!res){ const ac = new AbortController(), t = setTimeout(() => ac.abort(), 45000); aborts.add(ac);
      try{ res = await fetch(url, { signal: ac.signal, credentials: "omit", referrerPolicy: live ? "no-referrer" : undefined });
        if (!res.ok || !/^image\//.test(res.headers.get("content-type") || "")) throw new Error("photo " + res.status);   // the service reports some errors as a normal text page
        const body = await res.blob(); if (store) store.put(url, new Response(body, { headers: { "content-type": body.type } })).catch(() => {}); res = new Response(body); }
      finally{ clearTimeout(t); aborts.delete(ac); } }
    const src = URL.createObjectURL(await res.blob()), img = new Image(); img.src = src;
    try{ await img.decode(); } finally{ URL.revokeObjectURL(src); }
    if (dead) throw new Error("closed");
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(phone ? 4 : 16, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; made.push(t); return t; }
  const once = f => { let p = null; return () => p || (p = f().catch(e => { p = null; throw e; })); };   // a failed photo can be tried again later
  const max = renderer.capabilities.maxTextureSize, sz = (big, small) => Math.min(max, phone ? small : big);
  const L = {
    small: once(() => photo("/campus/aerial/summer-s.webp" + V)), sumAll: once(() => photo("/campus/aerial/summer.webp" + V)), sumCore: once(() => photo("/campus/aerial/summer-core.webp" + V)),
    nyAll: once(() => photo(nysUrl([B.x0, B.y0, B.x1, B.y1], sz(3600, 1650)), true)), nyCore: once(() => photo(nysUrl(CORE, sz(3300, 2048)), true)), nyWest: once(() => photo(nysUrl(WEST, sz(2048, 1024)), true)) };

  const credit = document.createElement("div"); credit.className = "tiles-credit aerial-credit"; credit.hidden = true; stage.appendChild(credit);
  let run = 0, season = "", raf = 0, hidden = false, kind = "", spotKey = "";
  function show(k){ kind = k; U.aNy.value = k === "ny" ? 1 : 0; credit.textContent = CREDIT[k] || ""; credit.hidden = hidden || !k; }
  function fadeIn(){ if (U.aOn.value >= 1 || raf) return; const t0 = performance.now(), f = now => { raf = 0; if (dead) return; U.aOn.value = Math.min(1, Math.max(0, (now - t0)/700)); redraw(); if (U.aOn.value < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }
  const look = (x, y, z) => U.aLook.value.set(x, y, z);
  function put(slot, t, k){ if (slot === "all"){ U.aAll.value = t; U.aHas.value.set(0, 0); U.aSpotOn.value = 0; spotKey = ""; show(k); fadeIn(); } else if (slot === "core"){ U.aCore.value = t; U.aHas.value.x = 1; } else { U.aWest.value = t; U.aHas.value.y = 1; } redraw(); }
  async function set(se){
    if (dead || se === season) return; season = se; const me = ++run, ok = () => !dead && me === run, cold = se === "winter" || se === "spring";
    const naipLook = () => look(se === "winter" ? 1 : se === "spring" ? 0.25 : 0, se === "fall" ? 1 : 0, 0);
    const step = async (slot, job, k) => { try{ const t = await job(); if (!ok()) return false; if (slot === "all"){ if (k === "ny") look(0, 0, se === "spring" ? 1 : 0); else naipLook(); } put(slot, t, k); return true; }catch(e){ return false; } };
    const summer = async () => { if (await step("all", L.sumAll, "naip")) await step("core", L.sumCore, "naip"); };
    // the small photo is only the first look: never let it replace a sharp one that arrived sooner
    let sharp = false; const quick = L.small().then(t => { if (ok() && !sharp){ naipLook(); put("all", t, "naip"); } }).catch(() => {});
    if (saver) return quick;
    if (!cold){ await quick; if (phone) await step("core", L.sumCore, "naip"); else await summer(); return; }
    const t = await L.nyAll().catch(() => null); if (!ok()) return;
    if (!t){ await quick; if (phone) await step("core", L.sumCore, "naip"); else await summer(); return; }   // state service down: stay on the stored photos
    sharp = true; look(0, 0, se === "spring" ? 1 : 0); put("all", t, "ny");
    await step("core", L.nyCore, "ny"); await step("west", L.nyWest, "ny");
  }
  /* sharp patch under the camera (2025 photo only). Waits until the view settles, so moving around doesn't flood the state's server */
  const spots = new Map(); let timer = 0, want = "";
  const inside = (x, y, r) => x > r[0] + 60 && x < r[2] - 60 && y > r[1] + 60 && y < r[3] - 60;
  function focus(x, y, dist){
    if (dead || saver || kind !== "ny" || dist > NEAR || (U.aHas.value.x && inside(x, y, CORE)) || (U.aHas.value.y && inside(x, y, WEST))){ clearTimeout(timer); timer = 0; want = ""; return; }
    const i = Math.round((x - B.x0)/CELL), j = Math.round((y - B.y0)/CELL), k = i + "," + j; if (k === spotKey || k === want) return;
    want = k; clearTimeout(timer); timer = setTimeout(async () => { timer = 0;
      const cx = B.x0 + i*CELL, cy = B.y0 + j*CELL, r = [cx - SPAN/2, cy - SPAN/2, cx + SPAN/2, cy + SPAN/2], me = run;
      try{ let t = spots.get(k); if (!t){ t = await photo(nysUrl(r, sz(2048, 1280)), true); if (dead) return; }
        spots.delete(k); spots.set(k, t);
        if (me === run && kind === "ny" && want === k){ U.aSpot.value = t; U.aRS.value.copy(rect(r)); U.aSpotOn.value = 1; spotKey = k; redraw(); }
        while (spots.size > (phone ? 2 : 4)){ const old = [...spots.keys()].find(q => q !== spotKey); if (!old) break; const ot = spots.get(old); spots.delete(old); ot.dispose(); made.splice(made.indexOf(ot), 1); }
      }catch(e){} if (want === k) want = ""; }, 650); }
  return { set, focus, roof, uniforms: U, state: () => ({ season, kind, on: U.aOn.value, core: U.aHas.value.x, west: U.aHas.value.y, spot: spotKey }),
    hide(on){ hidden = on; show(kind); },
    dispose(){ dead = true; clearTimeout(timer); aborts.forEach(a => a.abort()); if (raf) cancelAnimationFrame(raf); made.forEach(t => t.dispose()); blank.dispose(); credit.remove(); } };
}
