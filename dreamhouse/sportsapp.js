/* The basketball court's moving parts: the two roof halves fold up on hinges at the outer walls and the glass side walls sink into the floor,
   so the court becomes an outdoor court. One switch by the walkway door runs both. Called once from app.js with H.court. */
export function sportsParts({ oak, exterior, THREE, scene, H, keep, S, me, cam, setMode, say }){
  const doors = doorParts({ oak, exterior, THREE, scene, H, keep, S, me }), lift = liftParts({ THREE, scene, H, keep, S, me, say }), rides0 = rideParts({ THREE, scene, H, keep, S, me, cam, setMode, say }), rides = { tools: [...rides0.tools, ...lift.tools, ...seatParts({ H, me })], get riding(){ return rides0.riding; }, step(dt){ rides0.step(dt); doors(dt); lift.step(dt); } }, C = H.court; if (!C) return rides;
  const cm = (C.x0 + C.x1)/2, g = new THREE.Group(); scene.add(g);
  const metal = keep(new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: .45, metalness: 1 })), wood = keep(new THREE.MeshStandardMaterial({ color: 0xb08a62, roughness: .7 }));
  const glass = keep(new THREE.MeshStandardMaterial({ color: 0x0a1012, roughness: .05, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide }));
  const boxM = (w, h, d, m) => new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), m);
  // roof halves: dark metal on top, timber underneath
  const roof = [-1, 1].map(s => { const o = new THREE.Group(), w = (C.x1 - C.x0)/2 + .3, d = C.z1 - C.z0 + .6; const top = boxM(w, .16, d, metal); top.position.set(-s*w/2, .18, 0); const und = boxM(w, .1, d, wood); und.position.x = -s*w/2; o.add(top, und); o.userData.s = s; o.position.set(cm + s*w, C.roof + .05, (C.z0 + C.z1)/2); g.add(o); return o; });   // each half hinges on its outer wall and folds up to stand on it
  // glass wall panels on both long sides (the west side leaves the walkway door)
  const spans = [[C.x0 - .2, [[C.z0, -6.9], [-4.7, C.z1]]], [C.x1 + .2, [[C.z0, C.z1]]]], panels = [];
  for (const [x, list] of spans) for (const [a, b] of list){ const n = Math.max(1, Math.round((b - a)/2.9)), w = (b - a)/n; for (let i = 0; i < n; i++){ const p = new THREE.Group(), z = a + w*(i + .5);
      const gl = boxM(.04, C.h - .1, w - .1, glass); gl.position.y = (C.h - .1)/2; p.add(gl); for (const y of [.04, C.h - .1]){ const f = boxM(.12, .1, w, metal); f.position.y = y; p.add(f); } for (const s of [-1, 1]){ const f = boxM(.12, C.h, .08, metal); f.position.set(0, C.h/2, s*(w/2 - .04)); p.add(f); }
      p.position.set(x, 0, z); g.add(p); panels.push(p); } }
  g.traverse(o => { if (o.isMesh){ o.renderOrder = o.material === glass ? 3 : 0; } });
  let goal = 0, k = 0; const col = [0, 1, 2].map(i => H.colliders[C.col + i]), top = col.map(c => c[5]);
  const tools = [{ id: "court-roof", tool: true, at: [C.x0 + .25, 1.3, -7.25], r: .25, reach: 2.6, get label(){ return goal ? "Close the court (roof and walls)" : "Open the court to the sky"; }, fn(){ goal = goal ? 0 : 1; S.tone(goal ? 90 : 120, goal ? 140 : 70, 2, .05, "sawtooth"); } }];
  tools.push(...rides.tools);
  return { tools, get open(){ return k; }, get riding(){ return rides.riding; }, step(dt){ rides.step(dt); if (Math.abs(goal - k) < 1e-4) return; k += Math.sign(goal - k)*Math.min(Math.abs(goal - k), dt/6);
    const e = k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2)/2, r = Math.min(1, e*1.6), w = Math.max(0, e*1.6 - .6)/1;
    roof.forEach(o => { o.rotation.z = -o.userData.s*r*Math.PI*.49; }); panels.forEach(p => { p.position.y = -C.h*Math.min(1, w); p.visible = w < .999; });
    col.forEach((c, i) => { c[5] = w > .7 ? -99 : top[i]; }); } };
}

