/* 3D West Point (Three.js, vendored in /vendor). Loaded in the background by js/shell.js when the device can handle it.
   Built from real data in /campus/westpoint.json: true building footprints raised to height on the real terrain,
   with the painted map (roads, fields, the Plain) draped over the hills. Draws a frame only when something changes. */
import * as THREE from "/vendor/three.module.min.js";
import { aerialGround } from "/js/aerial.js?v=20261201f";

export async function create(o){
  const { stage, canvas, map } = o, D = map.data, BB = map.bounds;
  const S = 0.05, VE = 1.0;
  const NEON = (() => { const q = location.search; if (/style=real/.test(q)) return false; if (/style=neon/.test(q)) return true; try{ return localStorage.getItem("bf-style") === "neon"; }catch(x){ return false; } })();
  const PHONE = matchMedia("(pointer: coarse)").matches;                                   // world units per meter, vertical stretch
  const gy = (x, y) => Math.max(map.topAt ? map.topAt(x, y) : map.heightAt(x, y), 0.2)*S*VE; // height you'd stand on, in world units (bridge decks count)
  const V = (x, y, h) => new THREE.Vector3(x*S, gy(x, y) + (h || 0)*S, -y*S);
  const dark = () => o.dark();

  // real roof shapes from LiDAR (campus/src/lidar_roofs.py). If this fails to load, every building keeps its simple roof. Neon always keeps the simple ones
  const RF = NEON ? {} : await fetch("/campus/roofs.json?v=20261201c").then(r => r.ok ? r.json() : {}).catch(() => ({}));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;   // filmic color: richer greens, softer highlights
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.08, 2000);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x333333, 1), sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 90, bottom: -90, near: 1, far: 420 });
  sun.position.set(90, 120, 60); scene.add(hemi, sun);
  const disposables = [];
  const keep = x => { disposables.push(x); return x; };

  /* ---------- terrain with the painted map on it ---------- */
  const e = D.elev, tcv = document.createElement("canvas");
  const tex = keep(new THREE.CanvasTexture(tcv)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  let aerial = null;   // real aerial photos (js/aerial.js)
  function paintGround(){ map.paint(tcv, { pxPerM: 0.85, dark: NEON, footprintOnly: true });
    if (NEON){ const x = tcv.getContext("2d"), k = tcv.width/(BB.x1 - BB.x0), X = v => (v - BB.x0)*k, Y = v => (BB.y1 - v)*k;
      x.fillStyle = "rgba(8,6,24,.78)"; x.fillRect(0, 0, tcv.width, tcv.height);
      x.strokeStyle = "rgba(140,90,255,.16)"; x.lineWidth = 1; for (let g = Math.ceil(BB.x0/50)*50; g < BB.x1; g += 50){ x.beginPath(); x.moveTo(X(g), 0); x.lineTo(X(g), tcv.height); x.stroke(); } for (let g = Math.ceil(BB.y0/50)*50; g < BB.y1; g += 50){ x.beginPath(); x.moveTo(0, Y(g)); x.lineTo(tcv.width, Y(g)); x.stroke(); }
      const line = (r, col, wd) => { x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); for (let i = 0; i < r.p.length; i += 2) i ? x.lineTo(X(r.p[i]), Y(r.p[i + 1])) : x.moveTo(X(r.p[0]), Y(r.p[1])); x.stroke(); };
      x.lineCap = "round"; D.roads.forEach(r => line(r, r.c <= 1 ? "rgba(45,226,255,.12)" : r.c === 2 ? "rgba(45,226,255,.08)" : "rgba(255,60,172,.08)", r.c <= 1 ? 7*k + 4 : 3*k + 2));
      D.roads.forEach(r => line(r, r.c <= 1 ? "#4aa9bd" : r.c === 2 ? "#3a8496" : "#9a4f86", r.c <= 1 ? 1.6 : 1));
      D.areas.forEach(a => { if (!/pitch|plain|stadium/.test(a.k)) return; x.strokeStyle = "rgba(255,225,77,.55)"; x.lineWidth = 1.2; x.beginPath(); for (let i = 0; i < a.p.length; i += 2) i ? x.lineTo(X(a.p[i]), Y(a.p[i + 1])) : x.moveTo(X(a.p[0]), Y(a.p[1])); x.closePath(); x.stroke(); }); }
    tex.needsUpdate = true; }
  { const pos = [], uv = [], idx = [];
    const F = !NEON && D.fine, inF = (x, y) => F && x > F.x0 + 0.5 && x < F.x0 + (F.cols - 1)*F.step - 0.5 && y > F.y0 + 0.5 && y < F.y0 + (F.rows - 1)*F.step - 0.5;   // the detailed patch replaces the 10 m ground there
    for (let j = 0; j < e.rows; j++) for (let i = 0; i < e.cols; i++){ const h = inF(e.x0 + i*e.step, e.y0 + j*e.step) ? -25 : e.h[j*e.cols + i]; pos.push((e.x0 + i*e.step)*S, (h < 0.4 ? -4 : h)*S*VE, -(e.y0 + j*e.step)*S); uv.push(i/(e.cols - 1), j/(e.rows - 1)); }
    for (let j = 0; j < e.rows - 1; j++) for (let i = 0; i < e.cols - 1; i++){ const a = j*e.cols + i, b = a + 1, c = a + e.cols, d = c + 1; idx.push(a, b, d, a, d, c); }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const gm = keep(new THREE.MeshStandardMaterial({ map: tex, roughness: 1, side: THREE.DoubleSide })), m = new THREE.Mesh(g, gm); m.receiveShadow = true; scene.add(m);
    if (F){ const P2 = [], U2 = [], I2 = [], c = F.cols, sk = PHONE ? 2 : 1, cc = Math.floor((c - 1)/sk) + 1, rr = Math.floor((F.rows - 1)/sk) + 1, X1 = e.x0 + (e.cols - 1)*e.step, Y1 = e.y0 + (e.rows - 1)*e.step;
      for (let j = 0; j < rr; j++) for (let i = 0; i < cc; i++){ const x = F.x0 + i*sk*F.step, y = F.y0 + j*sk*F.step; P2.push(x*S, F.g[j*sk*c + i*sk]/10*S*VE, -y*S); U2.push((x - e.x0)/(X1 - e.x0), (y - e.y0)/(Y1 - e.y0)); }
      for (let j = 0; j < rr - 1; j++) for (let i = 0; i < cc - 1; i++){ const a = j*cc + i; I2.push(a, a + 1, a + cc + 1, a, a + cc + 1, a + cc); }
      const g2 = keep(new THREE.BufferGeometry()); g2.setAttribute("position", new THREE.Float32BufferAttribute(P2, 3)); g2.setAttribute("uv", new THREE.Float32BufferAttribute(U2, 2)); g2.setIndex(I2); g2.computeVertexNormals();
      const pm = new THREE.Mesh(g2, gm); pm.receiveShadow = true; pm.userData.keep = true; scene.add(pm); }
    if (!NEON) aerial = aerialGround({ mat: gm, renderer, bounds: BB, lat0: D.lat0, lon0: D.lon0, phone: PHONE, stage, redraw: () => invalidate() }); }
  const w = BB.x1 - BB.x0, hgt = BB.y1 - BB.y0, cx = (BB.x0 + BB.x1)/2*S, cz = -(BB.y0 + BB.y1)/2*S;
  const rip = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), im = g.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++){ const a = Math.sin(x*0.29 + Math.sin(y*0.17)*2) + Math.sin(y*0.23 + Math.sin(x*0.11)*3), b = Math.cos(x*0.21 - y*0.13) + Math.sin(y*0.31), q = (y*128 + x)*4;
      im.data[q] = 128 + a*30; im.data[q + 1] = 128 + b*30; im.data[q + 2] = 255; im.data[q + 3] = 255; } g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return keep(t); })();
  const waterMat = keep(new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.25, normalMap: rip, normalScale: new THREE.Vector2(0.6, 0.6) }));   // ripples drift (see frame)
  { const wp2 = [], wu2 = [];   // water only over the real river cells (not one big sheet), so it never shows up on low land
    for (let j = 0; j < e.rows - 1; j++) for (let i = 0; i < e.cols - 1; i++){ const k = j*e.cols + i; if (!(e.h[k] < 0 || e.h[k + 1] < 0 || e.h[k + e.cols] < 0 || e.h[k + e.cols + 1] < 0)) continue;
      const x0 = (e.x0 + i*e.step)*S, x1 = x0 + e.step*S, z0 = -(e.y0 + j*e.step)*S, z1 = z0 - e.step*S, y = 0.8*S;
      wp2.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1); wu2.push(i/60, j/60, (i + 1)/60, j/60, (i + 1)/60, (j + 1)/60, i/60, j/60, (i + 1)/60, (j + 1)/60, i/60, (j + 1)/60); }
    const wg = keep(new THREE.BufferGeometry()); wg.setAttribute("position", new THREE.Float32BufferAttribute(wp2, 3)); wg.setAttribute("uv", new THREE.Float32BufferAttribute(wu2, 2)); wg.computeVertexNormals();
    const m = new THREE.Mesh(wg, waterMat); m.receiveShadow = true; m.userData.keep = true; scene.add(m);
    D.areas.forEach(a => { if (a.k !== "water") return; const P = map.pts(a.p), sh = new THREE.Shape(P.map(p => new THREE.Vector2(p[0]*S, p[1]*S))), pm = new THREE.Mesh(keep(new THREE.ShapeGeometry(sh)), waterMat);   // ponds and reservoirs
      pm.rotation.x = -Math.PI/2; pm.position.y = Math.min(...P.map(p => gy(p[0], p[1]))) + 0.6*S; pm.userData.keep = true; scene.add(pm); }); }
  const slabMat = keep(new THREE.MeshStandardMaterial({ roughness: 1 }));
  { const m = new THREE.Mesh(keep(new THREE.BoxGeometry(w*S + 1.2, 3, hgt*S + 1.2)), slabMat); m.position.set(cx, -1.5 - 4*S*VE, cz); scene.add(m); }

  /* ---------- buildings: real footprints -> walls with windows + roofs ---------- */
  const wallTex = document.createElement("canvas"), glowTex = document.createElement("canvas"); wallTex.width = wallTex.height = glowTex.width = glowTex.height = 256;
  { const a = wallTex.getContext("2d"), b = glowTex.getContext("2d"); a.fillStyle = "#fff"; a.fillRect(0, 0, 256, 256); b.fillStyle = "#000"; b.fillRect(0, 0, 256, 256); let s = 5;
    const rnd = () => (s = (s*9301 + 49297) % 233280)/233280;
    for (let y = 0; y < 256; y += 8) for (let x = -((y/8) % 2)*11; x < 256; x += 22){ const v = 228 + Math.round(rnd()*27); a.fillStyle = "rgb(" + v + "," + v + "," + (v - 4) + ")"; a.fillRect(x + 1, y + 1, 20, 6); }   // granite courses
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++){ const x = i*64 + 25, y = j*64 + 12;   // narrow, tall windows with a pointed head
      a.fillStyle = "#2f3640"; a.fillRect(x, y + 4, 14, 38);
      a.fillStyle = "#8c939b"; a.fillRect(x + 6, y + 6, 2, 36); a.fillRect(x - 2, y + 42, 18, 3);
      if (rnd() < 0.4){ b.fillStyle = NEON ? ["#ff3cac", "#2de2ff", "#b388ff", "#ffe14d", "#2de2ff"][Math.floor(rnd()*5)] : rnd() < 0.8 ? "#ffd89a" : "#cfe4ff"; b.fillRect(x, y + 6, 14, 36); } } }
  const wT = keep(new THREE.CanvasTexture(wallTex)), gT = keep(new THREE.CanvasTexture(glowTex));
  [wT, gT].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }); wT.colorSpace = THREE.SRGBColorSpace; gT.colorSpace = THREE.SRGBColorSpace;
  const houseTex = document.createElement("canvas"), houseGlow = document.createElement("canvas"); houseTex.width = houseTex.height = houseGlow.width = houseGlow.height = 256;
  { const a = houseTex.getContext("2d"), b = houseGlow.getContext("2d"); a.fillStyle = "#f4f2ec"; a.fillRect(0, 0, 256, 256); b.fillStyle = "#000"; b.fillRect(0, 0, 256, 256); let s = 9;
    const rnd = () => (s = (s*9301 + 49297) % 233280)/233280;
    for (let y = 0; y < 256; y += 6){ a.fillStyle = "rgba(0,0,0,0.10)"; a.fillRect(0, y + 5, 256, 1); a.fillStyle = "rgba(255,255,255,0.35)"; a.fillRect(0, y, 256, 1); }   // clapboard lines
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++){ const x = i*128 + 46, y = j*64 + 16;   // 2 windows per 11 m bay, one row per floor
      a.fillStyle = "#3a3f46"; a.fillRect(x - 9, y - 1, 6, 32); a.fillRect(x + 39, y - 1, 6, 32);   // shutters
      a.fillStyle = "#fbfbf8"; a.fillRect(x - 3, y - 3, 42, 36); a.fillStyle = "#33404c"; a.fillRect(x, y, 36, 30);
      a.fillStyle = "#e9ecef"; a.fillRect(x + 17, y, 2, 30); a.fillRect(x, y + 14, 36, 2);
      if (rnd() < 0.45){ b.fillStyle = rnd() < 0.85 ? "#ffd08a" : "#cfe4ff"; b.fillRect(x, y, 36, 30); } } }
  const hT = keep(new THREE.CanvasTexture(houseTex)), hgT = keep(new THREE.CanvasTexture(houseGlow));
  [hT, hgT].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; });
  const wallMat = keep(new THREE.MeshStandardMaterial({ map: wT, emissiveMap: gT, emissive: 0xffffff, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
  const roofMat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  const houseMat = keep(new THREE.MeshStandardMaterial({ map: hT, emissiveMap: hgT, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  /* Landmark walls, drawn from public photos (Wikimedia Commons): each has its own stone and windows instead of the barracks pattern.
     One picture = 4 bays (5.5 m each) x 4 floors (4.2 m each), the same layout as the other walls, so window rows line up the same way.
     chapel: Cadet Chapel. Dark rough granite, tall pointed windows with stone tracery over small square ones, light dressed-stone trim.
     gothic: Thayer, Taylor and Washington Halls. Lighter rock-faced granite, limestone trim, stone piers between bays, three-light windows,
     pointed leaded windows on the lowest row. At night, the windows glow warm like the other buildings. */
  const WALL_STYLE = { "Cadet Chapel": "chapel", "Thayer Hall": "gothic", "Taylor Hall": "gothic", "Washington Hall": "gothic" };
  // barracks: gray granite, one tall window per bay in a light stone surround, stone piers between bays. Windows sit exactly where the shared
  // pattern had them (bay center, 1.9 m up each floor), so the party windows still land on a real window
  D.buildings.forEach(b => { if (b.k === "barracks" && b.n) WALL_STYLE[b.n] = "barracks"; }); WALL_STYLE["Pershing Barracks"] = "pershing";
  function facade(kind){ const N = PHONE ? 512 : 1024, k = N/1024, a = document.createElement("canvas"), g = document.createElement("canvas"); a.width = a.height = g.width = g.height = N;
    const x = a.getContext("2d"), y = g.getContext("2d"); x.scale(k, k); y.scale(k, k); y.fillStyle = "#000"; y.fillRect(0, 0, 1024, 1024); let sd = kind === "chapel" ? 17 : 29; const r = () => (sd = (sd*16807) % 2147483647)/2147483647;
    if (kind === "barracks" || kind === "pershing") return barracksFacade(N, k, a, g, x, y, kind);
    const dark = kind === "chapel", base = dark ? 98 : 134, spread = dark ? 34 : 30, trim = dark ? "#b9b6ad" : "#d6d1c4", glass = "#26303a", mort = dark ? "#8d8b84" : "#b4b1a8";
    x.fillStyle = mort; x.fillRect(0, 0, 1024, 1024);
    for (let yy = 0; yy < 1024;){ const h = 14 + r()*16; for (let xx = -r()*40; xx < 1024;){ const w = (dark ? 22 : 30) + r()*(dark ? 34 : 46), v = base + (r() - 0.5)*spread, t = r()*6;   // random rough blocks with light joints
        const gr = x.createLinearGradient(0, yy, 0, yy + h); gr.addColorStop(0, `rgb(${v + 10},${v + 10},${v + 7 - t})`); gr.addColorStop(1, `rgb(${v - 12},${v - 12},${v - 14 - t})`); x.fillStyle = gr; x.fillRect(xx + 1.5, yy + 1.5, w - 3, h - 3); xx += w; } yy += h; }
    const frame = (X, Y, W, H) => { x.fillStyle = trim; x.fillRect(X - 9, Y - 9, W + 18, H + 18); x.fillStyle = "#a9a59c"; x.fillRect(X - 13, Y + H + 7, W + 26, 7); };   // dressed stone surround + sill
    const lancet = (X, Y, W, H, lights, col) => { x.fillStyle = trim; x.beginPath(); x.moveTo(X - 10, Y + H + 8); x.lineTo(X - 10, Y + W*0.5); x.quadraticCurveTo(X + W/2, Y - W*0.55, X + W + 10, Y + W*0.5); x.lineTo(X + W + 10, Y + H + 8); x.fill();
      x.fillStyle = glass; x.beginPath(); x.moveTo(X, Y + H); x.lineTo(X, Y + W*0.55); x.quadraticCurveTo(X + W/2, Y - W*0.38, X + W, Y + W*0.55); x.lineTo(X + W, Y + H); x.fill();
      x.strokeStyle = trim; x.lineWidth = 4; for (let i = 1; i < lights; i++){ const xi = X + W*i/lights; x.beginPath(); x.moveTo(xi, Y + H); x.lineTo(xi, Y + W*0.35); x.stroke(); }   // stone mullions
      x.beginPath(); x.arc(X + W/2, Y + W*0.32, W*0.17, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(X, Y + H*0.55); x.lineTo(X + W, Y + H*0.55); x.stroke();   // round tracery in the head, a transom
      if (col && r() < 0.5){ y.fillStyle = "#ffd89a"; y.fillRect(X + 3, Y + W*0.55, W - 6, H - W*0.55 - 3); } };   // lit from inside: the same warm light as the other buildings
    for (let b = 0; b < 4; b++){ const X0 = b*256;
      if (dark){   // pier edges: light quoins at each bay line (the 3D buttresses stand in front of these)
        for (let yy = 0; yy < 1024; yy += 34){ x.fillStyle = "rgba(185,182,173,.35)"; x.fillRect(X0 - 14 + ((yy/34) % 2)*6, yy + 2, 28 - ((yy/34) % 2)*6, 30); }
        lancet(X0 + 78, 70, 100, 400, 3, true);   // top two rows: one tall pointed window with tracery
        x.fillStyle = trim; x.fillRect(X0, 500, 256, 12);   // string course
        for (const q of [0, 1]){ frame(X0 + 88 + q*50, 640, 32, 62); x.fillStyle = glass; x.fillRect(X0 + 88 + q*50, 640, 32, 62); if (r() < 0.6){ y.fillStyle = "#ffd89a"; y.fillRect(X0 + 88 + q*50, 640, 32, 62); } }
        x.fillStyle = trim; x.fillRect(X0, 1010, 256, 14);
        lancet(X0 + 98, 780, 60, 190, 1, true); }
      else {
        x.fillStyle = "rgba(0,0,0,.10)"; x.fillRect(X0 + 16, 0, 5, 1024); x.fillRect(X0 - 21, 0, 5, 1024); x.fillStyle = "rgba(214,209,196,.55)"; for (let yy = 0; yy < 1024; yy += 46) x.fillRect(X0 - 16 + ((yy/46) % 2)*6, yy + 3, 30 - ((yy/46) % 2)*12, 18);   // stone pier between bays: shadowed edges, light quoins
        for (let row = 0; row < 3; row++){ const Y = row*256 + 64; frame(X0 + 58, Y, 140, 132); x.fillStyle = glass; x.fillRect(X0 + 58, Y, 140, 132);   // three-light window with stone mullions
          x.fillStyle = trim; x.fillRect(X0 + 58 + 44, Y, 8, 132); x.fillRect(X0 + 58 + 88, Y, 8, 132); x.fillRect(X0 + 58, Y + 44, 140, 5);
          x.fillStyle = trim; x.fillRect(X0, row*256 + 228, 256, 10);   // string course under each floor
          for (let q = 0; q < 3; q++) if (r() < 0.42){ y.fillStyle = r() < 0.85 ? "#ffd89a" : "#cfe4ff"; y.fillRect(X0 + 58 + q*48, Y + 50, 40, 82); } }
        const Y = 3*256 + 40; lancet(X0 + 60, Y, 136, 180, 4, false);   // lowest row: pointed leaded window
        x.strokeStyle = "rgba(200,200,190,.35)"; x.lineWidth = 1.5; for (let d = -180; d < 180; d += 14){ x.beginPath(); x.moveTo(X0 + 60 + d, Y + 70); x.lineTo(X0 + 60 + d + 136, Y + 180); x.stroke(); x.beginPath(); x.moveTo(X0 + 60 + d + 136, Y + 70); x.lineTo(X0 + 60 + d, Y + 180); x.stroke(); }   // leaded diamonds
        if (r() < 0.5){ y.fillStyle = "#ffd89a"; y.fillRect(X0 + 66, Y + 70, 124, 108); } } }
    const t = keep(new THREE.CanvasTexture(a)), tg = keep(new THREE.CanvasTexture(g)); [t, tg].forEach(q => { q.wrapS = q.wrapT = THREE.RepeatWrapping; q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; }); return [t, tg]; }
  // From Braeden's photos (Dec 2026). Bradley and the newer barracks: dark mottled gray granite, flat-topped bays split by stone piers,
  // a three-light window in a tan frame in each bay (no pointed heads). Pershing (1895): lighter rock-faced granite, a two-light window per bay.
  // The middle light always covers the bay center, 1.9 m above the floor, so the party windows still land on glass.
  function barracksFacade(N, k, a, g, x, y, kind){ let sd = 41; const r = () => (sd = (sd*16807) % 2147483647)/2147483647, P = kind === "pershing", trim = P ? "#d3cfc4" : "#b9ad94", glass = "#2a323c";
    x.fillStyle = P ? "#aaa79f" : "#7f7e7a"; x.fillRect(0, 0, 1024, 1024);
    for (let yy = 0; yy < 1024;){ const h = 16 + r()*16; for (let xx = -r()*40; xx < 1024;){ const w = 30 + r()*50, v = (P ? 160 : 118) + (r() - 0.5)*(P ? 26 : 38), t = r()*5;   // squared granite blocks
        const gr = x.createLinearGradient(0, yy, 0, yy + h); gr.addColorStop(0, `rgb(${v + 9},${v + 9},${v + 8 - t})`); gr.addColorStop(1, `rgb(${v - 10},${v - 10},${v - 9 - t})`); x.fillStyle = gr; x.fillRect(xx + 1.5, yy + 1.5, w - 3, h - 3);
        if (!P && r() < 0.35){ x.strokeStyle = "rgba(225,225,220,.22)"; x.lineWidth = 2; x.beginPath(); x.moveTo(xx + 4 + r()*w*0.5, yy + 3 + r()*h*0.4); x.lineTo(xx + w*0.5 + r()*w*0.4, yy + h*0.6 + r()*h*0.3); x.stroke(); }   // the light veins in Bradley's stone
        xx += w; } yy += h; }
    for (let b = 0; b < 4; b++){ const X0 = b*256;
      x.fillStyle = "rgba(0,0,0,.16)"; x.fillRect(X0 + 24, 0, 6, 1024); x.fillRect(X0 - 30, 0, 6, 1024);   // pier between bays: shadowed edges
      x.fillStyle = P ? "rgba(214,210,200,.45)" : "rgba(150,148,142,.55)"; for (let yy = 0; yy < 1024; yy += 40) x.fillRect(X0 - 24 + ((yy/40) % 2)*6, yy + 3, 48 - ((yy/40) % 2)*12, 16);   // pier stones
      for (let f = 0; f < 4; f++){ const Y = f*256 + 64, n = P ? 2 : 3, lw = P ? 46 : 40, gap = 7, W = n*lw + (n - 1)*gap, X = X0 + 128 - W/2, H = P ? 140 : 152;
        x.fillStyle = trim; x.fillRect(X - 9, Y - 9, W + 18, H + 18); x.fillStyle = P ? "#b8b4aa" : "#a39883"; x.fillRect(X - 13, Y + H + 7, W + 26, 8);   // frame + sill
        for (let i = 0; i < n; i++){ const xi = X + i*(lw + gap); x.fillStyle = glass; x.fillRect(xi, Y, lw, H); x.fillStyle = "rgba(170,190,210,.18)"; x.fillRect(xi + 3, Y + 3, lw*0.4, H*0.45);   // sky in the glass
          x.fillStyle = trim; x.fillRect(xi, Y + H*0.48, lw, 4);   // sash rail
          if (r() < 0.38){ y.fillStyle = r() < 0.85 ? "#ffd89a" : "#cfe4ff"; y.fillRect(xi, Y, lw, H); } } } }
    const t = keep(new THREE.CanvasTexture(a)), tg = keep(new THREE.CanvasTexture(g)); [t, tg].forEach(q => { q.wrapS = q.wrapT = THREE.RepeatWrapping; q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; }); return [t, tg]; }
  const styleSets = {}, styleSet = kind => styleSets[kind] || (styleSets[kind] = { p: [], u: [], c: [], l: [], kind });
  let curStyle = null;   // the landmark wall set being built (null = the shared wall pattern)
  const syncHouse = () => { houseMat.color.copy(wallMat.color); houseMat.emissive.copy(wallMat.emissive); houseMat.emissiveIntensity = wallMat.emissiveIntensity;
    for (const k in styleSets){ const m = styleSets[k].mat; if (m){ m.color.copy(wallMat.color); m.emissiveIntensity = wallMat.emissiveIntensity; } } };   // houses follow the day/night/neon look of the other walls
  const WALL = { barracks: [0.70, 0.68, 0.64], hall: [0.74, 0.72, 0.67] }, HOUSE = [[0.9, 0.88, 0.83], [0.78, 0.72, 0.62], [0.62, 0.4, 0.33], [0.82, 0.8, 0.74]];
  const ROOF = { barracks: [0.3, 0.33, 0.38], hall: [0.38, 0.4, 0.44], house: [0.42, 0.27, 0.22] };
  const PLAIN_FRONT_RX = /^(Washington Hall|MacArthur Barracks|Eisenhower Barracks)$/; let shelfY = null, nightNow = false; const forest = [], handTrees = [], bareTwins = [];   // forest: tree meshes recolored by season. shelfY: Davis shelf deck height (people on it walk at this height)
  const wp = [], wu = [], wc = [], wl = [], rp = [], rc = [], rl = [], hp = [], hu = [], hc = [], hl = [];   // hp..: house walls (siding texture)
  const RS = {}, qp = [], qc = [], ql = [], qs = []; let curRoof = -1;   // q..: roofs colored by the aerial photo (position, plain color, landmark, lean). curRoof: whose roof is being drawn
  let curHouse = false;   // wl / rl: which landmark each triangle belongs to (-1 = none)
  const lmOf = {}; o.landmarks.forEach((l, i) => { if (l.bi != null) lmOf[l.bi] = i; });
  const tops = {};
  let curB = -1;   // which named building is being built (for hover names)
  function tri(arrP, arrC, arrL, pts3, color, lm){ for (const p of pts3){ arrP.push(p[0]*S, p[1], -p[2]*S); arrC.push(color[0], color[1], color[2]); } arrL.push(lm); (arrL.b || (arrL.b = [])).push(curB); }
  // floors: when given, exactly that many rows of windows sit at the top of the wall (4.2 m each); below them is plain stone foundation
  const WP0 = wp, WC0 = wc, WL0 = wl, WU0 = wu;
  function extrude(P, baseY, topY, wallColor, roofColor, lm, noRoof, floors){
    const st = !curHouse && curStyle, wp = curHouse ? hp : st ? st.p : WP0, wc = curHouse ? hc : st ? st.c : WC0, wl = curHouse ? hl : st ? st.l : WL0, wu = curHouse ? hu : st ? st.u : WU0;
    let u = 0; const n = P.length, yF = floors ? Math.max(baseY, topY - floors*4.2*S) : baseY, vh = floors ? floors/4 : (topY - baseY)/S/(4.2*4);
    for (let i = 0; i < n; i++){ const a = P[i], c = P[(i + 1) % n], len = Math.hypot(c[0] - a[0], c[1] - a[1]), u1 = u/(5.5*4), u2 = (u + len)/(5.5*4);
      tri(wp, wc, wl, [[a[0], yF, a[1]], [c[0], yF, c[1]], [c[0], topY, c[1]]], wallColor, lm); wu.push(u1, 0, u2, 0, u2, vh);
      tri(wp, wc, wl, [[a[0], yF, a[1]], [c[0], topY, c[1]], [a[0], topY, a[1]]], wallColor, lm); wu.push(u1, 0, u2, vh, u1, vh);
      if (yF > baseY + 1e-6){ const fc = wallColor.map(v => v*0.9);   // foundation: stone, no windows
        tri(wp, wc, wl, [[a[0], baseY, a[1]], [c[0], baseY, c[1]], [c[0], yF, c[1]]], fc, lm); wu.push(0.02, 0.02, 0.03, 0.02, 0.03, 0.03);
        tri(wp, wc, wl, [[a[0], baseY, a[1]], [c[0], yF, c[1]], [a[0], yF, a[1]]], fc, lm); wu.push(0.02, 0.02, 0.03, 0.03, 0.02, 0.03); }
      u += len; }
    if (noRoof) return;
    const faces = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []);
    faces.forEach(f => roofTri(f.map(k => [P[k][0], topY, P[k][1]]), roofColor, lm));
  }
  function roofTri(v, color, lm){ const l = curRoof >= 0 && RF[curRoof] && RF[curRoof].l; if (!l){ tri(rp, rc, rl, v, color, lm); return; }   // v: [x, height in world units, y]
    tri(qp, qc, ql, v, color, lm); v.forEach(p => { const h = Math.max(0, p[1]/S - map.heightAt(p[0], p[2])); qs.push(l[0]*h, l[1]*h, l[2] > 100 ? 1e6 : l[2]*h, l[3]*h); }); }
  const HROOF = [[0.27, 0.28, 0.3], [0.33, 0.26, 0.22], [0.36, 0.36, 0.37], [0.25, 0.3, 0.28], [0.4, 0.31, 0.26]];   // asphalt shingle / slate colours
  function gable(P, baseY, top, wcol, i, lm){   // pitched roof along the longest edge; LiDAR height (top) is mid-roof, so eaves sit below it and the ridge above
    let best = 0, ux = 1, uy = 0; P.forEach((a, k) => { const c = P[(k + 1) % P.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L > best){ best = L; ux = (c[0] - a[0])/L; uy = (c[1] - a[1])/L; } });
    const vx = -uy, vy = ux; let a0 = 1e9, a1 = -1e9, d0 = 1e9, d1 = -1e9; P.forEach(p => { const a = p[0]*ux + p[1]*uy, d = p[0]*vx + p[1]*vy; a0 = Math.min(a0, a); a1 = Math.max(a1, a); d0 = Math.min(d0, d); d1 = Math.max(d1, d); });
    const rise = Math.min(4.5, Math.max(1.6, (d1 - d0)*0.36)), eave = Math.max(baseY + 2.6*S, top - rise*0.5*S), ridge = eave + rise*S, o = 0.5, dm = (d0 + d1)/2;
    curHouse = true; extrude(P, baseY, eave, wcol, null, lm, true, Math.max(1, Math.round((eave - baseY)/S/3.2))); curHouse = false;
    const at = (a, d) => [a*ux + d*vx, a*uy + d*vy], rc = HROOF[i % HROOF.length];
    const c00 = at(a0 - o, d0 - o), c10 = at(a1 + o, d0 - o), c11 = at(a1 + o, d1 + o), c01 = at(a0 - o, d1 + o), r0 = at(a0 - o, dm), r1 = at(a1 + o, dm);
    const V = (p, y) => [p[0], y, p[1]];
    roofTri([V(c00, eave), V(c10, eave), V(r1, ridge)], rc, lm); roofTri([V(c00, eave), V(r1, ridge), V(r0, ridge)], rc, lm);
    roofTri([V(c01, eave), V(r0, ridge), V(r1, ridge)], rc.map(v => v*0.9), lm); roofTri([V(c01, eave), V(r1, ridge), V(c11, eave)], rc.map(v => v*0.9), lm);
    const g0 = at(a0, d0), g1 = at(a0, d1), gr = at(a0, dm), h0 = at(a1, d0), h1 = at(a1, d1), hr = at(a1, dm);   // gable-end triangles in the wall colour
    tri(rp, rc_, rl, [V(g0, eave), V(g1, eave), V(gr, ridge)], wcol.map(v => v*0.92), lm); tri(rp, rc_, rl, [V(h0, eave), V(h1, eave), V(hr, ridge)], wcol.map(v => v*0.92), lm);
  }
  const rc_ = rc;
  const boxy = P => { let A = 0, best = 0, ux = 1, uy = 0; P.forEach((a, k) => { const c = P[(k + 1) % P.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); A += a[0]*c[1] - c[0]*a[1]; if (L > best){ best = L; ux = (c[0] - a[0])/L; uy = (c[1] - a[1])/L; } });
    const s = P.map(p => p[0]*ux + p[1]*uy), t = P.map(p => p[1]*ux - p[0]*uy); return Math.abs(A)/2/((Math.max(...s) - Math.min(...s))*(Math.max(...t) - Math.min(...t))) >= 0.82; };   // close to a plain rectangle?
  /* Real roof sections. Each one is a flat or sloped surface with its own outline: z(x, y) = height in m. Walls drop from each section's
     edge to the ground (outside) or to the next section down (inside), so low wings, courtyards and rooftop rooms are all real. */
  for (const bi in RF){ if (!RF[bi].s) continue; const { o: [ox, oy], s } = RF[bi]; RS[bi] = s.map(([[h, gx, gy2], ...rings]) => { const R2 = rings.map(r => { const a = []; for (let i = 0; i < r.length; i += 2) a.push([ox + r[i]/10, oy + r[i + 1]/10]); return a; });
    const xs = R2[0].map(q => q[0]), ys = R2[0].map(q => q[1]); return { R: R2, flat: !gx && !gy2, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), z: (x, y) => h + gx*(x - ox) + gy2*(y - oy) }; }); }
  const secAt = (bi, x, y, not) => (RS[bi] || []).find(t => { if (t === not || x < t.x0 || x > t.x1 || y < t.y0 || y > t.y1) return false; let on = false;
    for (const r of t.R) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0])*(y - r[i][1])/(r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; });
  // roof edge height (world units) beside a point on an outside wall running along (ux, uy). No new roof: the old height
  const rimAt = (bi, x, y, ux, uy, old) => { if (!RS[bi]) return old; for (const d of [0.9, -0.9, 1.8, -1.8]){ const px = x - uy*d, py = y + ux*d, t = secAt(bi, px, py); if (t) return t.z(px, py)*S; } return old; };
  function wallPiece(a, c, b0, b1, t0, t1, u1, u2, anchor, floors, col, lm, house){   // a to c. Bottom b0/b1 and top t0/t1 (world units). Window rows hang from anchor
    const st = !house && curStyle, wp = house ? hp : st ? st.p : WP0, wc = house ? hc : st ? st.c : WC0, wl = house ? hl : st ? st.l : WL0, wu = house ? hu : st ? st.u : WU0, plain = [0.02, 0.02, 0.03, 0.02, 0.03, 0.03], low = Math.max(b0, b1), top = Math.min(t0, t1), yT = Math.min(top, anchor), yF = floors ? Math.max(low, anchor - floors*4.2*S) : yT;
    const quad = (y0, y0b, y1, y1b, cl, uv) => { tri(wp, wc, wl, [[a[0], y0, a[1]], [c[0], y0b, c[1]], [c[0], y1b, c[1]]], cl, lm); tri(wp, wc, wl, [[a[0], y0, a[1]], [c[0], y1b, c[1]], [a[0], y1, a[1]]], cl, lm);
      if (uv){ const vb = floors/4 - (anchor - y0)/(4.2*4*S), vt = floors/4 - (anchor - y1)/(4.2*4*S); wu.push(u1, vb, u2, vb, u2, vt, u1, vb, u2, vt, u1, vt); } else wu.push(...plain, ...plain); };
    const fc = col.map(v => v*0.9);
    if (floors && yT > yF + 0.6*S){ quad(yF, yF, yT, yT, col, true); if (yF > Math.min(b0, b1) + 1e-5) quad(b0, b1, yF, yF, fc, false); if (t0 > yT + 1e-5 || t1 > yT + 1e-5) quad(yT, yT, t0, t1, col, false); }
    else quad(b0, b1, t0, t1, floors ? fc : col, false); }
  function sections(b, T, wcol, rcol, lm){ const P = T.P, n = P.length, house = b.k === "house", base = T.lo - 2*S, cum = [0]; for (let i = 0; i < n; i++){ const a = P[i], q = P[(i + 1) % n]; cum.push(cum[i] + Math.hypot(q[0] - a[0], q[1] - a[1])); }
    const along = (x, y) => { for (let i = 0; i < n; i++){ const a = P[i], q = P[(i + 1) % n], L = cum[i + 1] - cum[i]; if (L < 0.01) continue; const ux = (q[0] - a[0])/L, uy = (q[1] - a[1])/L, t = (x - a[0])*ux + (y - a[1])*uy;
      if (t > -0.3 && t < L + 0.3 && Math.abs((y - a[1])*ux - (x - a[0])*uy) < 0.3) return i; } return -1; };
    const uOn = (i, p) => { const a = P[i], q = P[(i + 1) % n], L = cum[i + 1] - cum[i]; return (cum[i] + ((p[0] - a[0])*(q[0] - a[0]) + (p[1] - a[1])*(q[1] - a[1]))/L)/22; };   // where along the whole outline: windows (and the party windows) keep their places
    RS[b.i].forEach(t => { const y = p => t.z(p[0], p[1])*S, pts = t.R.flat();
      let F; try{ F = THREE.ShapeUtils.triangulateShape(t.R[0].map(p => new THREE.Vector2(p[0], p[1])), t.R.slice(1).map(r => r.map(p => new THREE.Vector2(p[0], p[1])))); }catch(x){ F = []; }
      F.forEach(f => { const v = f.map(k => pts[k]); if (v.some(p => !p)) return; roofTri(v.map(p => [p[0], y(p), p[1]]), rcol, lm); });
      t.R.forEach(r => r.forEach((a, k) => { const c = r[(k + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.05) return;
        const ux = (c[0] - a[0])/L, uy = (c[1] - a[1])/L, mx = (a[0] + c[0])/2, my = (a[1] + c[1])/2, ya = y(a), yc = y(c), lowTop = Math.min(ya, yc), e2 = along(mx, my);
        if (e2 >= 0){ if (lowTop < base) return; const grid = b.k === "barracks", down = grid ? Math.max(0, Math.ceil((T.top - lowTop - 0.9*S)/(4.2*S) - 1e-6)) : 0, near = !grid && Math.abs(lowTop - T.top) < 0.4*S;
          // Barracks keep one set of window rows for the whole building (the party windows sit on it). A row that doesn't fit under a lower roof becomes plain stone
          const anchor = grid ? T.top - down*4.2*S : near ? T.top : lowTop, g0 = gy(mx, my);
          const fl = grid ? Math.max(0, T.floors - down) : near && !house ? T.floors : Math.max(lowTop - g0 > 2.4*S ? 1 : 0, Math.floor((lowTop - g0)/S/(house ? 3.6 : 4.2) + 0.15));
          let u1 = uOn(e2, a), u2 = uOn(e2, c); wallPiece(a, c, base, base, ya, yc, u1, u2, anchor, fl, wcol, lm, house); return; }
        const nb = secAt(b.i, mx - uy*0.35, my + ux*0.35, t) || secAt(b.i, mx + uy*0.35, my - ux*0.35, t), za = nb ? nb.z(a[0], a[1])*S : ya, zc = nb ? nb.z(c[0], c[1])*S : yc;
        if (!nb || (ya <= za + 0.02*S && yc <= zc + 0.02*S)) return;   // only the higher side draws the step
        const drop = Math.min(ya - za, yc - zc), fl = !house && drop > 3.6*S && L > 3 ? Math.floor(drop/S/4.2 + 0.15) : 0;
        wallPiece(a, c, Math.min(za, ya) - 0.05*S, Math.min(zc, yc) - 0.05*S, ya, yc, 0, L/22, lowTop, fl, wcol.map(v => v*0.96), lm, false); })); });
  }
  D.buildings.forEach(b => {
    const P = map.pts(b.p); let lo = 1e9, hi = -1e9; P.forEach(p => { const h = gy(p[0], p[1]); if (h < lo) lo = h; if (h > hi) hi = h; });
    const F = 4.2, hh = { "Washington Hall": 16, "Pershing Barracks": 4*F, "Bradley Barracks": 6*F, "Eisenhower Barracks": 6*F, "MacArthur Barracks": 6*F, "Scott Barracks": 4*F, "Thayer Hall": 4*F }[b.n] || b.h;   // real floor counts
    const floors = Math.max(1, Math.round(hh/4.2)), top = b.r ? Math.max(b.r*S*VE, hi + 3*S) : hi + floors*4.2*S, lm = lmOf[b.i] != null ? lmOf[b.i] : -1; tops[b.i] = { P, lo, top, floors, yF: top - floors*4.2*S };   // roof at the 2022 LiDAR-measured height (b.r, m above sea level) when known, else N floors above the highest ground
    const jit = 0.94 + ((b.i*37) % 13)/100; let wcol = (b.k === "house" ? HOUSE[b.i % HOUSE.length] : b.n && PLAIN_FRONT_RX.test(b.n) ? [0.8, 0.8, 0.77] : WALL[b.k]).map(v => v*jit);
    curB = b.n ? b.i : -1; curStyle = !NEON && WALL_STYLE[b.n] ? styleSet(WALL_STYLE[b.n]) : null; if (curStyle) wcol = [1, 1, 1].map(v => v*(0.97 + ((b.i*13) % 7)/100));   // the picture carries the stone color
    curRoof = b.i;
    if (RS[b.i]){ sections(b, tops[b.i], wcol, b.k === "house" ? HROOF[b.i % HROOF.length] : ROOF[b.k].map(v => v*jit), lm); return; }
    if (b.k === "house" && P.length >= 4 && !boxy(P)){ curHouse = true; extrude(P, lo - 2*S, top, wcol, HROOF[b.i % HROOF.length], lm, false, Math.max(1, Math.round((top - lo)/S/3.2))); curHouse = false; return; }
    if (b.k === "house" && P.length >= 4){ gable(P, lo - 2*S, top, wcol, b.i, lm); return; }
    extrude(P, lo - 2*S, top, wcol, ROOF[b.k].map(v => v*jit), lm, false, floors);
    if (b.tw){ const [tx, ty, tw, td, tz] = b.tw, Q = map.pts([tx - tw/2, ty - td/2, tx + tw/2, ty - td/2, tx + tw/2, ty + td/2, tx - tw/2, ty + td/2]);   // tower measured in the 2022 LiDAR
      if (tz*S*VE > top + 2*S) extrude(Q, top - S, tz*S*VE, wcol.map(v => v*0.97), ROOF[b.k].map(v => v*jit*0.9), lm); }
    if (!RF[b.i] && b.k !== "house" && b.h >= 16 && P.length >= 4 && !(b.n && PLAIN_FRONT_RX.test(b.n))){ // a low parapet block so big halls don't look like plain boxes
      const c = b.c, Q = P.map(p => [c[0] + (p[0] - c[0])*0.9, c[1] + (p[1] - c[1])*0.9]); extrude(Q, top, top + 1.6*S, wcol.map(v => v*0.93), ROOF[b.k].map(v => v*0.9), lm); }
  });
  curRoof = -1; curStyle = null;
  /* ---------- Military Gothic detail (Central Area barracks, Thayer Hall, Bartlett Hall, Washington Hall): granite battlements,
     square corner towers and stone buttresses, the way these buildings look from the Plain ---------- */
  const GOTHIC = /Barracks|Thayer Hall|Bartlett Hall/, PLAIN_FRONT = /^(Washington Hall|MacArthur Barracks|Eisenhower Barracks)$/;
  function box(cx, cy, ux, uy, L, Dp, y0, y1, col, lm){   // a block centered at (cx, cy) in map meters, long side along (ux, uy)
    const vx = -uy, vy = ux, c = [[-L/2, -Dp/2], [L/2, -Dp/2], [L/2, Dp/2], [-L/2, Dp/2]].map(([a, d]) => [cx + ux*a + vx*d, cy + uy*a + vy*d]);
    for (let k = 0; k < 4; k++){ const a = c[k], q = c[(k + 1) % 4];
      tri(wp, wc, wl, [[a[0], y0, a[1]], [q[0], y0, q[1]], [q[0], y1, q[1]]], col, lm); wu.push(0.02, 0.02, 0.03, 0.02, 0.03, 0.03);
      tri(wp, wc, wl, [[a[0], y0, a[1]], [q[0], y1, q[1]], [a[0], y1, a[1]]], col, lm); wu.push(0.02, 0.02, 0.03, 0.03, 0.02, 0.03); }
    tri(rp, rc, rl, [[c[0][0], y1, c[0][1]], [c[1][0], y1, c[1][1]], [c[2][0], y1, c[2][1]]], col, lm); tri(rp, rc, rl, [[c[0][0], y1, c[0][1]], [c[2][0], y1, c[2][1]], [c[3][0], y1, c[3][1]]], col, lm);
  }
  function battlements(P, y0, col, lm, step, bi){ const n = P.length;   // merlons along every edge. bi = follow that building's real roof edge
    for (let i = 0; i < n; i++){ const a = P[i], q = P[(i + 1) % n], L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < 2) continue; const ux = (q[0] - a[0])/L, uy = (q[1] - a[1])/L;
      for (let t = step/2; t < L; t += step){ const x = a[0] + ux*t, yy = a[1] + uy*t, y = bi == null ? y0 : rimAt(bi, x, yy, ux, uy, y0); if (bi != null && y < gy(x, yy) + 4*S) continue; box(x, yy, ux, uy, step*0.5, 0.9, y, y + 1.3*S, col, lm); } } }
  D.buildings.forEach(b => { if (!b.n || !GOTHIC.test(b.n) || PLAIN_FRONT.test(b.n) || b.n === "Pershing Barracks") return; const T = tops[b.i]; if (!T) return;
    const P = T.P, n = P.length, lm = lmOf[b.i] != null ? lmOf[b.i] : -1, col = [0.66, 0.65, 0.62], dark2 = [0.58, 0.57, 0.55]; curB = b.i;
    let ar = 0; for (let i = 0; i < n; i++){ const a = P[i], q = P[(i + 1) % n]; ar += a[0]*q[1] - q[0]*a[1]; } const sg = Math.sign(ar) || 1;
    battlements(P, T.top, col, lm, 3.2, b.i);
    for (let i = 0; i < n; i++){ const a = P[(i + n - 1) % n], c = P[i], q = P[(i + 1) % n];
      const L1 = Math.hypot(c[0] - a[0], c[1] - a[1]), L2 = Math.hypot(q[0] - c[0], q[1] - c[1]), cr = (c[0] - a[0])*(q[1] - c[1]) - (c[1] - a[1])*(q[0] - c[0]);
      if (!RS[b.i] && cr*sg > 0 && L1 > 9 && L2 > 9){   // only without LiDAR sections (they already include the real towers). Convex corner: a square tower that rises above the roof, with its own battlements
        const ux = (q[0] - c[0])/L2, uy = (q[1] - c[1])/L2, w = 6.5, tcx = c[0] + ux*(w/2 - 1) - (c[0] - a[0])/L1*(w/2 - 1), tcy = c[1] + uy*(w/2 - 1) - (c[1] - a[1])/L1*(w/2 - 1);
        const ty = T.top + 6*S; box(tcx, tcy, ux, uy, w, w, T.lo, ty, dark2, lm);
        const hw = w/2, sq = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(([p1, p2]) => [tcx + ux*p1 - uy*p2, tcy + uy*p1 + ux*p2]); battlements(sq, ty, dark2, lm, 2.2); }
      if (L2 > 14) for (let t = 9; t < L2 - 5; t += 9){ const ux = (q[0] - c[0])/L2, uy = (q[1] - c[1])/L2, ox = uy*sg*0.45, oy = -ux*sg*0.45;   // buttresses stepping out from the wall
        const rim = rimAt(b.i, c[0] + ux*t, c[1] + uy*t, ux, uy, T.top); if (rim > gy(c[0] + ux*t, c[1] + uy*t) + 4*S) box(c[0] + ux*t + ox, c[1] + uy*t + oy, ux, uy, 1.3, 0.9, T.lo, rim + 0.4*S, WALL_STYLE[b.n] ? [0.4, 0.4, 0.38] : dark2, lm); } }   // landmark walls: piers in their own darker granite
  });
  curB = -1;
  /* ---------- Bridges at Thayer Hall, at the heights measured in the 2022 LiDAR (m above sea level). The map's ground is a 10 m grid, so
     it sags into the gaps these cross; each deck is built at its real height with piers down to the ground below.
     - Footbridge (OSM footway, bridge, layer 2): Brewerton Road west of Cullum Road to Thayer Hall, deck 45.7 m, over Cullum Road and the service road
     - Cullum Road (OSM bridge, layer 1): a raised road at 40-41 m over the lower road to Thayer (about 33 m)
     - Pedestrian bridge (OSM, layer 1): from Cullum Road (46.3 m) down to Thayer Hall's west side (45.0 m)
     - Roof entrance (OSM service bridge, layer 1): the drive onto Thayer Hall's roof parking, 47.8 m rising to 49.4 m ---------- */
  { const g = [0.64, 0.63, 0.6], g2 = [0.56, 0.55, 0.53], asph = [0.36, 0.37, 0.39], M = v => v*S;
    // deck from (x0,y0,z0) to (x1,y1,z1), width w; parapets; piers every `pier` m where the ground is well below; solid fill where it's within 2.5 m
    function deck(x0, y0, z0, x1, y1, z1, w, top, rail, pier){ const L = Math.hypot(x1 - x0, y1 - y0); if (L < 0.2) return; const ux = (x1 - x0)/L, uy = (y1 - y0)/L, mx = (x0 + x1)/2, my = (y0 + y1)/2, zm = (z0 + z1)/2;
      const g0 = Math.min(gy(x0, y0), gy(x1, y1), gy(mx, my)), solid = zm*S - g0 < 2.5*S;
      box(mx, my, ux, uy, L + 0.06, w, solid ? g0 - M(1) : zm*S - M(0.9), zm*S, top, -1);
      if (rail) for (const sd of [-1, 1]) box(mx - uy*sd*(w/2 - 0.2), my + ux*sd*(w/2 - 0.2), ux, uy, L + 0.06, 0.4, zm*S, zm*S + M(rail), g, -1);
      if (!solid && pier) for (let t = pier/2; t < L; t += pier){ const px = x0 + ux*t, py = y0 + uy*t, gp = gy(px, py); if (zm*S - gp > 3*S) box(px, py, ux, uy, 1.6, w*0.6, gp - M(1), zm*S - M(0.9), g2, -1); } }
    const line = (P, w, top, rail, pier) => { for (let i = 0; i + 5 < P.length; i += 3) deck(P[i], P[i + 1], P[i + 2], P[i + 3], P[i + 4], P[i + 5], w, top, rail, pier); };
    // footbridge: granite deck with battlemented parapets
    { const A = [398, 498], B2 = [362, 499], Z = 45.7, L = Math.hypot(B2[0] - A[0], B2[1] - A[1]), ux = (B2[0] - A[0])/L, uy = (B2[1] - A[1])/L, mx = (A[0] + B2[0])/2, my = (A[1] + B2[1])/2, top = Z*S;
      box(mx, my, ux, uy, L + 2, 4.2, top - M(1.1), top, g, -1);
      for (const sd of [-1, 1]){ const ox = -uy*sd*1.9, oy = ux*sd*1.9; box(mx + ox, my + oy, ux, uy, L + 2, 0.5, top, top + M(1.1), g, -1);
        for (let t = -L/2 + 1.5; t < L/2; t += 2.6) box(mx + ox + ux*t, my + oy + uy*t, ux, uy, 1.2, 0.55, top + M(1.1), top + M(1.7), g, -1); }
    }   // it spans the roads below without piers on them
    // Bridge decks measured in the LiDAR (campus/terrain-fine.json): Cullum Road over the road to South Dock, the walk beside it, the pedestrian
    // bridge and the roof-parking entrance at Thayer. 1 m cells at the deck's real height, colored by the aerial photo, with a stone edge down 1 m
    const F = !NEON && D.fine;
    if (F) (F.r || []).forEach(([w, ...q]) => { const P = []; for (let i = 0; i < q.length; i += 3) P.push(q.slice(i, i + 3)); const n = P.length, half = w/2;   // smooth deck along each bridge
      const side = P.map((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(n - 1, i + 1)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [-(c[1] - a[1])/L, (c[0] - a[0])/L]; });
      const at = (i, sd, dz) => [P[i][0] + side[i][0]*half*sd, P[i][2]*S + (dz || 0), P[i][1] + side[i][1]*half*sd];
      for (let i = 0; i < n - 1; i++){ const L0 = at(i, 1), R0 = at(i, -1), L1 = at(i + 1, 1), R1 = at(i + 1, -1);
        tri(qp, qc, ql, [L0, R0, R1], asph, -1); tri(qp, qc, ql, [L0, R1, L1], asph, -1); for (let k = 0; k < 6; k++) qs.push(0, 0, 0, 0);
        for (const sd of [1, -1]){ const A = at(i, sd), B = at(i + 1, sd), Ad = at(i, sd, -M(1.1)), Bd = at(i + 1, sd, -M(1.1)), Au = at(i, sd, M(1.05)), Bu = at(i + 1, sd, M(1.05));
          tri(rp, rc, rl, [Ad, Bd, B], g2, -1); tri(rp, rc, rl, [Ad, B, A], g2, -1);   // stone edge under the deck
          tri(rp, rc, rl, [A, B, Bu], g, -1); tri(rp, rc, rl, [A, Bu, Au], g, -1); } } });   // parapet
    // doorways where the bridges reach Thayer Hall: a stone arch with dark doors, at the deck's level
    const doorway = (x, y, ux, uy, z) => { const nx = -uy, ny = ux; box(x, y, nx, ny, 3.4, 0.5, z*S - M(0.2), z*S + M(3.6), [0.72, 0.71, 0.67], -1);
      const cv = document.createElement("canvas"); cv.width = 128; cv.height = 160; const g = cv.getContext("2d"); g.fillStyle = "#bdb9b0"; g.fillRect(0, 0, 128, 160);
      g.fillStyle = "#3a2a20"; g.beginPath(); g.moveTo(24, 160); g.lineTo(24, 64); g.arc(64, 64, 40, Math.PI, 0); g.lineTo(104, 160); g.fill(); g.fillStyle = "#1b1410"; g.fillRect(62, 60, 4, 100);
      const t = keep(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; const dm = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.8*S, 3.6*S)), keep(new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 })));
      dm.position.set((x - ux*0.27)*S, z*S + M(1.75), -(y - uy*0.27)*S); dm.rotation.y = Math.atan2(-ux, uy); dm.userData.keep = true; scene.add(dm); };
    doorway(399.4, 498.4, 1, -0.03, 45.7);   // footbridge from Brewerton Road
    doorway(452.6, 588.1, 0.94, -0.34, 45.0);   // pedestrian bridge from Cullum Road
  }

  /* ---------- Washington Hall: the Plain-side front, measured from photos (Wikimedia Commons, "West Point Washington Hall 03/04").
     Front = NE end of the OSM footprint, facing the Washington statue (OSM node at 188, 697). Pavilion 27.7 m wide (pylons 7.1 m,
     center 13.5 m), 29.6 m tall; pylons step 0.8 m forward. Center, top to bottom: eagle shield, 3 pointed windows, 2 rows of grouped
     windows, 3 tall lancet groups, 3 entrance arches with brown doors. Wide granite steps, then the equestrian statue. ---------- */
  const WH = (() => { const bi = D.buildings.findIndex(b => b.n === "Washington Hall"); if (bi < 0) return null;
    const A = [168, 649], B = [147, 667], W = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0])/W, uy = (B[1] - A[1])/W, nx = uy, ny = -ux;   // u along the front, n out toward the Plain
    const g0 = Math.min(gy(A[0], A[1]), gy(B[0], B[1])), H = 29.6, PY = 7.1, DEP = 12, PF = 0.8, at = (t, d) => [A[0] + ux*t + nx*d, A[1] + uy*t + ny*d];
    const lm = lmOf[bi] != null ? lmOf[bi] : -1, stone = [0.8, 0.8, 0.77]; curB = bi;
    const blk = (t0, t1, d0, d1, h, col) => { const c = at((t0 + t1)/2, (d0 + d1)/2); box(c[0], c[1], ux, uy, t1 - t0, d1 - d0, g0 - 1*S, g0 + h*S, col, lm); };
    blk(PY, W - PY, -DEP, 0, H, stone); blk(0, PY, -DEP, PF, H + 0.9, stone); blk(W - PY, W, -DEP, PF, H + 0.9, stone);   // center + two pylons
    for (const t of [0.5, PY - 0.5, W - PY + 0.5, W - 0.5]) for (const d of [PF - 0.5, -DEP + 0.5]){ const c = at(t, d); box(c[0], c[1], ux, uy, 1.1, 1.1, g0 + (H + 0.9)*S, g0 + (H + 2.4)*S, stone, lm); }   // pylon corner pinnacles
    for (let k = 0; k < 3; k++){ const c = at(W/2, 1.2 + k*2.2 + 1.1); box(c[0], c[1], ux, uy, 15 + (2 - k)*3, 2.2, g0 - 1*S, g0 + (1.4 - k*0.45)*S, [0.78, 0.77, 0.74], lm); }   // front steps
    curB = -1;
    // the hand-drawn front: one canvas for the center panel, one for a pylon face
    const fc = document.createElement("canvas"), pc = document.createElement("canvas"); fc.width = 512; fc.height = 1120; pc.width = 256; pc.height = 1120;
    const stoneFill = (x, w2, h2, seed) => { let sd = seed; const r = () => (sd = (sd*9301 + 49297) % 233280)/233280; x.fillStyle = "#cfcdc6"; x.fillRect(0, 0, w2, h2);
      for (let yy = 0; yy < h2; yy += 14) for (let xx = -((yy/14) % 2)*19; xx < w2; xx += 38){ const v = 196 + Math.round(r()*40); x.fillStyle = "rgb(" + v + "," + (v - 1) + "," + (v - 6) + ")"; x.fillRect(xx + 1, yy + 1, 36, 12); } };
    const glass = "#2a323d", trim = "#e4e2dc", door = "#6e3b22";
    const lancet = (x, X, Y, w2, h2) => { x.fillStyle = trim; x.beginPath(); x.moveTo(X - 4, Y + h2 + 4); x.lineTo(X - 4, Y + w2*0.55); x.quadraticCurveTo(X + w2/2, Y - w2*0.45, X + w2 + 4, Y + w2*0.55); x.lineTo(X + w2 + 4, Y + h2 + 4); x.fill();
      x.fillStyle = glass; x.beginPath(); x.moveTo(X, Y + h2); x.lineTo(X, Y + w2*0.6); x.quadraticCurveTo(X + w2/2, Y - w2*0.3, X + w2, Y + w2*0.6); x.lineTo(X + w2, Y + h2); x.fill(); };
    { const x = fc.getContext("2d"), F = 1120; stoneFill(x, 512, F, 7);
      x.fillStyle = "#bdbab2"; [0.11, 0.5, 0.765].forEach(f => x.fillRect(0, f*F, 512, 10));   // string courses
      x.fillStyle = "#b9b6ad"; x.beginPath(); x.moveTo(256 - 34, 0.025*F); x.lineTo(256 + 34, 0.025*F); x.lineTo(256 + 30, 0.075*F); x.quadraticCurveTo(256, 0.105*F, 256 - 30, 0.075*F); x.closePath(); x.fill();   // carved shield + eagle
      x.fillStyle = "#a9a59c"; x.beginPath(); x.ellipse(256, 0.03*F, 46, 12, 0, 0, Math.PI*2); x.fill();
      [[70, 90], [211, 90], [352, 90]].forEach(([X, w2]) => lancet(x, X, 0.15*F, w2, 0.075*F));   // 3 pointed windows
      [0.275, 0.395].forEach(f => [60, 196, 332].forEach(X => { x.fillStyle = trim; x.fillRect(X - 5, f*F - 5, 130, 0.075*F + 10); x.fillStyle = glass; for (let k = 0; k < 3; k++) x.fillRect(X + k*41, f*F, 37, 0.075*F); }));
      [60, 196, 332].forEach(X => { for (let k = 0; k < 3; k++) lancet(x, X + k*41, 0.54*F, 36, 0.195*F); x.fillStyle = trim; x.fillRect(X - 4, 0.64*F, 128, 6); });   // tall lancets with a transom
      x.fillStyle = "#b2aea5"; x.fillRect(0, 0.79*F, 512, 0.21*F);   // base course
      [[60, 92, 0.86], [190, 132, 0.82], [360, 92, 0.86]].forEach(([X, w2, f]) => { x.fillStyle = "#9d998f"; x.beginPath(); x.moveTo(X - 8, F); x.lineTo(X - 8, f*F + w2/2); x.arc(X + w2/2, f*F + w2/2, w2/2 + 8, Math.PI, 0); x.lineTo(X + w2 + 8, F); x.fill();
        x.fillStyle = door; x.beginPath(); x.moveTo(X, F); x.lineTo(X, f*F + w2/2); x.arc(X + w2/2, f*F + w2/2, w2/2, Math.PI, 0); x.lineTo(X + w2, F); x.fill(); x.fillStyle = "#4a2716"; x.fillRect(X + w2/2 - 2, f*F + w2/2, 4, F); }); }
    { const x = pc.getContext("2d"), F = 1120; stoneFill(x, 256, F, 3); x.fillStyle = "#bdbab2"; [0.11, 0.5, 0.765].forEach(f => x.fillRect(0, f*F, 256, 10));
      x.fillStyle = glass; [[0.2, 0.06], [0.33, 0.06], [0.45, 0.05], [0.58, 0.07]].forEach(([f, hh]) => x.fillRect(116, f*F, 24, hh*F)); x.fillStyle = "#b2aea5"; x.fillRect(0, 0.79*F, 256, 0.21*F); }
    const mk = cv => { const t = keep(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return keep(new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 })); };
    const quad = (t0, t1, d, h0, h1, mat) => { const a = at(t0, d), b = at(t1, d), y0 = g0 + h0*S, y1 = g0 + h1*S, g = keep(new THREE.BufferGeometry());
      g.setAttribute("position", new THREE.Float32BufferAttribute([a[0]*S, y0, -a[1]*S, b[0]*S, y0, -b[1]*S, b[0]*S, y1, -b[1]*S, a[0]*S, y1, -a[1]*S], 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.keep = true; scene.add(m); return m; };
    const front = mk(fc), side = mk(pc), out = [quad(PY, W - PY, 0.04, 0, H, front), quad(0, PY, PF + 0.04, 0, H + 0.9, side), quad(W - PY, W, PF + 0.04, 0, H + 0.9, side)];
    // George Washington on horseback (bronze, green patina) on a white granite pedestal, at the OSM statue node
    const SX = 188, SY = 697, sg = gy(SX, SY), bronze = keep(new THREE.MeshStandardMaterial({ color: 0x5f8f7f, roughness: 0.55, metalness: 0.35 })), white = keep(new THREE.MeshStandardMaterial({ color: 0xe9e7e1, roughness: 0.8 }));
    const rot = Math.atan2(ny, nx), put = (geo, mat, dx, dy, h, sx, sy, sz, rx) => { const m = new THREE.Mesh(keep(geo), mat); m.position.set((SX + dx)*S, sg + h*S, -(SY + dy)*S); m.scale.set(sx*S, sy*S, sz*S); m.rotation.set(0, rot, rx || 0, "YXZ"); m.castShadow = true; m.userData.keep = true; scene.add(m); out.push(m); return m; };
    const fwd = (k) => [Math.cos(rot)*k, Math.sin(rot)*k];
    put(new THREE.BoxGeometry(1, 1, 1), white, 0, 0, 0.35, 6.5, 0.7, 4.2); put(new THREE.BoxGeometry(1, 1, 1), white, 0, 0, 2.4, 4.4, 3.4, 2.2);   // base + pedestal
    put(new THREE.SphereGeometry(1, 14, 10), bronze, 0, 0, 5.4, 1.75, 0.75, 0.62);   // horse body
    for (const [a, b] of [[0.95, 0.35], [0.95, -0.35], [-0.95, 0.35], [-0.95, -0.35]]){ const f = fwd(a); put(new THREE.CylinderGeometry(0.11, 0.09, 1, 6), bronze, f[0] - Math.sin(rot)*b, f[1] + Math.cos(rot)*b, 4.55, 1, 1.15, 1); }
    { const f = fwd(1.75); put(new THREE.CylinderGeometry(0.22, 0.32, 1, 8), bronze, f[0], f[1], 6.2, 1, 1.25, 1, -0.5); const h2 = fwd(2.15); put(new THREE.BoxGeometry(1, 1, 1), bronze, h2[0], h2[1], 6.8, 0.75, 0.35, 0.3); }   // neck + head
    put(new THREE.CylinderGeometry(0.24, 0.3, 1, 8), bronze, 0, 0, 6.6, 1, 1.15, 1); put(new THREE.SphereGeometry(0.2, 10, 8), bronze, 0, 0, 7.4, 1, 1.1, 1);   // rider + head
    return out; })();

  /* ---------- statues and monuments (positions from OpenStreetMap). Bronze figures on granite pedestals face the Plain;
     Battle Monument and Kosciuszko are tall columns with a figure on top; the Great Chain is a row of giant iron links. ---------- */
  { const bronze = keep(new THREE.MeshStandardMaterial({ color: 0x5f8574, roughness: 0.45, metalness: 0.5 })), granite = keep(new THREE.MeshStandardMaterial({ color: 0xbab6ae, roughness: 0.85 })),
      polished = keep(new THREE.MeshStandardMaterial({ color: 0x9a968f, roughness: 0.3, metalness: 0.15 })), iron = keep(new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.6, metalness: 0.6 }));
    const K = 1.7;   // statues a bit larger than life so you can see them from above
    const at = (x, y) => { const g = new THREE.Group(); g.position.set(x*S, gy(x, y), -y*S); g.rotation.y = Math.atan2(800 - y, 190 - x); g.userData.keep = true; scene.add(g); return g; };
    const mk = (g, geo, mat, px, py, pz, rx, rz) => { const m = new THREE.Mesh(keep(geo), mat); m.position.set(px*S, py*S, pz*S); if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; m.castShadow = true; g.add(m); return m; };
    const B = (w, h, d) => new THREE.BoxGeometry(w*S, h*S, d*S), C = (r1, r2, h, n) => new THREE.CylinderGeometry(r1*S, r2*S, h*S, n || 12);
    function figure(g, base, opts){ const k = K*(opts && opts.k || 1), m = bronze;   // standing figure facing +x (toward the Plain)
      mk(g, B(0.3*k, 0.95*k, 0.18*k), m, 0, base + 0.48*k, -0.12*k); mk(g, B(0.3*k, 0.95*k, 0.18*k), m, 0, base + 0.48*k, 0.12*k);   // legs
      mk(g, B(0.36*k, 0.8*k, 0.55*k), m, 0, base + 1.35*k, 0);   // coat / torso
      mk(g, B(0.16*k, 0.7*k, 0.16*k), m, 0.02*k, base + 1.32*k, -0.36*k, 0, 0.1); mk(g, B(0.16*k, 0.7*k, 0.16*k), m, opts && opts.salute ? 0.18*k : 0.02*k, base + (opts && opts.salute ? 1.65 : 1.32)*k, 0.36*k, opts && opts.salute ? -1.2 : 0, 0);   // arms
      mk(g, new THREE.SphereGeometry(0.15*k*S, 12, 10), m, 0, base + 1.93*k, 0); mk(g, C(0.17*k, 0.17*k, 0.06*k), m, 0, base + 2.07*k, 0); }   // head + cap
    const pedestal = (g, w, h) => { mk(g, B(w + 0.6, 0.4, w + 0.6), granite, 0, 0.2, 0); mk(g, B(w, h, w), granite, 0, 0.4 + h/2, 0); mk(g, B(w + 0.3, 0.3, w + 0.3), granite, 0, 0.4 + h + 0.15, 0); return 0.4 + h + 0.3; };
    // standing generals and founders
    [[89, 890, "Thayer"], [100, 783, "MacArthur"], [303, 681, "Eisenhower"], [329, 668, "Patton"], [283, 970, "Sedgwick"]].forEach(([x, y, n]) => { const g = at(x, y), top = pedestal(g, 2.6, 3.2); figure(g, top, { salute: n === "MacArthur" }); });
    // Battle Monument: polished granite column topped by Fame
    { const g = at(265, 997); mk(g, B(8, 1, 8), granite, 0, 0.5, 0); mk(g, B(6, 3.5, 6), granite, 0, 2.75, 0); mk(g, C(1.25, 1.35, 21, 20), polished, 0, 15, 0); mk(g, B(3, 1.2, 3), granite, 0, 26.1, 0); mk(g, C(1, 1.2, 1, 12), polished, 0, 27.2, 0); figure(g, 27.7, { k: 1.2 }); }
    // Kosciuszko: column with his figure on top, by Fort Clinton
    { const g = at(616, 990); mk(g, B(5, 3, 5), granite, 0, 1.5, 0); mk(g, C(0.8, 0.9, 11, 16), granite, 0, 8.5, 0); mk(g, B(2, 0.8, 2), granite, 0, 14.4, 0); figure(g, 14.8); }
    // L'Ecole Polytechnique monument: a small pedestal with a bronze bust
    { const g = at(234, 602); const top = pedestal(g, 1.4, 2.2); mk(g, B(0.5*K, 0.6*K, 0.7*K), bronze, 0, top + 0.3*K, 0); mk(g, new THREE.SphereGeometry(0.2*K*S, 12, 10), bronze, 0, top + 0.8*K, 0); }
    // Cadet Honor Code memorial: a granite block with two bronze cadets beside it
    { const g = at(299, 630); mk(g, B(1.6, 1.6, 5.5), granite, 0, 0.8, 0); [-1.7, 1.7].forEach(dz => { const sub = new THREE.Group(); sub.position.z = dz*S; g.add(sub); figure(sub, 0, {}); }); }
    // Dade monument: a granite obelisk
    { const g = at(-587, 1295); mk(g, B(2.4, 1, 2.4), granite, 0, 0.5, 0); const ob = mk(g, C(0.5, 0.9, 7, 4), granite, 0, 4.5, 0); ob.rotation.y = Math.PI/4; mk(g, new THREE.ConeGeometry(0.5*S, 0.8*S, 4), granite, 0, 8.4, 0).rotation.y = Math.PI/4; }
    // the Great Chain: giant iron links laid out at Trophy Point
    { const g = at(360, 1093); for (let i = 0; i < 13; i++){ const l = mk(g, new THREE.TorusGeometry(0.75*S, 0.2*S, 8, 16), iron, 0, 0.3, -9 + i*1.4); l.scale.set(1, 1.6, 1); l.rotation.set(i % 2 ? 0 : Math.PI/2, 0, Math.PI/2); } }
  }

  /* ---------- Pershing Barracks (1895, Richard Morris Hunt), from photos: rock-faced gray granite; a corbelled (machicolated)
     parapet with battlements all around; square corner towers at both ends of the north front (toward the Plain), each rising
     two floors above the roof with its own corbel band, battlements and four round corner turrets; round bartizans at the
     south corners; a big round-arched sally port with iron lanterns in the middle of the north front. ---------- */
  { const bi = D.buildings.findIndex(b => b.n === "Pershing Barracks"), T = bi >= 0 && tops[bi];
    if (T){ const P = T.P, n = P.length, lm = lmOf[bi] != null ? lmOf[bi] : -1, stone = [0.72, 0.71, 0.68], dark = [0.6, 0.59, 0.56]; curB = bi;
      let ar = 0; for (let i = 0; i < n; i++){ const a = P[i], q = P[(i + 1) % n]; ar += a[0]*q[1] - q[0]*a[1]; } const sg = ar > 0 ? 1 : -1;
      const top = T.top, lo = T.lo, m = v => v*S;
      // corbel band + outset parapet + battlements along every edge
      function crown(Q, yFlat, col, follow){ const at = (x, y, ux, uy) => follow ? Math.min(yFlat + m(2.5), rimAt(bi, x, y, ux, uy, yFlat)) : yFlat;   // follow = the real roof edge (LiDAR)
        for (let i = 0; i < Q.length; i++){ const a = Q[i], q = Q[(i + 1) % Q.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < 1.5) continue;
          const ux = (q[0] - a[0])/L, uy = (q[1] - a[1])/L, nx = uy*sg, ny = -ux*sg;
          for (let t = 0.7; t < L - 0.3; t += 1.3){ const yTop = at(a[0] + ux*t, a[1] + uy*t, ux, uy); box(a[0] + ux*t + nx*0.25, a[1] + uy*t + ny*0.25, ux, uy, 0.55, 0.5, yTop - m(0.9), yTop - m(0.1), dark, lm); }   // corbels
          { const N = follow && RS[bi] ? Math.ceil(L/2) : 1, w = L/N; for (let k = 0; k < N; k++){ const t = (k + 0.5)*w, yTop = at(a[0] + ux*t, a[1] + uy*t, ux, uy); box(a[0] + ux*t + nx*0.4, a[1] + uy*t + ny*0.4, ux, uy, N > 1 ? w + 0.05 : L + 0.8, 0.6, yTop - m(0.1), yTop + m(1.3), col, lm); } }   // parapet
          for (let t = 1.1; t < L - 0.5; t += 2.4){ const yTop = at(a[0] + ux*t, a[1] + uy*t, ux, uy); box(a[0] + ux*t + nx*0.4, a[1] + uy*t + ny*0.4, ux, uy, 1.2, 0.6, yTop + m(1.3), yTop + m(2.3), col, lm); } } }   // merlons
      crown(P, top, stone, true);
      const cyl = (x, y, r, y0, y1, mat) => { const k = new THREE.Mesh(keep(new THREE.CylinderGeometry(r*S, r*S, y1 - y0, 14)), mat); k.position.set(x*S, (y0 + y1)/2, -y*S); k.castShadow = true; k.userData.keep = true; scene.add(k);
        const c = new THREE.Mesh(keep(new THREE.ConeGeometry(r*S, m(1.6), 14)), mat); c.rotation.x = Math.PI; c.position.set(x*S, y0 - m(0.8), -y*S); c.userData.keep = true; scene.add(c);
        for (let a = 0; a < 6; a++){ const t = new THREE.Mesh(keep(new THREE.BoxGeometry(m(0.45), m(0.7), m(0.45))), mat); t.position.set((x + Math.cos(a*Math.PI/3)*r*0.82)*S, y1 + m(0.35), -(y + Math.sin(a*Math.PI/3)*r*0.82)*S); t.userData.keep = true; scene.add(t); } };
      const granite = keep(new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: 0.9 }));
      // the two north corner towers
      // tops measured in the 2022 LiDAR: 72.4 m (northwest) and 75.8 m (northeast, its stone parapet) above sea level
      [[260, 596, 269, 590, 70.1], [293, 596, 301, 588, 74.4]].forEach(([x0, y1, x1, y0, zt]) => { const cx = (x0 + x1)/2, cy = (y0 + y1)/2, w = x1 - x0 + 0.6, d = y1 - y0 + 0.6, tt = RS[bi] ? zt*S : top + m(8.5);
        box(cx, cy, 1, 0, w, d, lo, tt, stone, lm); const Q = [[cx - w/2, cy - d/2], [cx + w/2, cy - d/2], [cx + w/2, cy + d/2], [cx - w/2, cy + d/2]]; crown(Q, tt, stone);
        Q.forEach(([qx, qy]) => cyl(qx, qy, 1.15, tt - m(3.5), tt + m(1.6), granite)); });
      // bartizans on the south corners
      [[296, 508], [262, 509]].forEach(([x, y]) => cyl(x, y, 1.2, top - m(4), top + m(1.6), granite));
      curB = -1;
      // sally port: a round-arched passage with iron lanterns straight through the long wing, from the Bartlett side (east) to Central Area (west)
      const cv = document.createElement("canvas"); cv.width = 256; cv.height = 320; const g = cv.getContext("2d");
      g.fillStyle = "#bdb9b0"; g.fillRect(0, 0, 256, 320); for (let yy = 0; yy < 320; yy += 16) for (let xx = -((yy/16) % 2)*20; xx < 256; xx += 40){ const v = 172 + ((xx*7 + yy*3) % 40); g.fillStyle = "rgb(" + v + "," + v + "," + (v - 5) + ")"; g.fillRect(xx + 1, yy + 1, 38, 14); }
      g.fillStyle = "#a29d93"; g.beginPath(); g.moveTo(52, 320); g.lineTo(52, 150); g.arc(128, 150, 76, Math.PI, 0); g.lineTo(204, 320); g.fill();
      g.fillStyle = "#15171b"; g.beginPath(); g.moveTo(66, 320); g.lineTo(66, 150); g.arc(128, 150, 62, Math.PI, 0); g.lineTo(190, 320); g.fill();
      g.fillStyle = "#7d8a6a"; g.beginPath(); g.moveTo(96, 320); g.lineTo(96, 196); g.arc(128, 196, 32, Math.PI, 0); g.lineTo(160, 320); g.fill();   // daylight at the far end of the passage
      [[30, 150], [226, 150]].forEach(([lx, ly]) => { g.fillStyle = "#111"; g.fillRect(lx - 2, ly, 4, 26); g.fillRect(lx - 10, ly - 28, 20, 30); g.fillStyle = "#ffd98a"; g.fillRect(lx - 7, ly - 24, 14, 22); });
      const tex = keep(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace; const W = 8, H = 10, dm = keep(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
      [[297.12, 548, Math.PI/2], [278.38, 553, -Math.PI/2]].forEach(([x, y, r]) => { const door = new THREE.Mesh(keep(new THREE.PlaneGeometry(W*S, H*S)), dm); door.position.set(x*S, gy(x, y) + m(H/2), -y*S); door.rotation.y = r; door.userData.keep = true; scene.add(door); });
 }

  }

  /* ---------- easter eggs (no labels): party windows with DJ lights, snapped onto real windows of the wall texture
     (windows every 5.5 m along the wall, 4.2 m floors). Plus the ground-floor arches on the Washington Hall wings (from the photos). */
  { const winOn = (bn, toward, pickT, floor) => { const bi = D.buildings.findIndex(b => b.n === bn), T = bi >= 0 && tops[bi]; if (!T) return null; const P = T.P, n = P.length;
      let ar = 0; for (let i = 0; i < n; i++){ const a = P[i], q = P[(i + 1) % n]; ar += a[0]*q[1] - q[0]*a[1]; } const sg = ar > 0 ? 1 : -1;
      let best = -1, bd = -9, u0 = 0, uAt = 0; for (let i = 0, u = 0; i < n; i++){ const a = P[i], q = P[(i + 1) % n], L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L > 8){ const nx = (q[1] - a[1])/L*sg, ny = -(q[0] - a[0])/L*sg, d = nx*toward[0] + ny*toward[1] - (pickT.score ? pickT.score(a, q) : 0); if (d > bd){ bd = d; best = i; uAt = u; } } u += L; }
      const a = P[best], q = P[(best + 1) % n], L = Math.hypot(q[0] - a[0], q[1] - a[1]), ux = (q[0] - a[0])/L, uy = (q[1] - a[1])/L, nx = uy*sg, ny = -ux*sg;
      let t = pickT(a, q, L); const k = Math.round((uAt + t - 2.75)/5.5); t = Math.min(L - 1, Math.max(1, k*5.5 + 2.75 - uAt));
      const g1 = gy(a[0] + ux*t + nx, a[1] + uy*t + ny), row0 = Math.max(0, Math.ceil((g1 - T.yF)/(4.2*S) - 0.3));   // the first window row above ground here. The lowest rows of the wall can be below it
      return { x: a[0] + ux*t + nx*0.07, y: a[1] + uy*t + ny*0.07, wy: T.yF + (Math.min(T.floors - 1, row0 + floor)*4.2 + 1.9)*S, rot: Math.atan2(nx, -ny), a, q, L, ux, uy, nx, ny, lo: T.lo }; };
    const glowTex2 = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.3, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return keep(new THREE.CanvasTexture(c)); })();
    function party(w){ if (!w) return; const mat = new THREE.MeshBasicMaterial({ color: 0xff00aa, toneMapped: false }), pane = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.25*S, 2.5*S)), keep(mat));
      pane.position.set(w.x*S, w.wy, -w.y*S); pane.rotation.y = w.rot; pane.userData.keep = true; scene.add(pane);
      const gm = keep(new THREE.PointsMaterial({ map: glowTex2, size: 14, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xff00aa })), pg = keep(new THREE.BufferGeometry());
      pg.setAttribute("position", new THREE.Float32BufferAttribute([(w.x + w.nx*0.6)*S, w.wy, -(w.y + w.ny*0.6)*S], 3)); const glow = new THREE.Points(pg, gm); glow.userData.keep = true; scene.add(glow);
      const col = new THREE.Color(), off = Math.random()*10; pane.onBeforeRender = () => { const t = performance.now()/1000 + off, beat = (t*2.1) % 1; col.setHSL((Math.floor(t*2.1)*0.137) % 1, 1, beat < 0.15 ? 0.72 : 0.5); mat.color.copy(col); gm.color.copy(col); gm.size = 11 + (beat < 0.15 ? 8 : 0); }; }
    // Pershing, 2nd floor: the window at the corner closest to Bradley Barracks
    const BR = [177, 550], PER = [278, 552]; { const dx = BR[0] - PER[0], dy = BR[1] - PER[1], L0 = Math.hypot(dx, dy);
      party(winOn("Pershing Barracks", [dx/L0, dy/L0], Object.assign((a, q, L) => Math.hypot(a[0] - BR[0], a[1] - BR[1]) < Math.hypot(q[0] - BR[0], q[1] - BR[1]) ? 1.5 : L - 1.5, { score: (a, q) => Math.min(Math.hypot(a[0] - BR[0], a[1] - BR[1]), Math.hypot(q[0] - BR[0], q[1] - BR[1]))/40 }), 1)); }
    // MacArthur long wing (right of the mess hall from the Plain): ground-floor arch ~25 m from the mess hall, room 2 windows past it, 1st floor
    const PAV = [157, 658], arcs = [];
    const fromPav = (d) => (a, q, L) => Math.hypot(a[0] - PAV[0], a[1] - PAV[1]) < Math.hypot(q[0] - PAV[0], q[1] - PAV[1]) ? d : L - d;
    [25, 68].forEach(d => { const w = winOn("MacArthur Barracks", [0.97, 0.24], fromPav(d), 0); if (w) arcs.push(w); });
    party(winOn("MacArthur Barracks", [0.97, 0.24], fromPav(25 + 11), 0));
    [25, 66].forEach(d => { const w = winOn("Eisenhower Barracks", [0.2, 0.98], fromPav(d), 0); if (w) arcs.push(w); });   // left wing: same two arches
    // the arches: stone surround, dark round-arched opening, drawn on the wall at ground level
    { const c = document.createElement("canvas"); c.width = 160; c.height = 200; const g = c.getContext("2d"); g.fillStyle = "#cfccc4"; g.fillRect(0, 0, 160, 200);
      g.fillStyle = "#a9a59c"; g.beginPath(); g.moveTo(22, 200); g.lineTo(22, 86); g.arc(80, 86, 58, Math.PI, 0); g.lineTo(138, 200); g.fill();
      g.fillStyle = "#1a1c20"; g.beginPath(); g.moveTo(34, 200); g.lineTo(34, 86); g.arc(80, 86, 46, Math.PI, 0); g.lineTo(126, 200); g.fill();
      const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; const am = keep(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
      arcs.forEach(w => { const m2 = new THREE.Mesh(keep(new THREE.PlaneGeometry(6.4*S, 8*S)), am); m2.position.set(w.x*S, gy(w.x, w.y) + 4*S, -w.y*S); m2.rotation.y = w.rot; m2.userData.keep = true; scene.add(m2); }); }
  }

  // Thayer Hall's 2nd floor on the river side is the math department (Braeden's department): a lit band of windows along the river facade
  { const A = [444, 430], B2 = [508, 604], L = Math.hypot(B2[0] - A[0], B2[1] - A[1]), ux = (B2[0] - A[0])/L, uy = (B2[1] - A[1])/L, nx = uy, ny = -ux, mx = (A[0] + B2[0])/2 + nx*0.25, my = (A[1] + B2[1])/2 + ny*0.25;
    const c = document.createElement("canvas"); c.width = 1024; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "rgba(0,0,0,0)"; g.clearRect(0, 0, 1024, 64);
    for (let k = 0; k < 64; k++){ const x = 4 + k*16; g.fillStyle = k % 7 === 3 ? "#ffe9b0" : "#ffd27a"; g.fillRect(x, 16, 9, 36); }
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; const mat = keep(new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
    const band = new THREE.Mesh(keep(new THREE.PlaneGeometry((L - 30)*S, 3*S)), mat); band.position.set(mx*S, gy(mx, my) + 6.3*S, -my*S); band.rotation.y = Math.atan2(ny, nx) - Math.PI/2 + Math.PI; band.userData.keep = true; scene.add(band); }

  /* ---------- trees placed by hand where the photo method misses them: the 8 on Pershing's Central Area side, the row between
     Pershing and Bartlett, the apron in front of Washington Hall / Eisenhower / MacArthur, and the big ones around the Plain ---------- */
  let bareHand = null;
  { const T = [], gap = (x, y) => { let m = 99; D.buildings.forEach(b => { const P = map.pts(b.p); let inB = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++){ const [ax, ay] = P[i], [bx, by] = P[j], wx = bx - ax, wy = by - ay, t = Math.min(1, Math.max(0, ((x - ax)*wx + (y - ay)*wy)/((wx*wx + wy*wy) || 1e-9)));
        m = Math.min(m, Math.hypot(x - ax - t*wx, y - ay - t*wy)); if ((ay > y) !== (by > y) && x < wx*(y - ay)/wy + ax) inB = !inB; }
      if (inB) m = -1; }); return m; };   // metres to the nearest wall (-1 = inside a building)
    const add2 = (pts, s2) => pts.forEach(p => { const k = Math.min(s2, (gap(p[0], p[1]) - 2.6)/6.6); if (k >= 0.35){ T.push([p[0], p[1], k]); handTrees.push(p); } });
    add2([515, 525, 535, 545, 555, 565, 575, 585].map(y => [253, y]), 1);                 // Pershing patio, Central Area side
    add2([516, 530, 544, 558, 572, 586].map(y => [322, y]), 1.05);                        // between Pershing and Bartlett
    add2([[150, 702], [138, 724], [126, 746], [212, 712], [232, 700], [248, 684], [164, 742], [222, 734], [118, 700], [262, 668]], 1.15);   // the apron
    add2([[92, 688], [84, 760], [88, 842], [96, 905], [372, 700], [386, 790], [366, 880], [300, 920]], 1.7);   // big trees around the Plain
    const trunk = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.3, 0.45, 1, 6)), keep(new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 })), T.length);
    const crownG = new THREE.IcosahedronGeometry(1, 1); { const pa = crownG.attributes.position; for (let i = 0; i < pa.count; i++){ const f = 0.84 + ((i*7919) % 23)/23*0.32; pa.setXYZ(i, pa.getX(i)*f, pa.getY(i)*f*0.9, pa.getZ(i)*f); } crownG.computeVertexNormals(); }
    const crown = new THREE.InstancedMesh(keep(crownG), keep(new THREE.MeshStandardMaterial({ roughness: 0.95 })), T.length*2), d = new THREE.Object3D(), cc = new THREE.Color();
    T.forEach(([x, y, k], i) => { const g = gy(x, y), h = 13*k, r = 4.2*k; d.position.set(x*S, g + h*0.3*S, -y*S); d.rotation.set(0, 0, 0); d.scale.set(S*k, h*0.6*S, S*k); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix);
      for (let q = 0; q < 2; q++){ d.position.set((x + (q ? 1.5 : 0)*k)*S, g + (h - r*(q ? 1.3 : 0.85))*S, -(y + (q ? -1 : 0)*k)*S); d.rotation.set(i, i*2, 0); d.scale.setScalar(r*(q ? 0.75 : 1)*S); d.updateMatrix(); crown.setMatrixAt(i*2 + q, d.matrix); crown.setColorAt(i*2 + q, cc.setRGB(0.085 + (i % 5)*0.01, 0.165 + (i % 3)*0.015, 0.055)); } });
    trunk.castShadow = crown.castShadow = true; trunk.userData.keep = crown.userData.keep = true; scene.add(trunk, crown); forest.push(crown); bareHand = [crown, T.map(([x, y, k], i) => [x, y, 13*k, 4.2*k, (i*0.618) % 1])]; }

  /* ---------- Clinton Field (soccer): grandstand along the west sideline with the press box in the middle, bleachers on the east side;
     the soccer locker room across Cullum Road on the cliff side ---------- */
  { const F = [492, 570, 841, 956], cy = (F[2] + F[3])/2, gr = [0.62, 0.63, 0.66], seat = [0.18, 0.2, 0.24];
    for (let t = 0; t < 6; t++){ const x = F[0] - 3 - t*1.6, g = gy(x, cy); box(x, cy, 0, 1, 80, 1.6, g - 1*S, g + (0.6 + t*0.75)*S, t % 2 ? seat : gr, -1); }   // west grandstand tiers
    { const x = F[0] - 9, g = gy(x, cy); box(x - 3, cy, 0, 1, 80, 1.2, g - 1*S, g + 5.2*S, gr, -1); box(x - 1.5, cy, 0, 1, 16, 5, g + 5*S, g + 8.6*S, [0.82, 0.82, 0.8], -1); box(x - 1.5, cy, 0, 1, 16.4, 5.4, g + 8.6*S, g + 9*S, [0.2, 0.22, 0.26], -1); box(x + 1.1, cy, 0, 1, 14, 0.15, g + 6*S, g + 8*S, [0.15, 0.25, 0.35], -1); }   // press box
    for (let t = 0; t < 3; t++){ const x = F[1] + 2 + t*1.5, g = gy(x, cy); box(x, cy, 0, 1, 50, 1.5, g - 1*S, g + (0.5 + t*0.7)*S, t % 2 ? seat : gr, -1); }   // east bleachers
    const L = [[600, 878], [628, 878], [628, 902], [600, 902]], g0 = Math.min(...L.map(p => gy(p[0], p[1]))), g1 = Math.max(...L.map(p => gy(p[0], p[1])));
    extrude(L, g0 - 2*S, g1 + 2*4.2*S, [0.74, 0.72, 0.68], [0.36, 0.38, 0.42], -1, false, 2); }   // locker room (2 floors)

  /* ---------- Davis Barracks: the shelf (a raised concrete deck along the north front at first-floor-window level, from the OSM
     'Davis Shelf' path), a long straight staircase and a switchback (Z) staircase up to it, and the tall open atrium in the middle ---------- */
  { const bi = D.buildings.findIndex(b => b.n === "Davis Barracks"), T = bi >= 0 && tops[bi];
    if (T){ const X0 = 54, X1 = 210, Y0 = 476.5, Y1 = 487, deck = T.yF + 0.4*S, con = [0.78, 0.77, 0.74], rail = [0.35, 0.36, 0.38]; shelfY = deck;
      for (let x = X0; x < X1; x += 12){ const xe = Math.min(X1, x + 12), gmin = Math.min(gy(x, Y1), gy(xe, Y1), gy(x, Y0)); box((x + xe)/2, (Y0 + Y1)/2, 1, 0, xe - x, Y1 - Y0, gmin - 1*S, deck, con, -1); }   // deck
      box((X0 + X1)/2, Y1 - 0.15, 1, 0, X1 - X0, 0.3, deck, deck + 1.1*S, rail, -1);   // railing
      const steps = (x, y, ux, uy, n, top, run, wid) => { for (let k = 0; k < n; k++){ const f = (k + 0.5)*run, y0 = top - (k + 1)*(top - gy(x + ux*n*run, y + uy*n*run))/n; box(x + ux*f, y + uy*f, ux, uy, run, wid, y0 - 1.2*S, y0 + 0.18*S, con, -1); } };
      steps(196, Y1, 0, 1, 18, deck, 0.9, 7);   // the long straight staircase down to the north
      { const mid = deck - (deck - gy(70, Y1 + 9))/2; steps(66, Y1, 0, 1, 9, deck, 0.9, 3.2); box(66, Y1 + 9.6, 1, 0, 6.4, 3.2, mid - 1.2*S, mid, con, -1); steps(69, Y1 + 9.6, 1, 0, 9, mid, 0.9, 3.2); }   // the Z: down, landing, then turning
      // atrium: a tall open bay through the middle of the north front, three floors high
      const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#c9c6bd"; g.fillRect(0, 0, 256, 256);
      g.fillStyle = "#1d2228"; g.fillRect(28, 20, 200, 236); g.strokeStyle = "#6d7a86"; g.lineWidth = 3; for (let x = 28; x <= 228; x += 25){ g.beginPath(); g.moveTo(x, 20); g.lineTo(x, 256); g.stroke(); } for (let y = 20; y <= 256; y += 30){ g.beginPath(); g.moveTo(28, y); g.lineTo(228, y); g.stroke(); }
      g.fillStyle = "rgba(255,214,140,.35)"; g.fillRect(40, 140, 176, 110); const tx = keep(new THREE.CanvasTexture(c)); tx.colorSpace = THREE.SRGBColorSpace;
      const at = new THREE.Mesh(keep(new THREE.PlaneGeometry(14*S, 3*4.2*S)), keep(new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 }))); at.position.set(134*S, deck + 1.5*4.2*S, -(477.2)*S); at.rotation.y = Math.PI; at.userData.keep = true; scene.add(at); } }

  // Michie Stadium: a bowl of stands around the field
  const stad = D.areas.find(a => a.k === "stadium"), stadLm = o.landmarks.findIndex(l => l.id === "stadium");
  curB = -1;
  /* Michie Stadium: turf field with yard lines and ARMY end zones (covers the graduation chairs in the photo), a 14-tier west grandstand
     with the tall press box, 10-tier east stands, a south end section, four light towers and a scoreboard */
  const MF = [-374, -318, 143, 257], MFX = (MF[0] + MF[1])/2, MFY = (MF[2] + MF[3])/2, MG = gy(MFX, MFY);
  if (stad){ const grey = [0.6, 0.61, 0.63], seat = [0.27, 0.29, 0.33], gold = [0.72, 0.6, 0.27];
    for (let t = 0; t < 14; t++) box(MF[0] - 4 - t*1.8, MFY, 0, 1, 124, 1.8, MG - 1*S, MG + (0.5 + t*0.95)*S, t % 3 === 2 ? gold : t % 2 ? seat : grey, stadLm);   // west grandstand
    { const x = MF[0] - 4 - 14*1.8 - 4; box(x, MFY, 0, 1, 70, 7, MG, MG + 14*S, grey, stadLm); box(x, MFY, 0, 1, 72, 9, MG + 14*S, MG + 22*S, [0.8, 0.8, 0.78], stadLm); box(x + 4.6, MFY, 0, 1, 66, 0.2, MG + 15.5*S, MG + 20.5*S, [0.12, 0.2, 0.3], stadLm); box(x, MFY, 0, 1, 74, 10, MG + 22*S, MG + 22.8*S, [0.2, 0.22, 0.26], stadLm); }   // press box
    for (let t = 0; t < 10; t++) box(MF[1] + 4 + t*1.8, MFY, 0, 1, 112, 1.8, MG - 1*S, MG + (0.5 + t*0.9)*S, t % 3 === 2 ? gold : t % 2 ? seat : grey, stadLm);   // east stands
    for (let t = 0; t < 6; t++) box(MFX, MF[2] - 5 - t*1.8, 1, 0, 52, 1.8, MG - 1*S, MG + (0.5 + t*0.85)*S, t % 2 ? seat : grey, stadLm);   // south end
    box(MFX, MF[3] + 16, 1, 0, 22, 2, MG + 4*S, MG + 13*S, [0.12, 0.12, 0.14], stadLm); box(MFX - 8, MF[3] + 16, 1, 0, 1, 1, MG, MG + 4*S, grey, stadLm); box(MFX + 8, MF[3] + 16, 1, 0, 1, 1, MG, MG + 4*S, grey, stadLm);   // scoreboard
    [[MF[0] - 30, MF[2] - 8], [MF[0] - 30, MF[3] + 8], [MF[1] + 24, MF[2] - 8], [MF[1] + 24, MF[3] + 8]].forEach(([x, y]) => { box(x, y, 1, 0, 1, 1, MG, MG + 34*S, grey, stadLm); box(x, y, 1, 0, 6, 1.2, MG + 34*S, MG + 37*S, [0.85, 0.85, 0.8], stadLm); });   // light towers
    const c = document.createElement("canvas"); c.width = 256; c.height = 512; const g = c.getContext("2d");
    for (let k = 0; k < 24; k++){ g.fillStyle = k % 2 ? "#3f8a3a" : "#4a9a43"; g.fillRect(0, k*512/24, 256, 512/24); }
    g.fillStyle = "#111"; g.fillRect(0, 0, 256, 43); g.fillRect(0, 469, 256, 43); g.fillStyle = "#d4af37"; g.font = "bold 30px sans-serif"; g.textAlign = "center"; g.fillText("ARMY", 128, 32); g.save(); g.translate(128, 490); g.rotate(Math.PI); g.fillText("ARMY", 0, 11); g.restore();
    g.strokeStyle = "#fff"; g.lineWidth = 2; for (let k = 0; k <= 10; k++){ const y = 43 + k*42.6; g.beginPath(); g.moveTo(6, y); g.lineTo(250, y); g.stroke(); } g.strokeRect(4, 2, 248, 508);
    g.fillStyle = "#d4af37"; g.beginPath(); g.arc(128, 256, 18, 0, 7); g.fill();
    const tx = keep(new THREE.CanvasTexture(c)); tx.colorSpace = THREE.SRGBColorSpace; const turf = new THREE.Mesh(keep(new THREE.PlaneGeometry((MF[1] - MF[0])*S, (MF[3] - MF[2])*S)), keep(new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 })));
    turf.rotation.x = -Math.PI/2; turf.position.set(MFX*S, MG + 0.25*S, -MFY*S); turf.userData.keep = true; turf.receiveShadow = true; scene.add(turf); }
  function meshOf(P, C, U, mat){ const g = keep(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
    if (U) g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m; }
  // Chapel: stepped stone buttresses at every bay line (where the picture draws the quoins), and pinnacles on the tower
  { const bi = D.buildings.findIndex(b => b.n === "Cadet Chapel"), T = bi >= 0 && tops[bi];
    if (T && !NEON){ const P = T.P, n = P.length, lm = lmOf[bi] != null ? lmOf[bi] : -1, st = [0.3, 0.3, 0.29], cap = [0.62, 0.61, 0.58]; curB = bi; let ar = 0, u = 0;
      for (let i = 0; i < n; i++){ const a = P[i], q = P[(i + 1) % n]; ar += a[0]*q[1] - q[0]*a[1]; } const sg = ar > 0 ? 1 : -1;
      for (let i = 0; i < n; i++){ const a = P[i], q = P[(i + 1) % n], L = Math.hypot(q[0] - a[0], q[1] - a[1]), ux = (q[0] - a[0])/L, uy = (q[1] - a[1])/L, nx = uy*sg, ny = -ux*sg;
        if (L > 7) for (let t = (5.5 - u % 5.5) % 5.5; t < L - 0.8; t += 5.5){ if (t < 0.8) continue; const px = a[0] + ux*t, py = a[1] + uy*t, rim = rimAt(bi, px, py, ux, uy, T.top), g0 = gy(px, py); if (rim < g0 + 6*S) continue;
          const h1 = g0 + (rim - g0)*0.55, h2 = rim - 1.2*S;   // two steps, each with a light sloped cap
          box(px + nx*0.95, py + ny*0.95, ux, uy, 1.5, 1.9, T.lo, h1, st, lm); box(px + nx*1.05, py + ny*1.05, ux, uy, 1.7, 2.1, h1, h1 + 0.5*S, cap, lm);
          box(px + nx*0.55, py + ny*0.55, ux, uy, 1.2, 1.1, h1, h2, st, lm); box(px + nx*0.6, py + ny*0.6, ux, uy, 1.4, 1.3, h2, h2 + 0.6*S, cap, lm); }
        u += L; }
      const tw = (RS[bi] || []).reduce((m, t) => !m || t.z(t.x0, t.y0) > m.z(m.x0, m.y0) ? t : m, null);   // the tower: the highest roof section
      if (tw){ const zt = tw.z((tw.x0 + tw.x1)/2, (tw.y0 + tw.y1)/2)*S; [[tw.x0, tw.y0], [tw.x1, tw.y0], [tw.x1, tw.y1], [tw.x0, tw.y1]].forEach(([px, py]) => { const cx = px + (px === tw.x0 ? 0.9 : -0.9), cy = py + (py === tw.y0 ? 0.9 : -0.9);
        box(cx, cy, 1, 0, 1.4, 1.4, zt - 1*S, zt + 3.2*S, cap, lm); box(cx, cy, 1, 0, 0.8, 0.8, zt + 3.2*S, zt + 5*S, cap, lm); }); }
      curB = -1; } }
  const walls = meshOf(wp, wc, wu, wallMat), roofs = meshOf(rp, rc, null, roofMat); walls.userData.lm = wl; roofs.userData.lm = rl;
  const styleWalls = Object.values(styleSets).filter(s => s.p.length).map(s => { const [t, tg] = facade(s.kind); s.mat = keep(new THREE.MeshStandardMaterial({ map: t, emissiveMap: tg, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }));
    const m = meshOf(s.p, s.c, s.u, s.mat); m.userData.lm = s.l; m.userData.keep = true; return m; });
  let photoRoofs = null, photoRoofMat = null;
  if (qp.length){ photoRoofMat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); if (aerial) aerial.roof(photoRoofMat, S);
    photoRoofs = meshOf(qp, qc, null, photoRoofMat); photoRoofs.geometry.setAttribute("aLean", new THREE.Float32BufferAttribute(qs, 4)); photoRoofs.userData.lm = ql; photoRoofs.userData.keep = true; }
  if (hp.length){ const hw = meshOf(hp, hc, hu, houseMat); hw.userData.lm = hl; }
  const edgeOf = T => { const pts = [], n = T.P.length; for (let k = 0; k < n; k++){ const a = T.P[k], b = T.P[(k + 1) % n]; pts.push(a[0]*S, T.top + 0.02, -a[1]*S, b[0]*S, T.top + 0.02, -b[1]*S, a[0]*S, T.lo, -a[1]*S, a[0]*S, T.top, -a[1]*S); } return pts; };
  if (NEON){ const groups = { barracks: [], hall: [], house: [] }; D.buildings.forEach(b => { const T = tops[b.i]; if (T) groups[b.k].push(...edgeOf(T)); });
    [["barracks", 0x9a3f8e], ["hall", 0x3f8f9c], ["house", 0x8a6a3a]].forEach(([k, c]) => { const g = keep(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(groups[k], 3));
      const l = new THREE.LineSegments(g, keep(new THREE.LineBasicMaterial({ color: c, toneMapped: false }))); l.userData.keep = true; scene.add(l); }); }

  /* ---------- bare winter trees: crossed pictures of real-looking branches (3 side views + 1 from above), drawn once ---------- */
  const bareMat = (() => { const C = 1024, H2 = C/2, c = document.createElement("canvas"); c.width = c.height = C; const x = c.getContext("2d"); let q = 11; const rnd = () => (q = (q*16807) % 2147483647)/2147483647;
    x.fillStyle = "#000"; x.fillRect(0, 0, C, C); x.strokeStyle = "#fff"; x.lineCap = "round";
    const limb = (px, py, a, len, w, n, up) => { let cx = px, cy = py; const seg = 4;   // a slightly crooked limb that splits into thinner ones
      for (let i = 0; i < seg; i++){ a += (rnd() - 0.5)*0.26 + (up ? (-Math.PI/2 - a)*0.05 : 0); const nx = cx + Math.cos(a)*len/seg, ny = cy + Math.sin(a)*len/seg; x.lineWidth = Math.max(1, w*(1 - i/seg*0.35)); x.beginPath(); x.moveTo(cx, cy); x.lineTo(nx, ny); x.stroke(); cx = nx; cy = ny;
        if (n > 1 && i > 0 && rnd() < 0.4) limb(cx, cy, a + (rnd() < 0.5 ? -1 : 1)*(0.4 + rnd()*0.55), len*(0.42 + rnd()*0.2), w*0.5, n - 2, up); }
      if (n > 0){ const k = 2 + (rnd() < 0.45 ? 1 : 0); for (let i = 0; i < k; i++) limb(cx, cy, a + (i - (k - 1)/2)*(0.62 + rnd()*0.25) + (rnd() - 0.5)*0.22, len*(0.66 + rnd()*0.16), w*0.6, n - 1, up); } };
    for (let t = 0; t < 4; t++){ const ox = (t % 2)*H2, oy = (t >> 1)*H2; x.save(); x.beginPath(); x.rect(ox + 5, oy + 5, H2 - 10, H2 - 4 - (t < 3 ? 1 : 6)); x.clip();
      if (t < 3) limb(ox + H2/2, oy + H2 + 4, -Math.PI/2, H2*(0.27 + t*0.02), 18, 6, true); else for (let i = 0; i < 7; i++) limb(ox + H2/2, oy + H2/2, i*0.9 + rnd()*0.4, H2*0.16, 7, 3, false);
      x.restore(); }
    const t = keep(new THREE.CanvasTexture(c)); t.anisotropy = 4;
    // Soft edges without sorting (alpha to coverage): far away, twigs blend into a see-through haze. The blend keeps the canvas itself solid, so the page can't show through
    const soft = !NEON, m = keep(new THREE.MeshLambertMaterial({ alphaMap: t, alphaTest: soft ? 0.06 : 0.3, side: THREE.DoubleSide, alphaToCoverage: soft,
      ...(soft ? { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : {}) }));
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader
      .replace("#include <alphamap_fragment>", "#include <alphamap_fragment>\n{ vec2 tc = vAlphaMapUv*1024.0, dx = dFdx(tc), dy = dFdy(tc); float lod = max(0.0, 0.5*log2(max(dot(dx, dx), dot(dy, dy)))); diffuseColor.a = min(1.0, diffuseColor.a*(1.0 + 0.22*min(lod, 3.0))); }")   // a small boost, so thin twigs don't disappear
      .replace("#include <normal_fragment_begin>", "float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;"); };   // light both sides the same
    return m; })();
  const bareGeo = (() => { const p = [], uv = [], ix = [], quad = (P, t) => { const b = p.length/3, u = (t % 2)*0.5, v = 1 - ((t >> 1) + 1)*0.5; P.forEach(a => p.push(...a)); uv.push(u, v, u + 0.5, v, u + 0.5, v + 0.5, u, v + 0.5); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (let i = 0; i < 3; i++){ const a = i*Math.PI/3, c = Math.cos(a), s = Math.sin(a); quad([[-c, 0, -s], [c, 0, s], [c, 1, s], [-c, 1, -s]], i); }
    quad([[-0.71, 0.62, 0.71], [0.71, 0.62, 0.71], [0.71, 0.62, -0.71], [-0.71, 0.62, -0.71]], 3);   // 0.71: its corners stay inside the crown circle
    const g = keep(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); return g; })();
  // list: [x, y, height, crown radius, 0-1 variation]. Same size as the summer tree, so it clears buildings too
  function plantBare(list){ const m = new THREE.InstancedMesh(bareGeo, bareMat, list.length), d = new THREE.Object3D(), c = new THREE.Color();
    list.forEach(([x, y, h, r, v], i) => { d.position.set(x*S, gy(x, y), -y*S); d.rotation.set(0, v*6.283, 0); d.scale.set(r*1.18*S, h*S, r*1.18*S); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
      const k = 0.8 + ((v*37) % 1)*0.45; m.setColorAt(i, NEON ? c.setRGB(0.07, 0.06, 0.1) : c.setRGB(0.128*k, 0.112*k, 0.098*k)); });
    m.castShadow = !PHONE; m.receiveShadow = false; m.visible = false; m.userData.keep = true; scene.add(m); return m; }
  const pineGeo = (() => { const p = [], N = 9;   // layered boughs that get shorter toward the top (height 1, radius 1)
    for (let t = 0; t < 6; t++){ const y0 = 0.1 + t*0.135, top = Math.min(1, y0 + 0.3), r = 1 - t*0.155;
      for (let i = 0; i < N; i++){ const q = k => { const a = (k % N)/N*6.283 + t*0.37, f = r*(0.8 + (((k % N)*7 + t*5) % 9)/9*0.34); return [Math.cos(a)*f, y0 - (((k % N)*5 + t*3) % 4)*0.012, Math.sin(a)*f]; }, a = q(i), b = q(i + 1); p.push(0, top, 0, ...b, ...a); } }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; })();

  if (bareHand) bareTwins.push([bareHand[0], plantBare(bareHand[1])]);
  /* ---------- trees on the open hillsides ---------- */
  const plantLidar = T => { const step = PHONE ? 2 : 1, n = Math.ceil(T.length/4/step), d = new THREE.Object3D(), c = new THREE.Color();
    const crownG = new THREE.IcosahedronGeometry(1, PHONE ? 0 : 1); { const pa = crownG.attributes.position; for (let i = 0; i < pa.count; i++){ const f = 0.8 + ((i*7919) % 23)/23*0.4; pa.setXYZ(i, pa.getX(i)*f, pa.getY(i)*f*0.9, pa.getZ(i)*f); } crownG.computeVertexNormals(); }
    const leaves = new THREE.InstancedMesh(keep(crownG), keep(new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true })), n);
    const pines = new THREE.InstancedMesh(pineGeo, keep(new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true, side: THREE.DoubleSide })), n);
    const trunks = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.18, 0.3, 1, 5)), keep(new THREE.MeshStandardMaterial({ color: 0x5a5048, roughness: 1 })), n);
    let nl = 0, np = 0, nt = 0; const bare = [];
    for (let k = 0; k < n; k++){ const j = k*step*4, x = T[j]/10, y = T[j + 1]/10, h = T[j + 2]/10, cr = Math.abs(T[j + 3])/10; if (!(map.heightAt(x, y) >= 1.2)) continue;
      if (handTrees.some(t => Math.hypot(t[0] - x, t[1] - y) < 6)) continue;
      const r1 = (((T[j]*73856093) ^ (T[j + 1]*19349663)) >>> 0) % 1000/1000, g = gy(x, y), pine = T[j + 3] < 0;   // negative crown = a real evergreen, found in the infrared photo (campus/src/aerial_trees.py)
      d.rotation.set(0, r1*6.28, 0);
      if (pine){ d.position.set(x*S, g, -y*S); d.scale.set(cr*S, h*S, cr*S); d.updateMatrix(); pines.setMatrixAt(np, d.matrix); pines.setColorAt(np++, c.setRGB(0.026 + r1*0.016, 0.058 + r1*0.026, 0.034 + r1*0.012)); }
      else { bare.push([x, y, h, cr, r1]); const ch = Math.min(h*0.42, Math.max(cr, h*0.3));   // half the crown height: tall trees get a taller crown, never a wider one
        d.position.set(x*S, g + (h - ch)*S, -y*S); d.scale.set(cr*S, ch*S, cr*S); d.updateMatrix(); leaves.setMatrixAt(nl, d.matrix); leaves.setColorAt(nl++, c.setRGB(0.075 + r1*0.055, 0.145 + r1*0.07, 0.045 + r1*0.025)); }
      if (!PHONE){ const th = h*0.5; d.position.set(x*S, g + th*0.5*S, -y*S); d.scale.set(S, th*S, S); d.updateMatrix(); trunks.setMatrixAt(nt++, d.matrix); } }
    leaves.count = nl; pines.count = np; trunks.count = nt;
    [leaves, pines, trunks].forEach(m => { m.castShadow = !PHONE; m.receiveShadow = true; m.userData.keep = true; m.visible = !tilesOn; scene.add(m); }); pines.userData.evergreen = true; forest.push(leaves, pines); bareTwins.push([leaves, plantBare(bare)]);
    if (worldReady) world.apply(); renderer.shadowMap.needsUpdate = true; invalidate(); };

  /* ---------- extras: monuments, flagpole, South Dock, signposts, accent outlines ---------- */
  const accent = keep(new THREE.MeshStandardMaterial({ color: 0xe0243c, emissive: 0xe0243c, emissiveIntensity: 0.4, roughness: 0.6 })), stone = keep(new THREE.MeshStandardMaterial({ color: 0xcfcabd, roughness: 0.9 }));
  const picks = [];
  function add(geo, mat, x, y, up, shadow){ const m = new THREE.Mesh(keep(geo), mat); m.position.copy(V(x, y, up)); m.castShadow = shadow !== false; scene.add(m); return m; }
  function pick(l, r, hh){ const m = add(new THREE.CylinderGeometry(r*S, r*S, hh*S, 8), stone, l.x, l.y, hh/2, false); m.visible = false; m.userData.id = l.id; picks.push(m); }
  D.nodes.forEach(n => { if (false && /Monument|Chain/.test(n.n)){ const big = n.n === "Battle Monument"; add(new THREE.CylinderGeometry((big ? 1.6 : 0.9)*S, (big ? 2.2 : 1.4)*S, (big ? 22 : 7)*S, 8), stone, n.p[0], n.p[1], big ? 11 : 3.5);
      if (big) add(new THREE.SphereGeometry(2*S, 10, 8), accent, n.p[0], n.p[1], 23.5); }
    if (false && n.n === "Flagpole"){ add(new THREE.CylinderGeometry(0.35*S, 0.35*S, 34*S, 5), stone, n.p[0], n.p[1], 17); add(new THREE.BoxGeometry(9*S, 5*S, 0.3*S), accent, n.p[0] + 4.6, n.p[1], 31); } });
  o.landmarks.forEach(l => {
    if (l.id === "trophy") pick(l, 26, 30);
    if (l.id === "stadium") pick(l, 60, 6);
    if (l.id === "dock"){ add(new THREE.BoxGeometry(80*S, 2.5*S, 10*S), stone, l.x + 45, l.y, 1.2); add(new THREE.BoxGeometry(14*S, 5*S, 5*S), accent, l.x + 70, l.y, 3.5); pick(l, 45, 14); }
    if (l.sign) signpost(l);
  });
  // direction signposts: a black iron post with a gold cap and finial, and an arrow-shaped black board with a gold edge
  // that points off the map toward the real place (away from the cadet area)
  function signpost(l){
    const g0 = gy(l.x, l.y), dir = Math.atan2(l.y - 620, l.x - 160), grp = new THREE.Group(); grp.position.set(l.x*S, g0, -l.y*S); grp.userData.keep = true;
    const iron = keep(new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.45, metalness: 0.6 })), gold = keep(new THREE.MeshStandardMaterial({ color: 0xc9a54a, roughness: 0.35, metalness: 0.8, emissive: 0x3a2a08 }));
    const m = (geo, mat, y) => { const k = new THREE.Mesh(keep(geo), mat); k.position.y = y*S; k.castShadow = true; grp.add(k); return k; };
    m(new THREE.CylinderGeometry(1.4*S, 1.8*S, 1.2*S, 12), iron, 0.6); m(new THREE.CylinderGeometry(0.55*S, 0.65*S, 30*S, 10), iron, 15);
    m(new THREE.CylinderGeometry(1*S, 1*S, 0.8*S, 12), gold, 30.4); m(new THREE.SphereGeometry(1*S, 12, 10), gold, 31.6);
    const arrow = (L, H, T) => { const sh = new THREE.Shape(); sh.moveTo(0, -H/2); sh.lineTo(L - H*0.6, -H/2); sh.lineTo(L, 0); sh.lineTo(L - H*0.6, H/2); sh.lineTo(0, H/2); sh.lineTo(0, -H/2);
      const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }); g.translate(-1.2, 0, -T/2); g.scale(S, S, S); return g; };
    const board = new THREE.Group(); board.position.y = 23*S; board.rotation.y = dir; grp.add(board);
    const edge = new THREE.Mesh(keep(arrow(26, 8.4, 0.5)), gold), face = new THREE.Mesh(keep(arrow(25, 7, 0.9)), iron); face.position.x = 0.3*S; edge.castShadow = true; board.add(edge, face);
    scene.add(grp); pick(l, 18, 34);
  }
  const lineBase = keep(new THREE.LineBasicMaterial({ color: 0xe0243c })), outlines = {};
  o.landmarks.forEach((l, i) => { const t = l.bi != null && tops[l.bi]; if (!t) return; const pts = [], n = t.P.length;
    for (let k = 0; k < n; k++){ const a = t.P[k], b = t.P[(k + 1) % n];
      if (RS[l.bi]){ const L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.max(1, Math.ceil(L/2)), ux = (b[0] - a[0])/(L || 1), uy = (b[1] - a[1])/(L || 1); let py = null;   // follow the real roof edge
        for (let q = 0; q < N; q++){ const s0 = q*L/N, s1 = (q + 1)*L/N, sm = (s0 + s1)/2, y = rimAt(l.bi, a[0] + ux*sm, a[1] + uy*sm, ux, uy, t.top) + 0.02, X = v => (a[0] + ux*v)*S, Z = v => -(a[1] + uy*v)*S;
          if (py != null && Math.abs(py - y) > 0.01) pts.push(X(s0), py, Z(s0), X(s0), y, Z(s0)); if (!q) pts.push(X(0), t.lo, Z(0), X(0), y, Z(0)); pts.push(X(s0), y, Z(s0), X(s1), y, Z(s1)); py = y; } continue; }
      pts.push(a[0]*S, t.top + 0.02, -a[1]*S, b[0]*S, t.top + 0.02, -b[1]*S, a[0]*S, t.lo, -a[1]*S, a[0]*S, t.top, -a[1]*S); }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); const ln = new THREE.LineSegments(g, lineBase); ln.visible = !!l.mine; scene.add(ln); outlines[l.id] = { ln, mine: !!l.mine }; });

  function retheme(){
    paintGround(); slabMat.color.set(dark() && !tilesOn ? 0x0b0c10 : 0xcfd2d6);   // only the base under the map follows the site theme; the light follows the real time of day (world.apply)
    renderer.shadowMap.needsUpdate = true; invalidate(); if (worldReady) world.apply();
  }

  /* ---------- camera rig ---------- */
  const c0 = V(380, 660, 0), HOME = { tx: c0.x, ty: c0.y, tz: c0.z, az: 1.2, pol: 1.0, dist: 86 };
  const c1 = V(330, 560, 0), HOME3D = { tx: c1.x, ty: c1.y, tz: c1.z, az: 1.15, pol: 1.08, dist: 58 };   // real tiles: low and angled, like tilting Google Earth
  const cur = Object.assign({}, HOME);
  let tween = null, raf = 0, active = true, dead = false, atHome = true, vw = 1, vh = 1;
  const ease = t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2;
  const homeFor = () => { const H = tilesOn ? HOME3D : HOME; return Object.assign({}, H, { dist: H.dist*Math.max(1, 1.7/(vw/vh)) }); };
  function applyCam(){ const s = Math.sin(cur.pol); cam.position.set(cur.tx + cur.dist*s*Math.sin(cur.az), cur.ty + cur.dist*Math.cos(cur.pol), cur.tz + cur.dist*s*Math.cos(cur.az)); cam.lookAt(cur.tx, cur.ty, cur.tz); }
  function fly(to, dur, done, curve){ if (tween && tween.done){ const d = tween.done; tween = null; d(); }
    if (!dur){ Object.assign(cur, to); tween = null; invalidate(); if (done) done(); return; }
    tween = { from: Object.assign({}, cur), to, t0: performance.now(), dur, done, curve, frames: 0, slowMs: 0 }; invalidate(); }
  function skip(){ if (!tween) return; const t = tween; tween = null; Object.assign(cur, t.to); invalidate(); if (t.done) t.done(); }

  /* ---------- labels ---------- */
  const v = new THREE.Vector3();
  function placeLabels(){
    const L = o.landmarks.map(l => { v.copy(V(l.x, l.y, (l.h || 0) + 10)).project(cam); let x = (v.x*0.5 + 0.5)*vw, y = (-v.y*0.5 + 0.5)*vh; if (v.z > 1){ x = vw - x; y = vh + 100; } return { l, x, y, sx: x, sy: y }; });
    const sm = vw < 700, lw = sm ? 92 : 196, lh = sm ? 16 : 32, mg = sm ? 46 : 100, clamp = q => { q.sx = Math.min(vw - mg, Math.max(mg, q.sx)); q.sy = Math.min(vh - 8, Math.max(sm ? 60 : q.sx < 470 ? 170 : 96, q.sy)); };   // phones: small labels, small gaps
    L.forEach(clamp);
    for (let it = 0; it < 40; it++){ let moved = false;   // nudge overlapping labels apart
      for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++){ const p = L[a], q = L[b], dx = q.sx - p.sx, dy = q.sy - p.sy, ox = lw - Math.abs(dx), oy = lh - Math.abs(dy);
        if (ox > 0 && oy > 0){ moved = true; if (ox < oy){ const m = ox/2*(dx < 0 ? -1 : 1); p.sx -= m; q.sx += m; } else { const m = oy/2*(dy < 0 ? -1 : 1); p.sy -= m; q.sy += m; } } }
      L.forEach(clamp); if (!moved) break; }
    L.forEach(q => o.place(q.l.id, q.sx, q.sy, true, Math.abs(q.sx - q.x) > 90 || Math.abs(q.sy - q.y) > 90));
    o.minor.forEach((m, i) => { v.copy(V(m.x, m.y, m.h + 5)).project(cam); const x = (v.x*0.5 + 0.5)*vw, y = (-v.y*0.5 + 0.5)*vh; o.placeMinor(i, x, y, false && v.z < 1 && x > 30 && x < vw - 30 && y > 60 && y < vh - 10); });
  }

  /* ---------- draw only when needed. Neon look renders through a bloom (glow) pass ---------- */
  let composer = null; const draw = () => { syncHouse(); composer ? composer.render() : renderer.render(scene, cam); };
  if (NEON) import("/vendor/post.module.min.js?v=20261119d").then(P => { if (dead) return; composer = new P.EffectComposer(renderer); composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PHONE ? 1 : 1.5));
    composer.addPass(new P.RenderPass(scene, cam)); composer.addPass(new P.UnrealBloomPass(new THREE.Vector2(vw/2, vh/2), PHONE ? 0.22 : 0.32, 0.35, 0.6)); composer.addPass(new P.OutputPass()); composer.setSize(vw, vh); invalidate(); }).catch(() => {});
  let watched = false, lastT = 0;
  function frame(now){
    raf = 0; if (dead || !active) return;
    if (tween){ const k = Math.min(1, (now - tween.t0)/tween.dur), q = (tween.curve || ease)(k), f = tween.from, t = tween.to;
      for (const key in t) cur[key] = f[key] + (t[key] - f[key])*q;
      if (lastT && tween.frames++ > 4) tween.slowMs += now - lastT;
      if (o.watch && !watched && tween.frames > 34){ watched = true; if (tween.slowMs/(tween.frames - 5) > 45){ if (tween.done) tween.done(); tween = null; o.onSlow(); return; } }
      if (k >= 1){ const d = tween.done; tween = null; if (d) d(); } }
    lastT = tween ? now : 0;
    applyCam(); if (aerial && !tween && !tilesOn) aerial.focus(cur.tx/S, -cur.tz/S, cur.dist); if (tiles){ cam.updateMatrixWorld(); tiles.update(); } draw(); placeLabels();
    if (tiles && tiles.stats.downloading + tiles.stats.parsing > 0) tilesAct = now;
    const busy = tiles && now - tilesAct < 2500;   // the tile loader only asks for the next, sharper pieces when update() runs, so keep running until it settles
    world.step(now); life.step(now); movers.step(now); sky.step(now); events.step(now); rip.offset.set(now*0.000011, now*0.000007);
    if (tween || busy || world.live() || life.on) raf = requestAnimationFrame(frame);
  }
  function invalidate(){ if (!raf && active && !dead) raf = requestAnimationFrame(frame); }
  function resize(){ const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return; vw = r.width; vh = r.height; renderer.setSize(vw, vh, false); cam.aspect = vw/vh; cam.updateProjectionMatrix();
    if (tiles) tiles.setResolutionFromRenderer(cam, renderer); if (composer) composer.setSize(vw, vh);
    if (atHome && !tween) Object.assign(cur, homeFor()); invalidate(); }
  const ro = "ResizeObserver" in window ? new ResizeObserver(resize) : null; if (ro) ro.observe(stage); else addEventListener("resize", resize);

  /* ---------- hover, click, drag ---------- */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let hot = null, drag = null, overName = null;
  function pickAt(ev){ const r = canvas.getBoundingClientRect(); ptr.set(((ev.clientX - r.left)/r.width)*2 - 1, -((ev.clientY - r.top)/r.height)*2 + 1); ray.setFromCamera(ptr, cam);
    picks.forEach(p => { p.visible = true; }); const hit = ray.intersectObjects([walls, roofs].concat(styleWalls, photoRoofs ? [photoRoofs] : [], picks), false)[0]; picks.forEach(p => { p.visible = false; });
    overName = null; if (!hit) return null; if (hit.object.userData.id) return hit.object.userData.id; const arr = hit.object.userData.lm, i = arr[hit.faceIndex], bi = arr.b[hit.faceIndex];
    if (i < 0 && bi >= 0) overName = D.buildings[bi].n; return i >= 0 ? o.landmarks[i].id : null; }
  function highlight(id){ if (id === hot) return; hot = id; for (const k in outlines) outlines[k].ln.visible = !tilesOn && (outlines[k].mine || k === id); invalidate(); }
  const touches = new Map(); let pinch = null;
  const pinchState = () => { const [a, b] = [...touches.values()]; return { d: Math.max(10, Math.hypot(b[0] - a[0], b[1] - a[1])), a: Math.atan2(b[1] - a[1], b[0] - a[0]), mx: (a[0] + b[0])/2, my: (a[1] + b[1])/2 }; };
  const L = (el, evn, fn, opt) => { el.addEventListener(evn, fn, opt); return () => el.removeEventListener(evn, fn, opt); };
  const off = [
    L(canvas, "pointerdown", ev => { touches.set(ev.pointerId, [ev.clientX, ev.clientY]); if (touches.size === 2){ drag = null; pinch = pinchState(); return; } if (tween) return; drag = { x: ev.clientX, y: ev.clientY, moved: 0, id: ev.pointerId, rot: ev.button === 2 || ev.shiftKey || ev.ctrlKey || ev.altKey }; }),   // drag = move around; right-drag or Shift-drag = turn/tilt
    L(canvas, "contextmenu", ev => ev.preventDefault()),
    L(canvas, "pointermove", ev => {
      if (touches.has(ev.pointerId)) touches.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (pinch && touches.size === 2){ const p2 = pinchState(); zoom(pinch.d/p2.d); cur.az += p2.a - pinch.a; cur.pol = Math.min(tilesOn ? 1.5 : 1.4, Math.max(0.3, cur.pol - (p2.my - pinch.my)*0.004));
        pan(p2.mx - pinch.mx, 0); pinch = p2; atHome = false; invalidate(); return; }   // two fingers: pinch = zoom, twist = turn, slide up/down = tilt
      if (drag && drag.id === ev.pointerId){ const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = ev.clientX; drag.y = ev.clientY;
        if (drag.moved > 5){ if (!drag.cap){ drag.cap = true; try{ canvas.setPointerCapture(ev.pointerId); }catch(x){} } if (drag.rot){ cur.az -= dx*0.005; cur.pol = Math.min(tilesOn ? 1.5 : 1.4, Math.max(0.3, cur.pol - dy*0.003)); } else pan(dx, dy); atHome = false; invalidate(); } return; }
      if (ev.pointerType === "mouse" && !tween){ const id = pickAt(ev); if (o.tip) o.tip(overName, ev.clientX, ev.clientY); if (id !== hot){ highlight(id); o.onHover(id); } } }),
    L(canvas, "pointerup", ev => { touches.delete(ev.pointerId); if (pinch){ if (touches.size < 2) pinch = null; drag = null; return; } const d = drag; drag = null; if (d && d.moved <= 5 && !tween){ const id = pickAt(ev); if (id) o.onOpen(id); else if (overName) showCard(overName); } }),
    L(canvas, "pointercancel", ev => { touches.delete(ev.pointerId); pinch = null; drag = null; }),
    L(canvas, "pointerleave", () => { if (o.tip) o.tip(null); if (hot){ highlight(null); o.onHover(null); } }),
    L(canvas, "wheel", ev => { if (tween) return; ev.preventDefault(); zoomAt(1 + Math.max(-0.3, Math.min(0.3, ev.deltaY*0.0015)), ev); }, { passive: false }),   // scroll = zoom toward the cursor
    L(document, "keydown", ev => { if (!active || /input|textarea|select/i.test(ev.target.tagName)) return; const k = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40], a: [-40, 0], d: [40, 0], w: [0, -40], s: [0, 40] }[ev.key]; if (k){ pan(-k[0], -k[1]); atHome = false; invalidate(); } }),   // arrows / WASD move around
    L(document, "visibilitychange", () => { if (!document.hidden) invalidate(); })
  ];
  /* ---------- building info cards: tap/click a named building for a game-style card; the building lights up */
  const INFO = { "Washington Hall": ["Dining hall", "The cadet mess. All 4,400 cadets eat lunch here at the same time, run from the Poop Deck."], "Cadet Chapel": ["Chapel", "Gothic chapel on the hill (1910) with one of the largest church organs in the world."],
    "Thayer Hall": ["Academic", "The old riding hall, now classrooms. The math department is on the 2nd floor on the river side."], "Bartlett Hall": ["Academic", "Science center: physics, chemistry and engineering labs."],
    "Jefferson Hall Library": ["Library", "The library and learning center at the edge of the Plain."], "Taylor Hall": ["Headquarters", "Superintendent's headquarters, with the big tower."], "Mahan Hall": ["Academic", "Engineering and social sciences departments, high above the river."],
    "Eisenhower Hall": ["Theater", "Ike Hall: the big theater and club on the river."], "Arvin Gymnasium": ["Gym", "Arvin Cadet Physical Development Center: the gym, pools and the IOCT."], "Cullum Hall": ["Memorial hall", "Ballroom and memorial hall on the bluff above the river."],
    "Holleder Center": ["Arena", "Army hockey and basketball arena."], "Thayer Hotel": ["Hotel", "The historic hotel just inside Thayer Gate."] };
  let card = null, cardLine = null, pin = null;
  function showCard(name){ const b = D.buildings.find(q => q.n === name), T = b && tops[b.i]; if (!b) return; const typ = (INFO[name] || [])[0] || (/Barracks/.test(name) ? "Barracks" : b.k === "house" ? "Housing" : "Academic / support"), txt = (INFO[name] || [])[1] || (/Barracks/.test(name) ? "Cadet barracks: rooms for the companies of a regiment." : "Part of the U.S. Military Academy at West Point.");
    if (card) card.remove(); card = document.createElement("div"); card.className = "bcard"; card.innerHTML = '<button type="button" class="bc-x" aria-label="Close">×</button><span class="bc-t"></span><b class="bc-n"></b><p class="bc-d"></p>';
    card.querySelector(".bc-t").textContent = typ; card.querySelector(".bc-n").textContent = name; card.querySelector(".bc-d").textContent = txt; stage.appendChild(card);
    card.querySelector(".bc-x").onclick = () => { card.remove(); card = null; if (cardLine){ cardLine.removeFromParent(); cardLine = null; } invalidate(); };
    if (cardLine) cardLine.removeFromParent(); if (T){ const g = keep(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(edgeOf(T), 3)); cardLine = new THREE.LineSegments(g, keep(new THREE.LineBasicMaterial({ color: 0xffffff, toneMapped: false }))); cardLine.userData.keep = true; scene.add(cardLine); } invalidate(); }
  function zoom(f){ cur.dist = Math.min(230, Math.max(tilesOn ? 1.6 : 9, cur.dist*f)); atHome = false; invalidate(); }
  // move the point the camera looks at across the ground, so you can go anywhere on the map (stays inside the map edges)
  function pan(dx, dy){ const k = 2*cur.dist*Math.tan(cam.fov*Math.PI/360)/Math.max(1, vh), sa = Math.sin(cur.az), ca = Math.cos(cur.az);
    cur.tx -= (ca*dx + sa*dy)*k; cur.tz -= (-sa*dx + ca*dy)*k;
    cur.tx = Math.min(BB.x1*S, Math.max(BB.x0*S, cur.tx)); cur.tz = Math.min(-BB.y0*S, Math.max(-BB.y1*S, cur.tz)); cur.ty = gy(cur.tx/S, -cur.tz/S); }
  // zoom toward whatever is under the mouse, not just the middle of the screen
  const zp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), zr = new THREE.Raycaster(), zv = new THREE.Vector2(), zh = new THREE.Vector3();
  function zoomAt(f, ev){ const before = cur.dist; zoom(f); const r = canvas.getBoundingClientRect(); zv.set(((ev.clientX - r.left)/r.width)*2 - 1, -((ev.clientY - r.top)/r.height)*2 + 1);
    applyCam(); cam.updateMatrixWorld(); zr.setFromCamera(zv, cam); zp.constant = -cur.ty; if (!zr.ray.intersectPlane(zp, zh)) return; const m = 1 - cur.dist/before;
    cur.tx += (zh.x - cur.tx)*m; cur.tz += (zh.z - cur.tz)*m; cur.ty = gy(cur.tx/S, -cur.tz/S); invalidate(); }

  /* ---------- Google Photorealistic 3D Tiles: the real look. The model above stays underneath as the fallback
     (no key, low-power/data-saver, quota used up, or any load error) and stays invisible-but-pickable for hovers. ---------- */
  let tiles = null, tilesOn = false, credit = null, tilesAct = 0, hold = null, calib = 0;
  renderer.localClippingEnabled = true;   // Google's ground is cut to our map block (less to draw, same area as the built-in map)
  const CLIP = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -BB.x0*S), new THREE.Plane(new THREE.Vector3(-1, 0, 0), BB.x1*S), new THREE.Plane(new THREE.Vector3(0, 0, 1), BB.y1*S), new THREE.Plane(new THREE.Vector3(0, 0, -1), -BB.y0*S)];
 const tileMats = new Set();
  const own = scene.children.filter(c => (c.isMesh || c.isInstancedMesh) && !c.userData.keep && !picks.includes(c) && c !== walls && c !== roofs);   // Google has no 3D buildings here, so ours stay
  function showOwn(on){ own.forEach(c => { c.visible = on; }); renderer.shadowMap.needsUpdate = true; }
  function stopTiles(why){ if (!tiles) return; console.warn("Google 3D tiles off, using the built-in map:", why);
    tiles.group.parent && tiles.group.parent.removeFromParent(); tiles.dispose(); tiles = null; tilesOn = false; if (aerial) aerial.hide(false); tileMats.clear(); retheme();
    if (credit){ credit.remove(); credit = null; } treeMeshes.forEach(m => m.removeFromParent()); showOwn(true); for (const k in outlines) outlines[k].ln.visible = outlines[k].mine; if (atHome) fly(homeFor(), 600); invalidate(); }
  // Google's ground and our terrain come from different surveys: measure the height gap at ~150 open-ground points and shift the
  // tiles so the two agree. Then our buildings (built on our terrain) sit exactly on Google's ground. Re-run as sharper tiles arrive.
  function calibrate(){
    if (!tiles || !hold || calib >= 3) return;
    const rc = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0), grid = map.busyGrid(), diffs = []; hold.updateMatrixWorld(true);
    for (let j = 0; j < 14; j++) for (let i = 0; i < 12; i++){ const x = -700 + i*140, y = -700 + j*150;
      if (map.heightAt(x, y) < 2 || grid.busy(x, y)) continue;
      rc.set(new THREE.Vector3(x*S, 600, -y*S), dn); const hit = rc.intersectObject(tiles.group, true)[0]; if (hit) diffs.push(gy(x, y) - hit.point.y); }
    if (diffs.length < 15) return;
    diffs.sort((a, b) => a - b); const med = diffs[diffs.length >> 1], iqr = diffs[(diffs.length*3) >> 2] - diffs[diffs.length >> 2];
        if (Math.abs(med) > 60*S || iqr > 12*S) return;   // still the rough first-pass globe: wait for the detailed ground
    calib++; hold.position.y += med; hold.updateMatrixWorld(true);
    renderer.shadowMap.needsUpdate = true; invalidate();
  }
  /* 3D trees where the trees really are: look straight down at Google's photo once it is sharp, find tree canopy (dark green,
     darker than lawns), and grow a leafy 3D tree there, tinted with the photo's own color. Skips buildings, roads, fields and lawns. */
  let planted = false, treeMeshes = [], treeTries = 0;
  function plantTrees(){
    if (!tiles || planted || ++treeTries < 4) return; planted = true;   // wait for a few loading rounds so the photo is sharp
    const phone = matchMedia("(pointer: coarse)").matches, R = phone ? 480 : 760, CX = 200, CY = 620, STEP = phone ? 8 : 5.5;
    const N = 1024, X0 = CX - R, Y0 = CY - R, W2 = 2*R, rt = new THREE.WebGLRenderTarget(N, N), buf = new Uint8Array(N*N*4);
    const oc = new THREE.OrthographicCamera(-R*S, R*S, R*S, -R*S, 1, 2000); oc.position.set(CX*S, 900, -CY*S); oc.up.set(0, 0, -1); oc.lookAt(CX*S, 0, -CY*S); oc.updateMatrixWorld();
    const vis = scene.children.map(c => c.visible); scene.children.forEach(c => { c.visible = c === hold || c.isLight; });
    renderer.setRenderTarget(rt); renderer.render(scene, oc); renderer.readRenderTargetPixels(rt, 0, 0, N, N, buf); renderer.setRenderTarget(null);
    scene.children.forEach((c, k) => { c.visible = vis[k]; }); rt.dispose();
    const px = (x, y) => { const i = Math.floor((x - X0)/W2*N), j = Math.floor((y - Y0)/W2*N); return (Math.min(N - 1, Math.max(0, j))*N + Math.min(N - 1, Math.max(0, i)))*4; };
    const green = [], grid = map.busyGrid();
    for (let k = 0; k < N*N*4; k += 64){ const r = buf[k], g = buf[k + 1], b = buf[k + 2]; if (g > r && g >= b) green.push(r + g + b); }
    if (green.length < 200) return; green.sort((a, b) => a - b); const dark = green[Math.floor(green.length*0.72)];   // lawns are the brightest greens
    const spots = []; let sd = 11; const rnd = () => (sd = (sd*9301 + 49297) % 233280)/233280;
    for (let y = CY - R; y < CY + R; y += STEP) for (let x = CX - R; x < CX + R; x += STEP){
      const jx = x + (rnd() - 0.5)*STEP, jy = y + (rnd() - 0.5)*STEP; if ((jx - CX)**2 + (jy - CY)**2 > R*R || map.heightAt(jx, jy) < 1.5 || grid.busy(jx, jy)) continue;
      const k = px(jx, jy), r = buf[k], g = buf[k + 1], b = buf[k + 2]; if (!(g > r && g >= b && r + g + b <= dark)) continue;
      spots.push([jx, jy, r, g, b, 0.75 + rnd()*0.55, rnd()]); }
    if (!spots.length) return;
    const crown = new THREE.IcosahedronGeometry(1, 1), pa = crown.attributes.position;   // lumpy, leafy crown
    for (let i = 0; i < pa.count; i++){ const f = 0.82 + ((i*7919) % 23)/23*0.36; pa.setXYZ(i, pa.getX(i)*f, pa.getY(i)*f*0.85, pa.getZ(i)*f); } crown.computeVertexNormals();
    const leaves = new THREE.InstancedMesh(keep(crown), keep(new THREE.MeshStandardMaterial({ roughness: 0.95 })), spots.length*2);
    const trunks = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.22, 0.32, 1, 5)), keep(new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 1 })), spots.length);
    const d = new THREE.Object3D(), c = new THREE.Color(); let n = 0;
    spots.forEach((t, i) => { const sc = t[5], h = (11 + t[6]*7)*sc, cr = (3.2 + t[6]*1.6)*sc, gy0 = gy(t[0], t[1]);
      d.position.set(t[0]*S, gy0 + h*0.3*S, -t[1]*S); d.rotation.set(0, 0, 0); d.scale.set(S, h*0.6*S, S); d.updateMatrix(); trunks.setMatrixAt(i, d.matrix);
      c.setRGB(t[2]/255*1.15, t[3]/255*1.15, t[4]/255*1.1);   // the photo's own canopy color (render target is linear)
      for (let q = 0; q < 2; q++){ const ox = q ? (t[6] - 0.5)*cr*0.9 : 0, oz = q ? (0.5 - t[6])*cr*0.7 : 0, s2 = q ? 0.72 : 1;
        d.position.set((t[0] + ox)*S, gy0 + (h - cr*(q ? 1.3 : 0.9))*S, -(t[1] + oz)*S); d.rotation.set(t[6]*3, i, 0); d.scale.set(cr*s2*S, cr*s2*1.05*S, cr*s2*S); d.updateMatrix();
        leaves.setMatrixAt(n, d.matrix); leaves.setColorAt(n, c.clone().multiplyScalar(q ? 0.92 : 1)); n++; } });
    forest.push(leaves); if (worldReady) world.apply();
    leaves.count = n; leaves.castShadow = trunks.castShadow = true; leaves.receiveShadow = true; scene.add(leaves, trunks); treeMeshes = [leaves, trunks];
    renderer.shadowMap.needsUpdate = true; invalidate();
  }
  fetch("/campus/trees.json?v=20261201b").then(r => { if (!r.ok) throw new Error("trees"); return r.json(); }).then(T => { if (!dead) plantLidar(T); }).catch(() => {});   // the map works fine without trees
  async function startTiles(){
    const nc = navigator.connection; if (nc && nc.saveData) return;
    if (!/(^|\.)braedenfonte\.com$|^localhost$/.test(location.hostname)) return;   // the key only works there anyway
    const key = await import("/js/mapkey.js?v=20261119d").then(m => (m.GOOGLE_TILES_KEY || "").trim()).catch(() => "");
    if (!key || dead) return;
    const T = await import("/vendor/tiles3d.module.min.js?v=20261119d"); if (dead) return;
    const t = tiles = new T.TilesRenderer("https://tile.googleapis.com/v1/3dtiles/root.json"), auth = new T.GoogleCloudAuthPlugin({ apiToken: key, autoRefreshToken: false });
    const f0 = auth.fetchData.bind(auth);   // any refused request (quota hit, bad key, outage) -> back to the built-in map
    auth.fetchData = (uri, opt) => f0(uri, opt).then(r => { if (r.status === 403 || r.status === 429 || (!r.ok && /root\.json/.test(uri))) setTimeout(() => stopTiles("HTTP " + r.status)); return r; },
      e => { if (/root\.json/.test(uri)) setTimeout(() => stopTiles(e)); throw e; });
    t.registerPlugin(auth);
    const draco = new T.DRACOLoader().setDecoderPath("/vendor/draco/"), gltf = new T.GLTFLoader(t.manager); gltf.setDRACOLoader(draco);
    t.manager.addHandler(/\.(gltf|glb)(\?.*)?$/i, gltf);   // Google tile URLs end in ?session=..., and Draco is needed for the detailed pieces
    t.setLatLonToYUp(map.data.lat0*Math.PI/180, map.data.lon0*Math.PI/180);   // tiles: X north, Y up, Z east (meters)
    hold = new THREE.Group(); hold.rotation.y = Math.PI/2; hold.scale.setScalar(S);   // uniform, or the tiles pick the wrong detail level
    hold.position.y = 32*S*VE;   // ellipsoid -> sea level (geoid is ~32 m below the ellipsoid at West Point)
    hold.add(t.group); scene.add(hold); hold.updateMatrixWorld(true);
    t.setCamera(cam); t.setResolutionFromRenderer(cam, renderer);
    t.addEventListener("load-model", ev => { if (!tiles) return; ev.scene.traverse(c => { if (c.material){ tileMats.add(c.material); c.material.clippingPlanes = CLIP; if (c.material.color) c.material.color.set(world.tint());  } });
      if (!tilesOn){ tilesOn = true; if (aerial) aerial.hide(true); showOwn(false); retheme(); for (const k in outlines) outlines[k].ln.visible = false; if (atHome && !tween) fly(homeFor(), 1100); credit = document.createElement("div"); credit.className = "tiles-credit"; stage.appendChild(credit); } invalidate(); });
    ["load-model", "load-tile-set", "tiles-load-start"].forEach(n => t.addEventListener(n, () => { tilesAct = performance.now(); }));
    t.addEventListener("load-tile-set", () => { const phone = matchMedia("(pointer: coarse)").matches; t.errorTarget = phone ? 12 : 8;
      t.lruCache.minSize = phone ? 500 : 900; t.lruCache.maxSize = phone ? 800 : 1400; invalidate(); });   // cap memory (Google's suggested 6000-8000 tiles is far too heavy for a laptop or phone)   // much sharper than Google's default; only the first (root) request of a visit is billed   // keep asking for tiles while they stream in
    t.addEventListener("tiles-load-end", () => setTimeout(plantTrees, 1800));   // (ground auto-matching is off: it misfired on partly loaded tiles; the fixed 32 m geoid offset lines up)
    t.addEventListener("tiles-load-end", () => { if (credit && tiles){ const a = [...new Set(tiles.getAttributions().filter(x => x.type === "string").flatMap(x => x.value.split(/[;,]\s*/)).filter(Boolean))]; credit.textContent = "Map data: " + (a.length ? a.join(", ") : "Google"); } invalidate(); });
    invalidate();
  }

  /* ---------- weather + time of day. Default "Live": real West Point weather (open-meteo, no key) and the real clock.
     A small panel lets you switch to sunny / rain / snow / fog and day / sunset / night. ---------- */
  /* ---------- campus life: cadets walking the paths, runners all over campus, cars on the real roads (all follow OSM lines) ---------- */
  const life = (() => {
    const lines = D.roads.map(r => ({ c: r.c, n: r.n || "", P: map.pts(r.p) })).filter(l => l.P.length > 1).map(l => { let L = 0; const cum = [0];
      for (let i = 1; i < l.P.length; i++){ L += Math.hypot(l.P[i][0] - l.P[i - 1][0], l.P[i][1] - l.P[i - 1][1]); cum.push(L); } return Object.assign(l, { L, cum }); }).filter(l => l.L > 30);
    const drive = lines.filter(l => l.c === 0 || (l.c <= 1 && l.n)), walk = lines.filter(l => l.c >= 2), any = lines;   // cars only on the real named main roads (Cullum Road etc.), not service drives like the one into Jefferson Hall
    if (!drive.length || !walk.length) return { on: false, step(){} };
    const pick = (arr, r) => arr[Math.floor(r*arr.length)];
    const at = (l, d) => { let i = 1; while (i < l.cum.length - 1 && l.cum[i] < d) i++; const a = l.P[i - 1], b = l.P[i], f = (d - l.cum[i - 1])/Math.max(0.01, l.cum[i] - l.cum[i - 1]);
      return [a[0] + (b[0] - a[0])*f, a[1] + (b[1] - a[1])*f, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    let sd = 99; const rnd = () => (sd = (sd*9301 + 49297) % 233280)/233280;
    const mk = (n, arr, speed, side) => Array.from({ length: n }, () => { const l = pick(arr, rnd()); return { l, d: rnd()*l.L, v: speed*(0.8 + rnd()*0.4)*(rnd() < 0.5 ? 1 : -1), side: (rnd() - 0.5)*side }; });
    const mid = l => l.P[Math.floor(l.P.length/2)], core = walk.filter(l => { const m = mid(l); return m[0] > -160 && m[0] < 520 && m[1] > 330 && m[1] < 1120; });
    const crowd = core.length ? core.concat(core, core, core, walk) : walk;   // ~4x more people on the main-campus paths
    const cars = mk(46, drive, 9, 0), walkers = mk(420, crowd, 1.25, 3.5).concat(mk(200, core.length ? core : walk, 1.4, 3).map(a => Object.assign(a, { cc: true }))), runners = mk(60, any, 5.2, 2.5);   // + 200 cadets who only appear at class change
    // stop signs at intersections of the main roads, the guard post at Thayer Gate, and shuttle bus stops
    const xs = new Map(); drive.forEach(l => l.P.forEach(p => { const k = Math.round(p[0]/4) + "," + Math.round(p[1]/4); xs.set(k, (xs.get(k) || 0) + 1); }));
    const STOPS = [...xs].filter(([k, c]) => c > 1).map(([k]) => k.split(",").map(v => v*4)), GATE = [-30, -796], BUSSTOPS = [[-70, -915], [400, 470], [170, 660], [520, 820]];
    const nyMin = () => { const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour12: false, hour: "2-digit", minute: "2-digit", weekday: "short" }).formatToParts(new Date()), g = t => (p.find(q => q.type === t) || {}).value; return { h: +g("hour") % 24, m: +g("minute"), wd: g("weekday") }; };
    let classChange = false, ccCheck = 0;
    const merge = parts => { const pos = [], nor = [], col = []; parts.forEach(([g, c]) => { const n = g.index ? g.toNonIndexed() : g, P = n.attributes.position, N = n.attributes.normal;
        for (let i = 0; i < P.count; i++){ pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(c, c, c); } });
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return g; };
    const part = (g, x, y, z) => { g.translate(x, y, z); return g; };
    // a person: legs, torso, arms, head (skin tone), about 1.75 m; body color comes from the instance color
    // a person: torso, arms, head, cap (body color from the instance), plus two legs that swing as they walk or run
    const person = merge([[part(new THREE.BoxGeometry(0.46, 0.62, 0.26), 0, 1.16, 0), 1], [part(new THREE.BoxGeometry(0.11, 0.58, 0.14), -0.29, 1.15, 0), 1], [part(new THREE.BoxGeometry(0.11, 0.58, 0.14), 0.29, 1.15, 0), 1],
      [part(new THREE.SphereGeometry(0.12, 8, 6), 0, 1.6, 0), 1.7], [part(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 10), 0, 1.71, 0), 0.6]]);
    const legG = new THREE.BoxGeometry(0.15, 0.85, 0.19); legG.translate(0, -0.425, 0);   // hinged at the hip
    // vehicles: sedan, SUV, pickup and a white shuttle bus (body color from the instance, glass and wheels dark)
    const wheels = (xs, r, w) => xs.flatMap(x => [[part(new THREE.CylinderGeometry(r, r, 0.24, 10).rotateX(Math.PI/2), x, r, w), 0.08], [part(new THREE.CylinderGeometry(r, r, 0.24, 10).rotateX(Math.PI/2), x, r, -w), 0.08]]);
    const sedan = merge([[part(new THREE.BoxGeometry(4.5, 0.7, 1.85), 0, 0.62, 0), 1], [part(new THREE.BoxGeometry(2.2, 0.55, 1.7), -0.25, 1.24, 0), 0.22], [part(new THREE.BoxGeometry(0.1, 0.2, 1.5), 2.26, 0.7, 0), 1.6], ...wheels([1.4, -1.4], 0.34, 0.85)]);
    const suv = merge([[part(new THREE.BoxGeometry(4.8, 1.0, 1.95), 0, 0.85, 0), 1], [part(new THREE.BoxGeometry(3.3, 0.7, 1.85), -0.4, 1.7, 0), 0.22], ...wheels([1.55, -1.5], 0.4, 0.9)]);
    const pickup = merge([[part(new THREE.BoxGeometry(5.6, 0.85, 2), 0, 0.8, 0), 1], [part(new THREE.BoxGeometry(1.9, 0.75, 1.9), 0.9, 1.6, 0), 0.22], [part(new THREE.BoxGeometry(2.4, 0.25, 1.9), -1.4, 1.35, 0), 0.5], ...wheels([1.8, -1.8], 0.42, 0.95)]);
    const bus = merge([[part(new THREE.BoxGeometry(12, 2.6, 2.55), 0, 1.75, 0), 1], [part(new THREE.BoxGeometry(11.6, 0.9, 2.6), 0, 2.2, 0), 0.25], [part(new THREE.BoxGeometry(12.05, 0.3, 2.6), 0, 1.1, 0), 0.35], ...wheels([4, -4], 0.5, 1.15)]);
    const im = (geo, n, mat) => { const m = new THREE.InstancedMesh(keep(geo), keep(mat), Math.max(1, n)); m.castShadow = true; m.frustumCulled = false; m.userData.keep = true; scene.add(m); return m; };
    const paint = () => new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.45, vertexColors: true }), cloth = () => new THREE.MeshStandardMaterial({ roughness: 0.9, vertexColors: true });
    const KIND = cars.map((a, i) => i % 15 === 0 && a.l.c <= 1 ? 3 : i % 4 === 1 ? 1 : i % 7 === 3 ? 2 : 0), CM = [sedan, suv, pickup, bus].map((g, k) => im(g, KIND.filter(q => q === k).length, paint()));
    const walkM = im(person, walkers.length, cloth()), runM = im(person.clone(), runners.length, cloth());
    const legs = im(legG, (walkers.length + runners.length)*2, new THREE.MeshStandardMaterial({ roughness: 0.9 }));
    const c = new THREE.Color(), CAR = NEON ? [0xff2bd6, 0x29f0ff, 0xffe14d, 0x7c4dff, 0x39ff88, 0xff6b3d, 0xffffff, 0x29f0ff] : [0x1d1f24, 0xe8e8e6, 0x8c929a, 0x24365e, 0x7b1c22, 0x2f4a3a, 0xc9c2b4, 0x3b3f46];
    const slot = KIND.map((k, i) => KIND.slice(0, i).filter(q => q === k).length); cars.forEach((a, i) => CM[KIND[i]].setColorAt(slot[i], c.set(KIND[i] === 3 ? 0xf2f2ee : CAR[i % CAR.length])));
    // cadets in OCP (tan-green), Army gray and black; a few visitors in color. Runners in gray Army PT shirts, black shorts.
    const UNI = NEON ? [0x29f0ff, 0x7c4dff, 0x29f0ff, 0xff2bd6, 0x39ff88, 0xffe14d, 0xff6b3d] : [0x7d7a5c, 0x6f6c50, 0x5a606a, 0x2a2e35, 0x7d7a5c, 0x3d6fb5, 0xb03a2e]; walkers.forEach((a, i) => walkM.setColorAt(i, c.set(UNI[i % UNI.length])));
    runners.forEach((a, i) => runM.setColorAt(i, c.set(NEON ? (i % 2 ? 0x39ff88 : 0xffe14d) : i % 5 ? 0xa3a8ae : 0x1f2226)));
    if (NEON) [walkM, runM].concat(CM).forEach(m => { m.material = keep(new THREE.MeshBasicMaterial({ vertexColors: true })); });   // neon: bright, unlit
    let li = 0; [walkers, runners].forEach((arr, r) => arr.forEach((a, i) => { const col = r ? 0x141414 : UNI[i % UNI.length] === 0x7d7a5c || UNI[i % UNI.length] === 0x6f6c50 ? 0x6b6850 : 0x22252a; legs.setColorAt(li++, c.set(col)); legs.setColorAt(li++, c.set(col)); }));
    const lightPts = (col, size) => { const g = keep(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(cars.length*3), 3)); const p = new THREE.Points(g, keep(new THREE.PointsMaterial({ color: col, size, sizeAttenuation: false, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); p.frustumCulled = false; p.userData.keep = true; p.visible = false; scene.add(p); return p; };
    const head = lightPts(0xfff6d8, 5), tail = lightPts(0xff2030, 4);
    const o = new THREE.Object3D(); let last = 0;
    const move = (a, k) => { a.d += a.v*k; if (a.d < 0 || a.d > a.l.L){ a.v = -a.v; a.d = Math.max(0, Math.min(a.l.L, a.d)); } const p = at(a.l, a.d), h = p[2] + (a.v < 0 ? Math.PI : 0);
      return [p[0] - Math.sin(p[2])*a.side, p[1] + Math.cos(p[2])*a.side, h]; };
    function placeCars(k){ const n = [0, 0, 0, 0]; cars.forEach((a, i) => { a.cool = (a.cool || 0) - k; let kk = k; if (a.wait > 0){ a.wait -= k; kk = 0; }
        const q = move(a, kk), lane = 1.7*Math.sign(a.v), x = q[0] - Math.sin(q[2] - (a.v < 0 ? Math.PI : 0))*lane, y = q[1] + Math.cos(q[2] - (a.v < 0 ? Math.PI : 0))*lane;
        if (a.cool <= 0 && kk){ const near = (P, r) => Math.hypot(P[0] - q[0], P[1] - q[1]) < r;
          if (near(GATE, 14)){ a.wait = 5 + Math.random()*3; a.cool = 25; }   // ID check at Thayer Gate
          else if (KIND[i] === 3 && BUSSTOPS.some(P => near(P, 16))){ a.wait = 8; a.cool = 25; }   // bus stop
          else if (STOPS.some(P => near(P, 6))){ a.wait = 1 + Math.random()*1.5; a.cool = 6; } }   // stop sign
        o.position.set(x*S, gy(x, y), -y*S); o.rotation.set(0, q[2], 0); o.scale.setScalar(S*1.9); o.updateMatrix(); CM[KIND[i]].setMatrixAt(n[KIND[i]]++, o.matrix);
        const hc = Math.cos(q[2]), hs = Math.sin(q[2]), gl = gy(x, y) + 1.4*S; head.geometry.attributes.position.setXYZ(i, (x + hc*4.6)*S, gl, -(y + hs*4.6)*S); tail.geometry.attributes.position.setXYZ(i, (x - hc*4.6)*S, gl, -(y - hs*4.6)*S); });
      CM.forEach(m => { m.instanceMatrix.needsUpdate = true; }); head.visible = tail.visible = nightNow; head.geometry.attributes.position.needsUpdate = tail.geometry.attributes.position.needsUpdate = true; }
    // people face the way they walk: the figure's front is its local +z, so turn it a quarter more than the path heading; legs swing front to back
    function placePeople(arr, mesh, run, k, now, l0){ const Z = 2.6, sp = run ? 95 : 190, amp = run ? 0.85 : 0.42; arr.forEach((a, i) => {
        if (a.cc && !classChange){ o.scale.setScalar(0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); legs.setMatrixAt(l0++, o.matrix); legs.setMatrixAt(l0++, o.matrix); return; }
        const q = move(a, k), x = q[0], y = q[1], th = q[2] + Math.PI/2, ph = now/sp + i*1.7, sw = Math.sin(ph)*amp;
        const ground = a.l.n === "Davis Shelf" && shelfY != null ? shelfY : gy(x, y), g = ground + (run ? Math.abs(Math.cos(ph))*0.16 : Math.abs(Math.cos(ph))*0.03)*S*Z;
        o.position.set(x*S, g, -y*S); o.rotation.set(0, th, 0, "YXZ"); o.scale.setScalar(S*Z); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
        for (const sd of [-1, 1]){ const ox = Math.cos(th)*0.11*sd*Z, oz = -Math.sin(th)*0.11*sd*Z; o.position.set(x*S + ox*S, g + 0.85*S*Z, -y*S + oz*S); o.rotation.set(sw*sd, th, 0, "YXZ"); o.updateMatrix(); legs.setMatrixAt(l0++, o.matrix); } });
      mesh.instanceMatrix.needsUpdate = true; legs.instanceMatrix.needsUpdate = true; }
    function step(now){ const k = Math.min(0.1, (now - (last || now))/1000); last = now; if (!api.on) return;
      if ((ccCheck -= k) <= 0){ ccCheck = 20; const t = nyMin(); classChange = !/Sat|Sun/.test(t.wd) && t.h >= 7 && t.h <= 16 && (t.m >= 50 || t.m <= 4) || /[?&]cc=1/.test(location.search); }   // class change: 10 minutes before each hour
      placeCars(k); placePeople(walkers, walkM, false, k, now, 0); placePeople(runners, runM, true, k, now, walkers.length*2); }
    const api = { on: true, step, show(v){ api.on = v; CM.concat([walkM, runM, legs]).forEach(m => { m.visible = v; }); } };
    step(performance.now()); return api;
  })();

  /* ---------- trains and boats. Tracks are the real OSM lines in /campus/movers.json: CSX River Subdivision on the West Point
     shore (into the tunnel under the Plain), Metro-North / Amtrak Hudson Line on the Garrison shore. Boats follow the Hudson's centerline.
     Everything is one batch of instanced blocks (hulls, cabins, sails, rail cars) so it stays cheap. ---------- */
  const movers = (() => {
    const MAX = 420, box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const mesh = new THREE.InstancedMesh(keep(box), keep(new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.2 })), MAX); mesh.castShadow = true; mesh.frustumCulled = false; mesh.userData.keep = true; { const w = new THREE.Color(1, 1, 1); for (let i = 0; i < MAX; i++) mesh.setColorAt(i, w); } mesh.count = 0; scene.add(mesh);
    const o = new THREE.Object3D(), col = new THREE.Color(); let n = 0, data = null, last = 0;
    const prep = P => { const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, cum, L: cum[cum.length - 1] }; };
    const at = (l, d) => { let i = 1; while (i < l.cum.length - 1 && l.cum[i] < d) i++; const a = l.P[i - 1], b = l.P[i], f = (d - l.cum[i - 1])/Math.max(0.01, l.cum[i] - l.cum[i - 1]);
      return { x: a[0] + (b[0] - a[0])*f, y: a[1] + (b[1] - a[1])*f, h: Math.atan2(b[1] - a[1], b[0] - a[0]), tun: a[2] && b[2] }; };
    // one block: (x, y) map meters, heading h, length/width/height in meters, lift above base, color
    function blk(x, y, h, len, wid, hei, lift, base, c, fx, fy){ if (n >= MAX) return; const ch = Math.cos(h), sh = Math.sin(h), px = x + ch*(fx || 0) - sh*(fy || 0), py = y + sh*(fx || 0) + ch*(fy || 0);
      o.position.set(px*S, base + lift*S, -py*S); o.rotation.set(0, h, 0); o.scale.set(len*S, hei*S, wid*S); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); mesh.setColorAt(n, col.set(c)); n++; }
    const trains = [], boats = []; let nextTrain = 4, nextBoat = 2, clock = 0;
    const month = new Date().getMonth(), summer = month >= 4 && month <= 9;
    function spawnTrain(){ if (!data || trains.length >= 2) return; const r = Math.random(), line = data.rail[r < 0.55 ? 0 : 1] || data.rail[0];
      const freight = /River/.test(line.name), dir = Math.random() < 0.5 ? 1 : -1;
      const kind = freight ? { cars: 28 + Math.floor(Math.random()*16), len: 17, gap: 1.2, v: 14, loco: 0x1d2a52, stripe: 0xf2c230, car: [0x5a3a2a, 0x6b6f75, 0x2f3a46, 0x7a4b2e] }
        : Math.random() < 0.7 ? { cars: 6 + Math.floor(Math.random()*3), len: 25.9, gap: 0.8, v: 26, loco: 0xc8ccd2, stripe: 0x1e4f9c, car: [0xc9cdd3] }   // Metro-North
        : { cars: 5, len: 26, gap: 0.8, v: 30, loco: 0x9aa0a8, stripe: 0x1f3c6e, car: [0xc2c6cc] };                                                       // Amtrak
      trains.push(Object.assign({ line, dir, s: dir > 0 ? -30 : line.L + 30 }, kind)); }
    function spawnBoat(){ if (!data || boats.length >= (summer ? 4 : 2)) return; const r = Math.random(), dir = Math.random() < 0.5 ? 1 : -1;
      const kind = summer && r < 0.35 ? { t: "sail", v: 3, len: 9 } : summer && r < 0.5 ? { t: "tour", v: 5, len: 38 } : { t: "tow", v: 3.2, len: 140, barges: 2 + Math.floor(Math.random()*2) };
      boats.push(Object.assign({ dir, s: dir > 0 ? 0 : data.river.L, off: (Math.random() - 0.5)*120 }, kind)); }
    function step(now){ if (!data) return; const dt = Math.min(0.1, (now - (last || now))/1000); last = now; clock += dt; n = 0;
      if (clock > nextTrain){ spawnTrain(); nextTrain = clock + 45 + Math.random()*90; }
      if (clock > nextBoat){ spawnBoat(); nextBoat = clock + 30 + Math.random()*60; }
      for (let i = trains.length - 1; i >= 0; i--){ const t = trains[i]; t.s += t.v*t.dir*dt; const tot = (t.cars + 1)*(t.len + t.gap);
        if ((t.dir > 0 && t.s - tot > t.line.L) || (t.dir < 0 && t.s + tot < 0)){ trains.splice(i, 1); continue; }
        for (let k = 0; k <= t.cars; k++){ const d = t.s - t.dir*k*(t.len + t.gap); if (d < 0 || d > t.line.L) continue; const q = at(t.line, d); if (q.tun) continue;
          const g = gy(q.x, q.y) + 0.4*S, h = q.h + (t.dir < 0 ? Math.PI : 0);
          if (k === 0){ blk(q.x, q.y, h, t.len, 3.1, 4.3, 0, g, t.loco); blk(q.x, q.y, h, t.len + 0.1, 3.15, 0.5, 2.2, g, t.stripe); }
          else { blk(q.x, q.y, h, t.len, 3.0, t.car.length > 1 ? 3.9 : 4.1, 0, g, t.car[k % t.car.length]); if (t.car.length === 1) blk(q.x, q.y, h, t.len + 0.05, 3.05, 0.35, 1.2, g, t.stripe); } } }
      const R = data.river, w0 = 0.25*S;
      for (let i = boats.length - 1; i >= 0; i--){ const b = boats[i]; b.s += b.v*b.dir*dt; if (b.s < -200 || b.s > R.L + 200){ boats.splice(i, 1); continue; }
        const q = at(R, Math.max(0, Math.min(R.L, b.s))), h = q.h + (b.dir < 0 ? Math.PI : 0), side = b.off;
        const x = q.x - Math.sin(q.h)*side, y = q.y + Math.cos(q.h)*side;
        if (b.t === "sail"){ blk(x, y, h, 9, 3, 1.2, 0, w0, 0xf4f4f2); blk(x, y, h, 0.15, 0.15, 11, 1.2, w0, 0xdddddd); blk(x, y, h, 4.5, 0.08, 9, 2, w0, 0xffffff, -1.2); }
        else if (b.t === "tour"){ blk(x, y, h, 38, 9, 2.4, 0, w0, 0xf2f2ef); blk(x, y, h, 26, 7.5, 2.6, 2.4, w0, 0xe6e8ea, -2); blk(x, y, h, 20, 7, 0.3, 5, w0, 0x1d3f6e, -2); }
        else { blk(x, y, h, 20, 8, 3.2, 0, w0, 0x9b2a24); blk(x, y, h, 7, 6, 4, 3.2, w0, 0xf0efe9, -3); blk(x, y, h, 1, 1, 3, 7.2, w0, 0x222222, -3);   // tug pushing
          for (let k = 0; k < b.barges; k++){ const f = 10 + 32 + k*62; blk(x, y, h, 60, 11, 3, 0, w0, 0x3b3a38, f); blk(x, y, h, 54, 9.5, 1.6, 3, w0, k % 2 ? 0x6b5a45 : 0x4a4f55, f); } } }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
    fetch("/campus/movers.json?v=20261130a").then(r => r.json()).then(j => { data = { rail: j.rail.map(r => Object.assign(prep(r.p), { name: r.name })), river: prep(j.river) }; }).catch(() => {});
    return { step };
  })();

  /* ---------- sky and wildlife: songbird flocks, hawks over the river cliffs, Canada geese on the Plain, deer on the wooded hills,
     and a rare Army Black Hawk up the Hudson that sometimes drops parachutists onto the Plain ---------- */
  const sky = (() => {
    const MAX = 1300, box = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.InstancedMesh(keep(box), keep(new THREE.MeshStandardMaterial({ roughness: 0.8 })), MAX); mesh.castShadow = true; mesh.frustumCulled = false; mesh.userData.keep = true;
    { const w = new THREE.Color(1, 1, 1); for (let i = 0; i < MAX; i++) mesh.setColorAt(i, w); } mesh.count = 0; scene.add(mesh);
    const o = new THREE.Object3D(), col = new THREE.Color(); let n = 0, last = 0, clock = 0;
    // block centered at map (x, y), world height wy, heading h (+ optional pitch / roll), size in meters
    function blk(x, y, wy, h, len, wid, hei, c, fx, fy, fz, pitch, roll){ if (n >= MAX) return; const ch = Math.cos(h), sh = Math.sin(h), px = x + ch*(fx || 0) - sh*(fy || 0), py = y + sh*(fx || 0) + ch*(fy || 0);
      o.position.set(px*S, wy + (fz || 0)*S, -py*S); o.rotation.set(roll || 0, h, pitch || 0, "YZX"); o.scale.set(len*S, hei*S, wid*S); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); mesh.setColorAt(n, col.set(c)); n++; }
    const rnd = Math.random, grid = map.busyGrid();
    // songbird flocks circling over campus and the river
    const flocks = Array.from({ length: 6 }, () => ({ cx: -300 + rnd()*1400, cy: 0 + rnd()*1700, r: 200 + rnd()*300, alt: 170 + rnd()*150, sp: 0.12 + rnd()*0.1, ph: rnd()*6, birds: Array.from({ length: 7 + Math.floor(rnd()*9) }, () => [(rnd() - 0.5)*30, (rnd() - 0.5)*30, (rnd() - 0.5)*8, rnd()*6]) }));
    const hawks = Array.from({ length: 3 }, (_, i) => ({ cx: 620 + i*90, cy: 450 + i*260, r: 60 + rnd()*50, alt: 230 + rnd()*90, sp: 0.05 + rnd()*0.03, ph: rnd()*6 }));
    const geese = Array.from({ length: 22 }, () => ({ x: 120 + (rnd() - 0.5)*160, y: 840 + (rnd() - 0.5)*140, h: rnd()*6, t: rnd()*10 }));
    const deer = []; for (let k = 0; k < 2000 && deer.length < 28; k++){ const x = -700 + rnd()*1500, y = -400 + rnd()*1700; if (map.heightAt(x, y) < 8 || grid.busy(x, y) || Math.hypot(x - 150, y - 600) > 1000) continue; deer.push({ hx: x, hy: y, x, y, h: rnd()*6, t: rnd()*10 }); }
    // Black Hawk route up the river; on drop runs it swings over the Plain
    const RIVER = [[420, -1500], [760, -100], [1050, 700], [880, 1450], [100, 2150]], PLAIN = [178, 828];
    // LEGENDARY EVENT: the Golden Knights jump onto the Plain. A banner announces it, the camera flies over to watch, and a red and white
    // target ring appears where they land. Happens on its own about once every few hours, or any time from the Parachute drop button.
    const ring = new THREE.Mesh(keep(new THREE.RingGeometry(14*S, 22*S, 48)), keep(new THREE.MeshBasicMaterial({ color: 0xd8202f, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })));
    const ring2 = new THREE.Mesh(keep(new THREE.CircleGeometry(6*S, 32)), keep(new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })));
    ring.rotation.x = ring2.rotation.x = -Math.PI/2; ring.position.set(PLAIN[0]*S, gy(PLAIN[0], PLAIN[1]) + 0.3*S, -PLAIN[1]*S); ring2.position.copy(ring.position); ring2.position.y += 0.05*S; scene.add(ring, ring2); ring.visible = false; ring2.visible = false;
    ring.onBeforeRender = () => { ring2.visible = ring.visible; };
    let legendT = 0;
    function legend(){ legendT = 1; const b = document.createElement("div"); b.className = "legend-banner"; b.innerHTML = '<span class="lg-k">⚡ Legendary event ⚡</span><b>Golden Knights jump onto the Plain</b><span class="lg-s">Black Hawk inbound over the Hudson</span>';
      stage.appendChild(b); setTimeout(() => b.classList.add("out"), 11000); setTimeout(() => b.remove(), 12500);
      const p = V(PLAIN[0] + 120, PLAIN[1] - 60, 0); fly({ tx: p.x, ty: p.y, tz: p.z, az: 1.05, pol: 1.12, dist: 42 }, 2200); }
    const force = /[?&]heli=1/.test(location.search); let heli = null, nextHeli = force ? 3 : 50 + rnd()*60; const jumpers = [];   // ?heli=1 shows the drop right away
    const path = (pts, d) => { let acc = 0; for (let i = 1; i < pts.length; i++){ const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + L >= d){ const f = (d - acc)/L; return [a[0] + (b[0] - a[0])*f, a[1] + (b[1] - a[1])*f, Math.atan2(b[1] - a[1], b[0] - a[0])]; } acc += L; } return null; };
    const total = pts => pts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
    function step(now){ const dt = Math.min(0.1, (now - (last || now))/1000); last = now; clock += dt; n = 0; const t = clock;
      flocks.forEach(f => { const a = f.ph + t*f.sp, cx = f.cx + Math.cos(a)*f.r, cy = f.cy + Math.sin(a)*f.r, h = a + Math.PI/2;
        f.birds.forEach(b => { const fl = 0.35 + Math.abs(Math.sin(t*14 + b[3]))*0.65, x = cx + b[0], y = cy + b[1]; blk(x, y, gy(x, y) + (f.alt + b[2])*S, h, 1.3, 3.4*fl, 0.3, 0x2b2b2b); }); });
      hawks.forEach(k => { const a = k.ph + t*k.sp, x = k.cx + Math.cos(a)*k.r, y = k.cy + Math.sin(a)*k.r, wy = gy(x, y) + k.alt*S; blk(x, y, wy, a + Math.PI/2, 2.6, 7, 0.4, 0x5a4330, 0, 0, 0, 0, 0.25); blk(x, y, wy, a + Math.PI/2, 1.2, 1, 0.5, 0xe9e3d6, 1); });
      geese.forEach((g, i) => { g.t -= dt; if (g.t < 0){ g.t = 3 + rnd()*8; g.h += (rnd() - 0.5)*2; } const v = Math.sin(t*0.5 + i) > 0.6 ? 0.35 : 0; g.x += Math.cos(g.h)*v*dt; g.y += Math.sin(g.h)*v*dt;
        const gw = gy(g.x, g.y); blk(g.x, g.y, gw, g.h, 0.9, 0.45, 0.45, 0x7a6a58, 0, 0, 0.25); blk(g.x, g.y, gw, g.h, 0.12, 0.12, 0.55, 0x161616, 0.42, 0, 0.45); blk(g.x, g.y, gw, g.h, 0.25, 0.14, 0.1, 0xe8e4dc, 0.48, 0, 0.92); });
      deer.forEach((d, i) => { d.t -= dt; if (d.t < 0){ d.t = 4 + rnd()*10; d.h = Math.atan2(d.hy - d.y + (rnd() - 0.5)*40, d.hx - d.x + (rnd() - 0.5)*40); } const v = Math.sin(t*0.3 + i*2) > 0.3 ? 0.6 : 0; d.x += Math.cos(d.h)*v*dt; d.y += Math.sin(d.h)*v*dt;
        const dw = gy(d.x, d.y), K = 2.4; blk(d.x, d.y, dw, d.h, 1.5*K, 0.45*K, 0.6*K, 0x8a6240, 0, 0, 0.8*K); blk(d.x, d.y, dw, d.h, 0.4*K, 0.3*K, 0.6*K, 0x7b5537, 0.8*K, 0, 1.15*K); blk(d.x, d.y, dw, d.h, 0.3*K, 0.2*K, 0.25*K, 0xf1ece4, -0.8*K, 0, 0.95*K);
        for (const [lx, ly] of [[0.6, 0.15], [0.6, -0.15], [-0.6, 0.15], [-0.6, -0.15]]) blk(d.x, d.y, dw, d.h, 0.1*K, 0.1*K, 0.8*K, 0x5c4028, lx*K, ly*K, 0.4*K); });
      // Black Hawk
      if (!heli && clock > nextHeli){ const drop = force || rnd() < 1/30, pts = drop ? [RIVER[0], RIVER[1], [600, 500], PLAIN, [700, 1300], RIVER[4]] : RIVER; heli = { pts, L: total(pts), d: 0, drop, dropped: false }; if (drop) legend(); nextHeli = clock + 240 + rnd()*300; }
      if (heli){ heli.d += 62*dt; const q = path(heli.pts, heli.d); if (!q) heli = null; else {
          const nearPlain = Math.hypot(q[0] - PLAIN[0], q[1] - PLAIN[1]), alt = heli.drop ? 160 + Math.max(0, 260 - nearPlain*0.4) : 150, wy = gy(q[0], q[1]) + alt*S, C = 0x2d3328;
          blk(q[0], q[1], wy, q[2], 11, 2.4, 2.6, C); blk(q[0], q[1], wy, q[2], 7, 0.6, 0.8, C, -8.5, 0, 1.4); blk(q[0], q[1], wy, q[2], 0.3, 0.2, 2, C, -12, 0, 1.6);   // body, tail boom, tail fin
          blk(q[0], q[1], wy, q[2], 1.8, 1.9, 0.6, 0x1b2330, 4.6, 0, 1.2);   // cockpit glass
          for (let r = 0; r < 4; r++) blk(q[0], q[1], wy, q[2] + clock*28 + r*Math.PI/2, 8, 0.45, 0.08, 0x151515, 0, 0, 3.1);   // spinning main rotor
          if (heli.drop && !heli.dropped && nearPlain < 40){ heli.dropped = true; for (let k = 0; k < 12; k++) jumpers.push({ x: q[0] + (k - 5.5)*10*Math.cos(q[2]), y: q[1] + (k - 5.5)*10*Math.sin(q[2]), alt: alt - 4 - (k % 3)*12, h: rnd()*6, land: 0, k, trail: [], tt: 0,
              tx: PLAIN[0] + Math.cos(k*0.52)*(6 + k*1.5), ty: PLAIN[1] + Math.sin(k*0.52)*(6 + k*1.5) }); } } }
      for (let i = jumpers.length - 1; i >= 0; i--){ const j = jumpers[i];
        if (j.alt > 0){ j.alt = Math.max(0, j.alt - 6.5*dt); const f = Math.min(1, 0.12*dt*(1 + 300/Math.max(30, j.alt))); j.x += (j.tx - j.x)*f + Math.cos(t*0.4 + i)*3*dt; j.y += (j.ty - j.y)*f + Math.sin(t*0.4 + i)*3*dt; j.h += 0.35*dt;
          if ((j.tt += dt) > 0.22){ j.tt = 0; j.trail.push([j.x, j.y, j.alt]); if (j.trail.length > 26) j.trail.shift(); } }
        else if ((j.land += dt) > 40){ jumpers.splice(i, 1); continue; }
        const wy = gy(j.x, j.y) + j.alt*S, SMK = [0xd8202f, 0xf4f4f4, 0x1f4fb4][j.k % 3], CAN = [0xd8202f, 0xf4f4f4, 0x1f4fb4, 0xd4af37][j.k % 4];
        blk(j.x, j.y, wy, j.h, 0.7, 0.7, 2.6, 0x111111, 0, 0, 1.3);   // jumper (Golden Knights black)
        if (j.alt > 0){ blk(j.x, j.y, wy, j.h, 5, 11, 1, CAN, 0, 0, 11); blk(j.x, j.y, wy, j.h, 5.1, 11.1, 0.35, 0xffffff, 0, 0, 12); }   // big ram-air canopy
        j.trail.forEach((p, n) => { const s2 = 1.2 + (j.trail.length - n)*0.18; blk(p[0], p[1], gy(p[0], p[1]) + p[2]*S, 0, s2, s2, s2, SMK, 0, 0, 0); }); if (j.alt <= 0 && j.trail.length) j.trail.shift(); }   // red, white and blue smoke
      if (legendT && !heli && !jumpers.length) legendT = 0; ring.visible = legendT > 0 || jumpers.length > 0;
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
    return { step, drop(){ const pts = [[1000, 120], [700, 480], PLAIN, [700, 1300], RIVER[4]]; heli = { pts, L: total(pts), d: 0, drop: true, dropped: false }; legend(); } };
  })();

  /* ---------- campus events on the real clock (America/New_York), and on demand from the panel:
     flag up at reveille (06:30) and down at retreat (17:00) with the cannon at Trophy Point; company formations on the Plain (weekday
     mornings, Saturday parades in season, with the band); PT runs in formation at dawn; Army home football from /data/daily.json
     (crowds at Michie, tailgates in the lots, a jet flyover before kickoff); baseball at Doubleday Field; soccer on Daly Field;
     visitors and tour buses at Trophy Point and the Thayer Hotel. ---------- */
  const events = (() => {
    const MAX = 2600, box = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.InstancedMesh(keep(box), keep(new THREE.MeshStandardMaterial({ roughness: 0.75 })), MAX); mesh.castShadow = true; mesh.frustumCulled = false; mesh.userData.keep = true;
    { const w = new THREE.Color(1, 1, 1); for (let i = 0; i < MAX; i++) mesh.setColorAt(i, w); } mesh.count = 0; scene.add(mesh);
    const smokeMat = keep(new THREE.MeshStandardMaterial({ color: 0xe8e8e8, transparent: true, opacity: 0.6, roughness: 1 })), smoke = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 12, 10)), smokeMat); smoke.visible = false; smoke.userData.keep = true; scene.add(smoke);
    const o = new THREE.Object3D(), col = new THREE.Color(); let n = 0, last = 0, clock = 0;
    function blk(x, y, wy, h, len, wid, hei, c, fx, fy, fz){ if (n >= MAX) return; const ch = Math.cos(h), sh = Math.sin(h), px = x + ch*(fx || 0) - sh*(fy || 0), py = y + sh*(fx || 0) + ch*(fy || 0);
      o.position.set(px*S, wy + ((fz || 0) + hei/2)*S, -py*S); o.rotation.set(0, h, 0); o.scale.set(len*S, hei*S, wid*S); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); mesh.setColorAt(n, col.set(c)); n++; }
    const P = 2.2, person = (x, y, h, c, bob, legs) => { const g = gy(x, y) + (bob || 0)*S; blk(x, y, g, h, 0.22*P, 0.42*P, 0.85*P, legs || 0x22252a); blk(x, y, g, h, 0.28*P, 0.48*P, 0.65*P, c, 0, 0, 0.85*P); blk(x, y, g, h, 0.22*P, 0.22*P, 0.24*P, 0xd9b38c, 0, 0, 1.5*P); };
    // real New York time
    const nyNow = () => { const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour12: false, weekday: "short", hour: "2-digit", minute: "2-digit", month: "numeric", day: "numeric", year: "numeric" }).formatToParts(new Date());
      const g = t => (p.find(q => q.type === t) || {}).value; return { h: +g("hour") % 24 + +g("minute")/60, wd: g("weekday"), mo: +g("month"), d: +g("day"), y: +g("year") }; };
    let manual = null, manualT = 0;   // an event started from the panel runs for a few minutes
    let homeGame = null;
    fetch("/data/daily.json", { cache: "no-store" }).then(r => r.json()).then(j => { const t = nyNow(); (((j.football || {}).upcoming) || []).forEach(g => { if (!g.army || !/home|michie/i.test((g.note || "") + g.home)) return;
      const k = new Date(g.kick), kd = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "numeric", day: "numeric" }).format(k);
      if (kd === t.mo + "/" + t.d) homeGame = { kick: k, vs: g.away }; }); }).catch(() => {});
    const FLAG = [150, 926], CANNON = [262, 1004], PLAIN = [190, 800], MICHIE = [-356, 185], DOUBLEDAY = [437, 730], DALY = [366, 922], TROPHY = [234, 1015], HOTEL = [-103, -955];
    const LOTS = [[-510, 287], [-578, 319], [-639, 221], [-795, 297], [-564, 532]], rnd = Math.random;
    // fixed random layouts (made once so people don't jump around)
    const R = k => Array.from({ length: k }, () => [rnd(), rnd(), rnd()]);
    const crowd = R(380), tail = R(90), fans = R(40), visitors = R(46), soccer = R(22), ptCols = R(4);
    let flagH = -1, smokeT = -1, lastFire = -1, jets = -1;
    function active(t){ const wk = !/Sat|Sun/.test(t.wd), parSeason = [4, 5, 8, 9, 10].includes(t.mo);
      const m = manual && clock - manualT < 240 ? manual : null;
      return { form: m === "parade" || (wk && t.h > 6.75 && t.h < 7.25) || (t.wd === "Sat" && parSeason && t.h > 10 && t.h < 11.5), band: m === "parade" || (t.wd === "Sat" && parSeason && t.h > 10 && t.h < 11.5),
        pt: m === "pt" || (wk && t.h > 5.75 && t.h < 6.9), game: m === "game" || (homeGame && Math.abs(Date.now() - homeGame.kick)/36e5 < 4),
        baseball: m === "ball" || ([3, 4, 5].includes(t.mo) && t.h > 13 && t.h < 17), soccer: m === "ball" || ([8, 9, 10, 11].includes(t.mo) && t.h > 15 && t.h < 18.5),
        visitors: t.h > 9 && t.h < 17.5, retreat: m === "retreat" }; }
    function step(now){ const dt = Math.min(0.1, (now - (last || now))/1000); last = now; clock += dt; n = 0; const t = nyNow(), A = active(t), T = clock;
      // flag: up 06:30-17:00, eased over a minute; "Retreat" from the panel lowers it now; cannon smoke at reveille and retreat
      const up = A.retreat ? 0 : t.h >= 6.5 && t.h < 17 ? 1 : 0; flagH = flagH < 0 ? up : flagH + Math.sign(up - flagH)*Math.min(Math.abs(up - flagH), dt/60*(A.retreat ? 4 : 1));
      const fg = gy(FLAG[0], FLAG[1]); blk(FLAG[0], FLAG[1], fg, 0, 0.45, 0.45, 32, 0xdddddd); blk(FLAG[0], FLAG[1], fg, 0, 0.9, 0.9, 0.7, 0xc9a54a, 0, 0, 32);
      const wave = Math.sin(T*3)*0.12; blk(FLAG[0], FLAG[1], fg, 0.3 + wave, 7, 0.12, 4.2, 0xb22234, 3.6, 0, 3 + flagH*24.5); blk(FLAG[0], FLAG[1], fg, 0.3 + wave, 2.8, 0.13, 2.2, 0x3c3b6e, 1.5, 0, 5 + flagH*24.5);
      const fire = (Math.abs(t.h - 6.5) < 0.004 || Math.abs(t.h - 17) < 0.004 || (A.retreat && clock - manualT < 0.5)); if (fire && clock - lastFire > 60){ lastFire = clock; smokeT = 0; }
      const cg = gy(CANNON[0], CANNON[1]); blk(CANNON[0], CANNON[1], cg, 0.6, 3, 0.6, 0.6, 0x2b2b2b, 0, 0, 0.9); blk(CANNON[0], CANNON[1], cg, 0.6, 1.4, 1.5, 1.2, 0x5a4a35);
      if (smokeT >= 0){ smokeT += dt; const k = smokeT/14; smoke.visible = k < 1; smoke.position.set((CANNON[0] + 6 + k*20)*S, cg + (2 + k*14)*S, -(CANNON[1] + k*6)*S); smoke.scale.setScalar((2 + k*16)*S); smokeMat.opacity = 0.7*(1 - k); if (k >= 1) smokeT = -1; }
      // company formations marching across the Plain, band in front on parade days
      if (A.form){ for (let c = 0; c < 6; c++){ const lane = -150 + c*58, prog = ((T*1.1 + c*35) % 300) - 150;
          for (let r = 0; r < 9; r++) for (let f = 0; f < 4; f++){ const x = PLAIN[0] + prog - r*1.6, y = PLAIN[1] + lane*0.6 + f*1.4 + (c % 2 ? 40 : -40); person(x, y, 0, 0x50565f, Math.abs(Math.sin(T*6 + r))*0.06, 0xdcdcd6); } }
        if (A.band) for (let r = 0; r < 6; r++) for (let f = 0; f < 6; f++){ const x = PLAIN[0] - 20 + ((T*1.1) % 300) - 150 - r*1.6, y = PLAIN[1] - 110 + f*1.5; person(x, y, 0, 0x1a1f2e, 0, 0x1a1f2e); if (f % 2 === 0) blk(x, y, gy(x, y), 0, 0.4, 0.4, 0.3, 0xd4af37, 0, 0, 1.75); } }
      // PT: columns of runners in formation looping the Plain road
      if (A.pt) ptCols.forEach((q, c) => { const a = T*0.035 + c*1.6; for (let r = 0; r < 12; r++) for (let f = 0; f < 3; f++){ const aa = a - r*0.006, x = PLAIN[0] + Math.cos(aa)*(150 + f*1.5), y = PLAIN[1] + Math.sin(aa)*(95 + f*1.5); person(x, y, aa + Math.PI/2, f === 0 && r === 0 ? 0xf1c232 : 0x9aa0a6, Math.abs(Math.sin(T*9 + r))*0.15, 0x111111); } });
      // Army home football: crowd around Michie, tailgates in the lots, jet flyover 10 minutes before kick (or right away from the panel)
      if (A.game){ crowd.forEach((q, i) => { const west = i % 3 !== 0, t = Math.floor(q[1]*(west ? 13 : 9)), x = west ? MF[0] - 4 - t*1.8 : MF[1] + 4 + t*1.8, y = MF[2] + 6 + q[0]*(MF[3] - MF[2] - 12), top = MG + (0.5 + t*(west ? 0.95 : 0.9))*S;   // fans seated on the tiers
          person(x, y, west ? 0 : Math.PI, [0x111111, 0xd4af37, 0x1d1d1d, 0x6b6b6b][i % 4], (top - gy(x, y))/S + Math.abs(Math.sin(T*3 + i))*0.08); });
        tail.forEach((q, i) => { const L = LOTS[i % LOTS.length], x = L[0] + (q[0] - 0.5)*60, y = L[1] + (q[1] - 0.5)*40, g = gy(x, y); blk(x, y, g, q[2]*0.4, 4.6, 1.9, 1.5, [0xeeeeee, 0x222222, 0x8a1c1c, 0x2a4b7c][i % 4]);
          if (i % 3 === 0){ blk(x, y, g, 0, 3, 3, 0.08, 0xd4af37, 4, 0, 2.6); blk(x, y, g, 0, 0.1, 0.1, 2.6, 0x555555, 4, 0, 0); person(x + 3, y + 2, i, 0x111111); person(x + 5, y - 1, i + 1, 0xd4af37); } });
        if (jets < 0 && (manual === "game" || (homeGame && homeGame.kick - Date.now() < 6e5 && homeGame.kick - Date.now() > 0))) jets = 0; }
      if (jets >= 0){ jets += dt; const k = jets/22; if (k > 1) jets = -1; else for (let j = 0; j < 4; j++){ const x = 800 - k*2000 + j*-14, y = MICHIE[1] + 200 - k*300 + (j % 2 ? 12 : -12)*(j > 1 ? 2 : 1), g = 280*S + gy(MICHIE[0], MICHIE[1]); blk(x, y, g, Math.atan2(-300, -2000), 16, 2, 2, 0x5d6168); blk(x, y, g, Math.atan2(-300, -2000), 5, 11, 0.4, 0x5d6168, -2); } }
      // baseball at Doubleday: 9 fielders, a batter, catcher, umpire, fans on the side
      if (A.baseball){ const B = DOUBLEDAY, pos = [[0, 0], [-18, 18], [18, 18], [0, 30], [-26, 30], [26, 30], [-45, 60], [0, 75], [45, 60]];
        pos.forEach((q, i) => person(B[0] + q[0], B[1] - 35 + q[1], -Math.PI/2, 0xd8d8d8, i === 0 ? Math.abs(Math.sin(T*1.5))*0.2 : 0, 0x222222));
        person(B[0], B[1] - 45, Math.PI/2, 0x1a1a1a, 0, 0xd4af37); person(B[0], B[1] - 47, Math.PI/2, 0x555555); person(B[0], B[1] - 49, Math.PI/2, 0x111111);
        const ph = (T % 6)/6; if (ph < 0.5){ const k = ph*2; blk(B[0], B[1] - 35 - k*10, gy(B[0], B[1]) + (1.5 + Math.sin(k*3.14)*2)*S, 0, 0.3, 0.3, 0.3, 0xffffff); }
        fans.forEach((q, i) => person(B[0] - 70 + q[0]*30, B[1] - 60 + q[1]*40, 0, [0x111111, 0xd4af37, 0x777777][i % 3])); }
      // soccer on Daly Field: two teams chasing the ball
      if (A.soccer){ const bx = DALY[0] + Math.sin(T*0.37)*18, by = DALY[1] + Math.sin(T*0.23)*40;
        soccer.forEach((q, i) => { const tx = bx + (q[0] - 0.5)*30, ty = by + (q[1] - 0.5)*55 + Math.sin(T*0.8 + i)*4; person(tx, ty, Math.atan2(by - ty, bx - tx), i < 11 ? 0x111111 : 0xf2f2f2, Math.abs(Math.sin(T*8 + i))*0.12, i < 11 ? 0xd4af37 : 0x1d3f6e); });
        blk(bx, by, gy(bx, by), 0, 0.35, 0.35, 0.35, 0xffffff); }
      // visitors with cameras at Trophy Point and outside the Thayer Hotel, two tour buses
      if (A.visitors){ visitors.forEach((q, i) => { const P = i < 32 ? TROPHY : HOTEL, x = P[0] + (q[0] - 0.5)*70 + Math.sin(T*0.05 + i)*3, y = P[1] + (q[1] - 0.5)*50; person(x, y, q[2]*6, [0x2f6db5, 0xc0392b, 0xf1c40f, 0x27ae60, 0xffffff, 0x8e44ad][i % 6]); });
        [[305, 1065, 0.3], [-60, -910, 1.9]].forEach(([x, y, h]) => { const g = gy(x, y); blk(x, y, g, h, 12.5, 2.6, 3.4, 0xf4f4f4, 0, 0, 0.4); blk(x, y, g, h, 12.6, 2.65, 0.9, 0x1d3f6e, 0, 0, 1.6); }); }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
    return { step, start(k){ if (k === "cannon"){ smokeT = 0; lastFire = clock; return; } manual = k; manualT = clock; if (k === "retreat"){ smokeT = 0; lastFire = clock; } } };
  })();

  let worldReady = false;
  const world = (() => {
    let tintNow = 0xffffff; const st = { season: "live", wx: "live", tod: "live", liveWx: "clear", liveTod: "day" }, N = 6000, pos = new Float32Array(N*6), vel = new Float32Array(N);
    const g = keep(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const rainMat = keep(new THREE.LineBasicMaterial({ color: 0xaab8c8, transparent: true, opacity: 0.55 })), snowMat = keep(new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0.9 }));
    const rain = new THREE.LineSegments(g, rainMat), snow = new THREE.Points(g, snowMat); rain.frustumCulled = snow.frustumCulled = false; rain.visible = snow.visible = false; rain.userData.keep = snow.userData.keep = true; scene.add(rain, snow);
    let kind = "clear", last = 0, box = 40; const rnd = Math.random;
    function seed(){ box = Math.max(12, cur.dist*0.9); for (let i = 0; i < N; i++){ const x = cur.tx + (rnd() - 0.5)*box*2, y = cur.ty + rnd()*box*0.9, z = cur.tz + (rnd() - 0.5)*box*2; pos.set([x, y, z, x, y - 0.012*box, z], i*6); vel[i] = 0.6 + rnd()*0.5; } g.attributes.position.needsUpdate = true; }
    const wxNow = () => st.wx === "live" ? st.liveWx : st.wx, todNow = () => st.tod === "live" ? st.liveTod : st.tod;
    const seasonNow = () => { if (st.season !== "live") return st.season; const m = new Date().getMonth() + 1; return m === 12 || m <= 2 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : m <= 11 ? "fall" : "winter"; };
    // street lamps along the campus roads: warm glows that switch on at sunset and night
    const lampPts = []; D.roads.filter(r => r.c <= 2).forEach(r => { const P = map.pts(r.p); let acc = 0;
      for (let i = 1; i < P.length; i++){ const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = (40 - acc % 40); d < L; d += 40){ const x = a[0] + (b[0] - a[0])*d/L, y = a[1] + (b[1] - a[1])*d/L;
        if (Math.hypot(x - 200, y - 600) < 1100) lampPts.push(x*S, gy(x, y) + 6*S, -y*S); } acc += L; } });
    const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,230,170,1)"); r.addColorStop(0.25, "rgba(255,200,120,.65)"); r.addColorStop(1, "rgba(255,180,90,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return keep(new THREE.CanvasTexture(c)); })();
    const lg = keep(new THREE.BufferGeometry()); lg.setAttribute("position", new THREE.Float32BufferAttribute(lampPts, 3));
    const lamps = new THREE.Points(lg, keep(new THREE.PointsMaterial({ map: glowTex, size: 11, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    lamps.visible = false; lamps.userData.keep = true; scene.add(lamps);
    // seasons: fall reds/oranges/golds, bare winter branches (evergreens stay), fresh spring green, full summer green
    const base = new Map(), cc = new THREE.Color(), FALL = [0xc8551e, 0xb5321e, 0xd99a22, 0xe0b23a, 0x8a3a1c];
    const stars = (() => { const pos = []; for (let i = 0; i < 1400; i++){ const a = Math.random()*6.283, z = 0.08 + Math.random()*0.92, r = 900; pos.push(Math.cos(a)*Math.sqrt(1 - z*z)*r + cur.tx, z*r*0.6, Math.sin(a)*Math.sqrt(1 - z*z)*r + cur.tz); }
      const g = keep(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); const p = new THREE.Points(g, keep(new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.9, fog: false })));
      p.visible = false; p.userData.keep = true; scene.add(p); return p; })();
    function neonize(night, dusk, kind){
      scene.background = skyTex(night ? ["#04020d", "#140a33", "#2b1158"] : dusk ? ["#1a0b3d", "#b0306a", "#ff9a3c"] : ["#1b1f45", "#3b4f8c", "#8f7fb8"]);
      stars.visible = night; scene.fog = new THREE.Fog(kind === "fog" ? 0x3a1a5a : night ? 0x0a0620 : 0x2a1550, cur.dist*(kind === "fog" ? 0.6 : 2.5), cur.dist*(kind === "fog" ? 3 : 9)); fogK = kind === "fog" ? [0.6, 3] : [2.5, 9];
      wallMat.color.set(0x23264a); wallMat.emissive.set(0xffffff); wallMat.emissiveIntensity = night ? 0.55 : 0.18; roofMat.color.set(0x1a1b36);
      waterMat.color.set(0x07142e); waterMat.emissive = waterMat.emissive || new THREE.Color(); waterMat.emissive.set(0x0b3b8c); waterMat.emissiveIntensity = 0.55; waterMat.metalness = 0.7; waterMat.roughness = 0.15;
      hemi.color.set(0x8a6cff); hemi.groundColor.set(0x120a2a); hemi.intensity = 0.75; sun.color.set(dusk ? 0xff6b9a : 0xb388ff); sun.intensity = 0.7;
      rainMat.color.set(0x5ff0ff); rainMat.opacity = 0.85; snowMat.size = 3.4; snowMat.color.set(0xe6f7ff); snowMat.blending = THREE.AdditiveBlending;
      forest.forEach(m => { if (!m.userData.neon){ m.userData.neon = true; m.material = keep(new THREE.MeshLambertMaterial({ color: 0x9a9aa4 })); } });
      renderer.toneMappingExposure = 1.15; }
    function applySeason(){ const se = seasonNow(); if (aerial && !tilesOn) aerial.set(se);
      bareTwins.forEach(([leafy, bare]) => { const off = tilesOn && leafy !== (bareHand && bareHand[0]); leafy.visible = !off && se !== "winter"; bare.visible = !off && se === "winter"; });   // winter swaps leaves for bare branches
      forest.forEach(m => { if (!m.instanceColor || m.userData.evergreen) return; if (!base.has(m)) base.set(m, m.instanceColor.array.slice()); const b = base.get(m), a = m.instanceColor.array;
      for (let i = 0; i < m.count; i++){ const k = i*3, h = (i*2654435761 >>> 0) % 100; cc.setRGB(b[k], b[k + 1], b[k + 2]);
        if (se === "fall" && h < 78) cc.lerp(new THREE.Color(FALL[h % FALL.length]), 0.75);
        else if (se === "winter" && h < 70) cc.setRGB(0.36, 0.31, 0.27);
        else if (se === "spring") cc.lerp(new THREE.Color(0x8fb54f), 0.22);
        a[k] = cc.r; a[k + 1] = cc.g; a[k + 2] = cc.b; } m.instanceColor.needsUpdate = true; }); }
    function apply(){
      kind = wxNow(); const tod = todNow(), night = tod === "night", dusk = tod === "sunset";
      rain.visible = kind === "rain"; snow.visible = kind === "snow"; if (rain.visible || snow.visible) seed();
      const fogCol = night ? 0x1b2640 : kind === "fog" ? 0xc9ccd0 : kind === "rain" ? 0x8d949c : kind === "snow" ? 0xd7dbe0 : dusk ? 0xe8b48c : 0xbcd2ea;
      fogK = kind === "fog" ? [0.55, 2.8] : kind === "rain" || kind === "snow" ? [1.3, 5.5] : night ? [3, 12] : null;
      scene.fog = fogK ? new THREE.Fog(fogCol, cur.dist*fogK[0], cur.dist*fogK[1]) : null;
      scene.background = kind === "clear" || night ? skyTex(night ? ["#0c1424", "#1d2c4a", "#3a4d73"] : dusk ? ["#3b4f86", "#d98a63", "#ffd3a1"] : ["#3f7fd0", "#8fbbe8", "#e3eef7"]) : new THREE.Color(fogCol);
      const tint = night ? 0x7380a0 : dusk ? 0xffd2b0 : kind === "rain" ? 0xb4b8bd : kind === "snow" ? 0xe9edf2 : kind === "fog" ? 0xd0d3d6 : 0xffffff;
      tintNow = tint; tileMats.forEach(m => m.color && m.color.set(tint));
      waterMat.color.set(night ? 0x46525c : dusk ? 0x73777c : kind === "clear" ? 0x3d5a62 : 0x46575a);   // the Hudson is gray-green, not bright blue
      wallMat.color.set(night ? 0xb4bccb : 0xffffff); roofMat.color.set(night ? 0xa9b2c4 : 0xffffff); if (photoRoofMat) photoRoofMat.color.copy(roofMat.color); hemi.color.set(night ? 0x8ea6d6 : 0xffffff); hemi.groundColor.set(night ? 0x0a0d14 : 0x6f7a66);
      hemi.intensity = night ? 0.9 : kind === "clear" ? 1.5 : 1.15; sun.intensity = night ? 0.25 : kind === "clear" ? (dusk ? 1.6 : 2.5) : 0.9; sun.color.set(dusk ? 0xffb37a : night ? 0x9fb4ff : 0xfff3df);
      wallMat.emissiveIntensity = night ? 0.9 : 0; lamps.visible = night || dusk; nightNow = night || dusk; applySeason(); if (NEON) neonize(night, dusk, kind); renderer.shadowMap.needsUpdate = true;
      panel.querySelectorAll("select[data-k]").forEach(q => { q.value = st[q.dataset.k]; }); invalidate();
    }
    let fogK = null;
    const skies = {}; function skyTex(stops){ const k = stops.join(); if (skies[k]) return skies[k]; const c = document.createElement("canvas"); c.width = 4; c.height = 256; const g = c.getContext("2d"), lg = g.createLinearGradient(0, 0, 0, 256);
      lg.addColorStop(0, stops[0]); lg.addColorStop(0.55, stops[1]); lg.addColorStop(1, stops[2]); g.fillStyle = lg; g.fillRect(0, 0, 4, 256); const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return (skies[k] = t); }
    function step(now){ if (scene.fog && fogK){ scene.fog.near = cur.dist*fogK[0]; scene.fog.far = cur.dist*fogK[1]; }
      if (!rain.visible && !snow.visible){ last = now; return false; }
      const dt = Math.min(0.05, (now - (last || now))/1000); last = now; const fall = (kind === "rain" ? 2.2 : 0.18)*box*dt, bot = cur.ty - box*0.1;
      for (let i = 0; i < N; i++){ const k = i*6; let y = pos[k + 1] - fall*vel[i];
        if (kind === "snow"){ pos[k] += Math.sin(now/900 + i)*0.002*box; pos[k + 2] += Math.cos(now/1100 + i)*0.002*box; }
        if (y < bot){ y = cur.ty + box*0.9; pos[k] = cur.tx + (rnd() - 0.5)*box*2; pos[k + 2] = cur.tz + (rnd() - 0.5)*box*2; }
        pos[k + 1] = y; pos[k + 3] = pos[k]; pos[k + 4] = y - (kind === "rain" ? 0.02*box : 0); pos[k + 5] = pos[k + 2]; }
      g.attributes.position.needsUpdate = true; return true; }
    const panel = document.createElement("div"); panel.className = "wx-panel";
    /* Three small buttons: Scene, Events, Style. Each opens one menu; only one is open at a time. */
    const opt = (k, label, list) => '<label><span>' + label + '</span><select data-k="' + k + '">' + list.map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join("") + '</select></label>';
    const ico = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
    const MENUS = [
      ["scene", "Scene", ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
        opt("wx", "Weather", [["live", "Live"], ["clear", "Sun"], ["rain", "Rain"], ["snow", "Snow"], ["fog", "Fog"]]) + opt("tod", "Time", [["live", "Live"], ["day", "Day"], ["sunset", "Sunset"], ["night", "Night"]]) +
        opt("season", "Season", [["live", "Live"], ["spring", "Spring"], ["summer", "Summer"], ["fall", "Fall"], ["winter", "Winter"]]) + '<button type="button" class="sc-live">Reset to live</button>'],
      ["events", "Events", ico('<path d="M5 21V4M5 4h13l-3 4 3 4H5"/>'),
        [["chute", "Parachute drop"], ["cannon", "Fire cannon"], ["parade", "Parade"], ["retreat", "Retreat"], ["pt", "PT run"], ["game", "Game day"], ["ball", "Ball games"]].map(([v, t]) => '<button type="button" data-ev="' + v + '">' + t + '</button>').join("")],
      ["style", "Style", ico('<path d="M12 3a9 9 0 100 18c1.6 0 2-1.2 1.4-2.2-.8-1.4.1-2.8 1.7-2.8H17a4 4 0 004-4c0-5-4-9-9-9z"/><circle cx="8" cy="11" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/>'),
        '<button type="button" data-style="real" aria-pressed="' + !NEON + '">Real look</button><button type="button" data-style="neon" aria-pressed="' + NEON + '">Neon game</button>']];
    panel.innerHTML = MENUS.map(([id, t, i, body]) => '<div class="sc-menu" id="sc-' + id + '" data-menu="' + id + '" role="group" aria-label="' + t + '" hidden>' + body + '</div>').join("") +
      '<div class="sc-bar">' + MENUS.map(([id, t, i]) => '<button type="button" class="sc-btn" data-open="' + id + '" aria-expanded="false" aria-controls="sc-' + id + '">' + i + '<span>' + t + '</span></button>').join("") + '</div>';
    const openMenu = id => { panel.querySelectorAll(".sc-menu").forEach(m => { m.hidden = m.dataset.menu !== id; }); panel.querySelectorAll(".sc-btn").forEach(q => q.setAttribute("aria-expanded", q.dataset.open === id ? "true" : "false")); };
    panel.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.open){ openMenu(b.getAttribute("aria-expanded") === "true" ? null : b.dataset.open); return; }
      if (b.classList.contains("sc-live")){ st.wx = st.tod = st.season = "live"; apply(); return; }
      if (b.dataset.style){ if ((b.dataset.style === "neon") === NEON){ openMenu(null); return; } try{ localStorage.setItem("bf-style", b.dataset.style); sessionStorage.setItem("bf-3d-once", "1"); }catch(x){} location.href = location.pathname + "?style=" + b.dataset.style + location.hash; return; }
      if (b.dataset.ev){ openMenu(null); if (b.dataset.ev === "chute") sky.drop(); else events.start(b.dataset.ev); } });
    panel.addEventListener("change", e => { if (e.target.dataset.k){ st[e.target.dataset.k] = e.target.value; apply(); } });
    panel.addEventListener("keydown", e => { if (e.key !== "Escape") return; const q = panel.querySelector('.sc-btn[aria-expanded="true"]'); if (q){ openMenu(null); q.focus(); } });
    canvas.addEventListener("pointerdown", () => openMenu(null));   // tap the map to close
    stage.appendChild(panel);
    // live: real weather + daylight at West Point right now (falls back to clear/day if offline)
    fetch("https://api.open-meteo.com/v1/forecast?latitude=41.39&longitude=-73.96&current=weather_code,is_day&timezone=America%2FNew_York").then(r => r.json()).then(j => {
      const c = j.current.weather_code, h = new Date().getHours();
      st.liveWx = c === 45 || c === 48 ? "fog" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95 ? "rain" : "clear";
      st.liveTod = !j.current.is_day ? "night" : (h >= 17 && h <= 19) ? "sunset" : "day"; apply(); }).catch(() => apply());
    return { step, live: () => rain.visible || snow.visible, apply, panel, tint: () => tintNow };
  })();

  worldReady = true;
  retheme(); resize(); applyCam(); draw(); placeLabels();
  if (!NEON && /tiles=google/.test(location.search)) startTiles().catch(e => stopTiles(e));   // our own LiDAR-measured model is the default; Google photo tiles only on request
  return {
    highlight, retheme, skip, zoom,
    setActive(on){ active = on; if (on){ resize(); invalidate(); } else { skip(); if (raf){ cancelAnimationFrame(raf); raf = 0; } } },
    goTo(p){   // "Where is it?": red pin over the place, then fly there (null = remove the pin)
      if (pin){ pin.removeFromParent(); pin = null; } if (!p){ invalidate(); return; }
      const T = p.bi != null && tops[p.bi], top = Math.max(T ? T.top : 0, gy(p.x, p.y) + (p.h || 0)*S), tz = T && D.buildings[p.bi].tw ? Math.max(top, D.buildings[p.bi].tw[4]*S) : top;
      const red = keep(new THREE.MeshBasicMaterial({ color: 0xe0243c, toneMapped: false, depthTest: false, transparent: true })); pin = new THREE.Group();
      const cone = new THREE.Mesh(keep(new THREE.ConeGeometry(0.42, 1.1, 20)), red), ball = new THREE.Mesh(keep(new THREE.SphereGeometry(0.5, 20, 14)), red); cone.rotation.x = Math.PI; cone.position.y = 0.55; ball.position.y = 1.25;
      pin.add(cone, ball); pin.children.forEach(m => { m.renderOrder = 20; }); pin.position.set(p.x*S, tz + 0.15, -p.y*S); pin.userData.keep = true; scene.add(pin);
      atHome = false; fly({ tx: p.x*S, ty: (gy(p.x, p.y) + tz)/2, tz: -p.y*S, az: HOME.az + 0.3, pol: 0.95, dist: 24 }, 700); invalidate(); },
    flyHome(instant){ atHome = true; fly(homeFor(), instant ? 0 : 520); },
    focus(id, done){ const l = o.landmarks.find(q => q.id === id); if (!l){ if (done) done(); return; } atHome = false; const p = V(l.x, l.y, (l.h || 0)/2);
      fly(tilesOn ? { tx: p.x, ty: p.y, tz: p.z, az: HOME3D.az + 0.35, pol: 1.22, dist: 9 } : { tx: p.x, ty: p.y, tz: p.z, az: HOME.az + 0.4, pol: 1.08, dist: 17 }, 650, done); },
    flyAway(ms, done){ atHome = false; const a = -1.035, az = cur.az + Math.atan2(Math.sin(a - cur.az), Math.cos(a - cur.az)), p = V(1500, 1330, 0); fly({ tx: p.x, ty: 8, tz: p.z, az, pol: 1.3, dist: 46 }, ms, done, k => k*k*(1.35 - .35*k)); },   // lift off toward the Josh's House sign, over the river
    playIntro(done){ const to = homeFor(), p = V(650, 1250, 0); atHome = true; Object.assign(cur, { tx: p.x, ty: 0, tz: p.z, az: 0.15, pol: 1.44, dist: 200 }); fly(to, 4600, done); },
    dispose(){ dead = true; if (aerial) aerial.dispose(); world.panel.remove(); if (card) card.remove(); stage.querySelectorAll(".legend-banner").forEach(q => q.remove()); if (tiles){ tiles.dispose(); tiles = null; } if (credit) credit.remove(); if (raf) cancelAnimationFrame(raf); off.forEach(f => f()); if (ro) ro.disconnect(); disposables.forEach(d => d.dispose()); renderer.dispose(); }
  };
}