/* Seats you can sit in (loungers, the fire pit couch): E sits you down facing the view, you can turn your head but not all the way round; walking or E again stands you up (app.js holds you there while me.seat is set). */
function seatParts({ H, me }){ return (H.seats || []).map((q, i) => ({ id: "seat" + i, tool: true, at: [q.x, q.y - .55, q.z], r: .55, reach: 2.6, get label(){ return me.seat === q ? "Stand up" : "Sit down"; }, fn(){ if (me.seat === q){ me.seat = null; return; } me.seat = q; me.yaw = q.yaw; me.pitch = q.pitch || 0; me.vx = me.vz = 0; } })); }
/* Doors that swing open by themselves as you walk up to them (the big front doors), and swing shut behind you.
   The lake-side glass walls are sliding panels: the one you walk up to slides aside over its neighbor. */
function doorParts({ oak, exterior, THREE, scene, H, keep, S, me }){
  const list = (H.doors || []).map(d => { const g = new THREE.Group(), W = Math.abs(d.w), s = Math.sign(d.w), wood = keep(new THREE.MeshStandardMaterial({ map: oak.map, normalMap: oak.normal, normalScale: new THREE.Vector2(.32,.32), roughnessMap: oak.rough, color: 0xc59471, roughness: .71, envMap: exterior, envMapIntensity: .24 })), metal = keep(new THREE.MeshStandardMaterial({ color: 0x473b31, roughness: .31, metalness: .84, envMap: exterior })), glass = keep(new THREE.MeshStandardMaterial({ color: 0x101820, roughness: .08, envMap: exterior, envMapIntensity: 1.25, transparent: true, opacity: .82 }));
      const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(keep(geo), m); o.position.set(x, y, z); g.add(o); return o; };
      add(new THREE.BoxGeometry(W, d.h, .09), wood, s*W/2, d.h/2, 0);
      for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(W - .3, .009, .1), metal, s*W/2, .5 + i*.5, 0);   // grooves across the slab
      add(new THREE.BoxGeometry(.22, d.h - .9, .1), glass, s*(W - .5), d.h/2, 0);   // a tall glass slot by the free edge
      for (const z of [-.12, .12]) { add(new THREE.BoxGeometry(.04, 1.8, .04), metal, s*(W - .95), 1.15, z); for (const y of [.35, 1.95]) add(new THREE.BoxGeometry(.04, .04, .12), metal, s*(W - .95), y, z*.6); }   // long pull bars both sides
      g.position.set(d.hinge[0], d.y, d.hinge[1]); scene.add(g); const c = H.colliders[d.col], top = c ? c[5] : 0; return { d, g, c, top, k: 0 }; });
  const gM = keep(new THREE.MeshStandardMaterial({ color: 0x0d1416, roughness: .04, metalness: .2, transparent: true, opacity: .2, depthWrite: false })), fM = keep(new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: .5 })), hM = keep(new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: .3, metalness: .9 }));
  const runs = {}; (H.glassdoors || []).forEach((d, i) => { const g = new THREE.Group(), w = d.x1 - d.x0, m = (geo, mat, x, y) => { const o = new THREE.Mesh(keep(geo), mat); o.position.set(x, y, 0); g.add(o); return o; };
    m(new THREE.BoxGeometry(w - .1, d.h - .1, .02), gM, 0, d.h/2).renderOrder = 3; for (const [x, y, sx, sy] of [[0, .035, w, .07], [0, d.h - .035, w, .07], [-w/2 + .035, d.h/2, .07, d.h], [w/2 - .035, d.h/2, .07, d.h]]) m(new THREE.BoxGeometry(sx, sy, .05), fM, x, y);
    for (const s of [-1, 1]) m(new THREE.BoxGeometry(.03, .9, .04), hM, s*(w/2 - .15), 1.05);
    g.position.set((d.x0 + d.x1)/2, 0, d.z); scene.add(g); const c = H.colliders[d.col], key = d.x0 < -4.19 ? "a" : "b"; (runs[key] = runs[key] || []).push({ d, g, c, top: c ? c[5] : 0, k: 0, w, s: 1 }); });
  let pick = {};
  const slide = dt => { for (const key in runs){ const L = runs[key], near = Math.abs(me.z + 20) < 2.4 && me.y < 1.6; let t = -1;
      if (near){ t = L.findIndex(o => me.x >= o.d.x0 && me.x < o.d.x1); if (Math.abs(me.z + 20) < .6 && pick[key] >= 0 && L[pick[key]].k > .3) t = pick[key]; } pick[key] = t;
      L.forEach((o, i) => { const goal = i === t ? 1 : 0; if (Math.abs(goal - o.k) < 1e-4) return; if (goal && o.k < .02){ const mid = (o.d.x0 + o.d.x1)/2; o.s = i === 0 ? 1 : i === L.length - 1 ? -1 : me.x < mid ? 1 : -1; S.tone(300, 220, .25, .015, "sine"); }
        o.k += Math.sign(goal - o.k)*Math.min(Math.abs(goal - o.k), dt/.6); const e = o.k*o.k*(3 - 2*o.k); o.g.position.x = (o.d.x0 + o.d.x1)/2 + o.s*e*o.w*.93; o.g.position.z = o.d.z + (i % 2 ? .05 : -.05)*(e > 0 ? 1 : 0); if (o.c) o.c[5] = e > .55 ? -99 : o.top; }); } };
  return dt => { slide(dt); for (const o of list){ const d = o.d, mx = d.hinge[0] + d.w/2, near = Math.hypot(me.x - mx, me.z - d.hinge[1]) < 3.4 && Math.abs(me.y - d.y) < 1.6, goal = near ? 1 : 0;
      if (Math.abs(goal - o.k) < 1e-4) continue; if (goal && !o.k) S.tone(160, 120, .5, .03, "triangle"); o.k += Math.sign(goal - o.k)*Math.min(Math.abs(goal - o.k), dt/.7); const e = o.k*o.k*(3 - 2*o.k);
      o.g.rotation.y = d.open*e*Math.PI*.48; if (o.c) o.c[5] = e > .25 ? -99 : o.top; } };
}

/* The glass lift in the tower's spiral: a real car that rides between the four stops. Buttons inside pick a floor, a button on each
   landing calls it; the shaft's glass doors slide open at the floor where the car stands. H.lift.y is the car floor (lodge.js walks on it). */
function liftParts({ THREE, scene, H, keep, S, me, say }){
  const L = H.lift; if (!L || !L.stops) return { tools: [], step(){} }; const tools = [], names = ["Ground floor", "Second floor", "Third floor", "Top deck"];
  const M = (c, o = {}) => keep(new THREE.MeshStandardMaterial({ color: c, roughness: .35, ...o })), metal = M(0x202124, { metalness: .9 }), steel = M(0xb8bcc0, { metalness: 1, roughness: .25 }), glass = M(0x0c1214, { roughness: .05, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }), glow = new THREE.MeshBasicMaterial({ color: 0xfff2dc }), btnOff = () => M(0x2a2c30, { metalness: .5, emissive: 0x000000 });
  const R = L.r - .03, car = new THREE.Group(), ang = .42; scene.add(car);
  const ring = (r0, r1, y, m) => { const o = new THREE.Mesh(keep(new THREE.RingGeometry(r0, r1, 48)), m); o.rotation.x = -Math.PI/2; o.position.y = y; car.add(o); return o; };
  ring(0, R, .02, steel); const cl = ring(0, R, 2.55, glow); cl.rotation.x = Math.PI/2; ring(R - .06, R, 2.56, metal).rotation.x = Math.PI/2;
  const wall = new THREE.Mesh(keep(new THREE.CylinderGeometry(R, R, 2.5, 48, 1, true, Math.PI/2 + ang, 2*Math.PI - 2*ang)), glass); wall.position.y = 1.29; car.add(wall);   // open toward +x (the door)
  for (const a of [ang, -ang]) { const p = new THREE.Mesh(keep(new THREE.BoxGeometry(.06, 2.55, .06)), metal); p.position.set(Math.cos(a)*R, 1.28, -Math.sin(a)*R); car.add(p); }
  const rail = new THREE.Mesh(keep(new THREE.TorusGeometry(R - .1, .018, 6, 40, 2*Math.PI - 2*ang - .3)), steel), rg = new THREE.Group(); rail.rotation.x = Math.PI/2; rg.add(rail); rg.rotation.y = -(ang + .15); rg.position.y = 1; car.add(rg);
  // the button panel on the back wall (west), facing the door
  const panel = new THREE.Mesh(keep(new THREE.BoxGeometry(.04, .95, .28)), metal); panel.position.set(-R + .06, 1.25, 0); car.add(panel); const bl = new THREE.PointLight(0xfff0dd, 1.2, 3.5, 2); bl.position.set(0, 2.3, 0); car.add(bl);
  let goal = 0, moving = false, wait = 0; const at = i => L.stops[i];
  const go = i => { if (Math.abs(L.y - at(i)) < .01 && !moving){ say("You're already on the " + names[i].toLowerCase(), 1600); return; } goal = i; moving = true; wait = .6; S.tone(660, 660, .2, .05); say("Going to the " + names[i].toLowerCase(), 1800); };
  names.forEach((n, i) => { const b = new THREE.Mesh(keep(new THREE.CylinderGeometry(.035, .035, .02, 16)), btnOff()); b.rotation.z = Math.PI/2; b.position.set(-R + .085, .95 + i*.2, 0); car.add(b);
    const t = { id: "lift" + i, tool: true, quiet: true, hl: b, at: [0, 0, 0], r: .09, reach: 1.8, label: n, fn: () => go(i), car: b }; tools.push(t); });
  // on every landing: glass doors in the shaft that slide aside, and a call button on the frame
  const land = L.stops.map((y, i) => { const g = new THREE.Group(); g.position.set(L.x + L.r, y, L.z); scene.add(g); const leaves = [-1, 1].map(s => { const o = new THREE.Group(), gl = new THREE.Mesh(keep(new THREE.BoxGeometry(.03, 2.35, .52)), glass), f = new THREE.Mesh(keep(new THREE.BoxGeometry(.05, 2.4, .04)), metal); f.position.z = s*.25; o.add(gl, f); o.position.set(.02, 1.18, s*.27); g.add(o); return o; });
      const hdr = new THREE.Mesh(keep(new THREE.BoxGeometry(.08, .12, 1.3)), metal); hdr.position.set(.02, 2.42, 0); g.add(hdr);
      const cb = new THREE.Mesh(keep(new THREE.BoxGeometry(.05, .16, .1)), btnOff()); cb.position.set(.08, 1.2, -.78); g.add(cb); const sp = new THREE.Mesh(keep(new THREE.BoxGeometry(.04, .3, .14)), metal); sp.position.set(.06, 1.2, -.78); g.add(sp);
      tools.push({ id: "call" + i, tool: true, quiet: true, hl: cb, at: [L.x + L.r + .1, y + 1.2, L.z - .78], r: .12, reach: 2.2, label: "Call the lift", fn: () => { if (Math.abs(L.y - y) < .01 && !moving) return; goal = i; moving = true; wait = .3; S.tone(880, 880, .15, .05); say("The lift is on its way", 1500); } });
      return { leaves, k: 0, c: H.colliders[L.doorCol + i], top: y + 2.4 }; });
  const wp = new THREE.Vector3();
  return { tools, step(dt){ const inside = Math.hypot(me.x - L.x, me.z - L.z) < L.r - .05 && Math.abs(me.y - L.y) < .9;
      if (moving){ if (wait > 0) wait -= dt; else { const d = at(goal) - L.y, v = Math.sign(d)*Math.min(Math.abs(d), dt*1.4); L.y += v; if (inside){ me.y = L.y; me.vy = 0; me.air = false; } if (Math.abs(d) < 1e-3){ L.y = at(goal); moving = false; S.tone(1320, 1320, .3, .05); } } }
      car.position.set(L.x, L.y, L.z);
      tools.forEach(t => { if (t.car){ t.car.getWorldPosition(wp); t.at[0] = wp.x + .03; t.at[1] = wp.y; t.at[2] = wp.z; } });
      land.forEach((l, i) => { const open = !moving && Math.abs(L.y - at(i)) < .01 ? 1 : 0; l.k += Math.sign(open - l.k)*Math.min(Math.abs(open - l.k), dt/.8); l.leaves.forEach((o, j) => { o.position.z = (j ? 1 : -1)*(.27 + l.k*.5); }); if (l.c) l.c[5] = l.k > .8 ? -99 : l.top; }); } };
}

/* Rides that take over the camera for a while (the slide, a go-kart lap) and two quick toys (a tee shot, the steel plates). */
function rideParts({ THREE, scene, H, keep, S, me, cam, setMode, say }){
  const tools = [], v3 = new THREE.Vector3(), look = new THREE.Vector3(); let ride = null;
  const kartM = new THREE.Group(); { const m = c => keep(new THREE.MeshStandardMaterial({ color: c, roughness: .4 })), b = (w, h, d, c, x, y, z) => { const o = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), m(c)); o.position.set(x, y, z); kartM.add(o); };
    b(.95, .12, 1.5, 0xe23a12, 0, .14, -.2); b(.5, .06, .3, 0x111111, 0, .45, -.75); b(.9, .1, .25, 0x111111, 0, .2, -1.05); kartM.visible = false; scene.add(kartM); }
  const begin = r => { ride = { t: 0, u: 0, v: 0, ...r }; setMode("game"); };
  const finish = (x, y, z, yaw) => { ride = null; kartM.visible = false; me.x = x; me.y = y; me.z = z; me.vx = me.vz = 0; me.vy = 0; me.yaw = yaw; me.pitch = 0; me.air = true; setMode("walk"); };
  if (H.slide){ const L = H.slide; tools.push({ id: "slide", tool: true, at: [L.top[0], L.top[1] - .2, L.top[2]], r: .5, reach: 2.8, label: "Ride the slide", fn(){ S.tone(300, 120, .4, .05, "square"); begin({ k: "slide", wait: .8 }); } }); }
  if (H.kart){ const K = H.kart; tools.push({ id: "kart", tool: true, at: [K.start[0], K.start[1] + .5, K.start[2] - 2], r: .5, reach: 2.6, label: "Drive a lap in the go-kart", fn(){ say("Lights out and away you go", 2000); kartM.visible = true; begin({ k: "kart", wait: 1 }); } }); }
  let golf = null; if (H.golf){ const G = H.golf, bm = new THREE.Mesh(keep(new THREE.SphereGeometry(.03, 12, 8)), keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3 }))); bm.position.set(...G.tee); scene.add(bm);
    tools.push({ id: "golf", tool: true, at: [G.tee[0] - 2.6, G.tee[1] + .85, G.tee[2] + 1], r: .35, reach: 2.6, label: "Grab the driver and tee off", fn(){ if (golf) return; S.hit(); const ace = Math.random() < .15, a = Math.random()*2*Math.PI, d = ace ? 0 : 1.2 + Math.random()*7, end = [G.pin[0] + Math.cos(a)*d, G.pin[1] + .02, G.pin[2] + Math.sin(a)*d]; golf = { t: 0, from: G.tee, end, ace }; } });
    golf = null; var gstep = dt => { if (!golf) return; golf.t += dt/4.2; const t = Math.min(1, golf.t), p = golf.from.map((v, i) => v + (golf.end[i] - v)*t); p[1] += Math.sin(t*Math.PI)*32; bm.position.set(...p); if (t >= 1){ say(golf.ace ? "HOLE IN ONE!! The whole Compound heard that." : "On the green, " + Math.round(Math.hypot(golf.end[0] - H.golf.pin[0], golf.end[2] - H.golf.pin[2])*3.28) + " feet from the pin", 3600); if (golf.ace) S.tone(500, 1200, .8, .06, "triangle"); const g = golf; golf = null; setTimeout(() => { if (!golf) bm.position.set(...H.golf.tee); }, 5000); } }; }
  if (H.golfsim) tools.push({ id: "golfsim", tool: true, at: H.golfsim, r: .3, reach: 2.4, label: "Hit a drive on the simulator", fn(){ S.hit(); const c = 230 + Math.round(Math.random()*90), sp = 2100 + Math.round(Math.random()*900), m = ["down the middle", "a touch of draw", "slight fade", "pured it"][Math.floor(Math.random()*4)]; setTimeout(() => say(c + " yd carry, " + sp + " rpm spin, " + m, 3400), 500); } });
  if (H.range){ const R = H.range; tools.push({ id: "range", tool: true, at: [R.line[0] + .5, 1.15, R.line[1]], r: .4, reach: 2.6, label: "Shoot the steel", fn(){ S.hit(); const p = R.plates[Math.floor(Math.random()*R.plates.length)], d = Math.hypot(p[0] - R.line[0], p[2] - R.line[1]); setTimeout(() => { S.tone(1900, 1700, .5, .05, "triangle"); say("Ding! " + Math.round(d) + " m plate", 1500); }, d/340*1000 + 60); } }); }
  const moving = (H.sliders || []).map(d => { const g = new THREE.Group(), [x0, y0, z0, x1, y1, z1] = d.box, w = x1 - x0, hh = y1 - y0, dd = z1 - z0, M = c => keep(new THREE.MeshStandardMaterial({ color: c, roughness: .75 }));
      const add = (sx, sy, sz, c, px, py, pz) => { const o = new THREE.Mesh(keep(new THREE.BoxGeometry(sx, sy, sz)), M(c)); o.position.set(px, py, pz); g.add(o); return o; }; let red = null;
      if (d.kind === "shelf"){ add(w, hh, dd, 0x3b2416, 0, 0, 0); const cols = [0x7a1f1a, 0x1f3a5a, 0x2f4a2a, 0x8a6a3a, 0x3a2a4a, 0xa08060]; for (let r = 0; r < 5; r++){ let x = -w/2 + .08; while (x < w/2 - .1){ if (r === 2 && x > .26 && x < .4){ red = add(.05, .34, .2, 0xc81414, .35, -hh/2 + .12 + r*.44 + .17, dd/2 + .13); red.rotation.z = -.06; x = .4; continue; } const bw = .03 + Math.random()*.05, bh = .25 + Math.random()*.12; add(bw, bh, .2, cols[Math.floor(Math.random()*cols.length)], x + bw/2, -hh/2 + .12 + r*.44 + bh/2, dd/2 + .1); x += bw + .005; } add(w - .1, .03, .3, 0x2a180e, 0, -hh/2 + .1 + r*.44, dd/2 + .1); } }
      else add(w, hh, dd, 0xd9d4ca, 0, 0, 0);
      g.position.set((x0 + x1)/2, (y0 + y1)/2, (z0 + z1)/2); g.userData.home = g.position.clone(); scene.add(g); const c = H.colliders[d.col], top = c[5]; let goal = 0, k = 0;
      const bookAt = new THREE.Vector3(); tools.push({ id: d.id, tool: true, quiet: true, exact: !!red, hl: red ? null : g, get at(){ if (!red) return d.at; red.getWorldPosition(bookAt); bookAt.z += .1; return bookAt.toArray(); }, r: red ? .07 : .45, reach: 2.6, get label(){ return goal ? d.open : d.label; }, fn(){ goal = goal ? 0 : 1; S.tone(goal ? 140 : 110, goal ? 90 : 150, 1.2, .04, "sawtooth"); say(goal ? d.say : d.shut || "It slides back. Nobody saw a thing.", 3200); } });
      return dt => { if (Math.abs(goal - k) < 1e-4) return; k += Math.sign(goal - k)*Math.min(Math.abs(goal - k), dt/1.6); const e = k*k*(3 - 2*k); g.position.set(g.userData.home.x + d.slide[0]*e, g.userData.home.y, g.userData.home.z + d.slide[2]*e); c[5] = e > .8 ? -99 : top; }; });
  return { tools, get riding(){ return !!ride; }, step(dt){ moving.forEach(f => f(dt)); if (typeof gstep === "function") gstep(dt); if (!ride) return; const r = ride; r.t += dt;
    if (r.k === "slide"){ const L = H.slide; if (r.t < r.wait){ const p = L.f(0); cam.position.set(p[0], p[1] + .9, p[2]); look.set(...L.f(.03)); cam.lookAt(look); return; }
      const p0 = L.f(r.u), p1 = L.f(Math.min(1, r.u + .002)), ds = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) || 1e-3, slope = (p0[1] - p1[1])/ds; r.v = Math.max(r.u > (L.cut || .12) ? 14 : 5, Math.min(24, r.v + (12*slope - .02*r.v)*dt)); r.u += r.v*dt/L.len;
      if (r.u >= 1){ S.swish(); const e = L.f(1); return finish(e[0], -.02, -25.2, 0); }
      const p = L.f(r.u), a = L.f(Math.min(1, r.u + 6/L.len)); cam.position.set(p[0], p[1] + .75, p[2]); look.set(a[0], a[1] + .55, a[2]); cam.lookAt(look);
        /* lean into the turns: roll toward the inside of the curve, like riding up the banked wall */
        { const d = 1.2/L.len, q0 = L.f(Math.min(1, r.u + d)), q1 = L.f(Math.min(1, r.u + 2*d)), n = v => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0]/l, v[2]/l]; }, tA = n([q0[0] - p[0], 0, q0[2] - p[2]]), tB = n([q1[0] - q0[0], 0, q1[2] - q0[2]]), k = [(tB[0] - tA[0])/1.2, (tB[1] - tA[1])/1.2], fw = n([a[0] - p[0], 0, a[2] - p[2]]), rt = [-fw[1], fw[0]], goal = r.u < (L.cut || 0) ? 0 : -Math.max(-.5, Math.min(.5, (k[0]*rt[0] + k[1]*rt[1])*2.6));
          r.roll = (r.roll || 0) + (goal - (r.roll || 0))*Math.min(1, dt*5); cam.rotateZ(r.roll); }
        return; }
    if (r.k === "kart"){ const K = H.kart; if (r.t < r.wait){ const p = K.f(0); cam.position.set(p[0], p[1] + .95, p[2]); look.set(...K.f(.01)); look.y += .8; cam.lookAt(look); return; }
      const ahead = K.f((r.u + 12/K.len) % 1), p = K.f(r.u % 1), turn = Math.abs(Math.atan2(ahead[2] - p[2], ahead[0] - p[0]) - Math.atan2(K.f((r.u + 1/K.len) % 1)[2] - p[2], K.f((r.u + 1/K.len) % 1)[0] - p[0])) % Math.PI, vmax = 15 - Math.min(9, turn*14);
      r.v += Math.sign(vmax - r.v)*Math.min(Math.abs(vmax - r.v), dt*(vmax > r.v ? 5 : 12)); r.u += r.v*dt/K.len; S.tone(70 + r.v*9, 70 + r.v*9, .05, .012, "sawtooth");
      if (r.u >= 1){ say("Lap time " + r.t.toFixed(1) + " s", 3000); return finish(K.start[0] + 1.5, K.start[1], K.start[2], Math.PI/2); }
      const a = K.f((r.u + 4/K.len) % 1); cam.position.set(p[0], p[1] + .95, p[2]); look.set(a[0], a[1] + .8, a[2]); cam.lookAt(look);
      kartM.position.set(p[0], p[1], p[2]); kartM.lookAt(v3.set(a[0], p[1], a[2])); kartM.rotateY(Math.PI); } } };
}
