/* The basketball court's moving parts: the two roof halves slide out over the lawn and the glass side walls sink into the floor,
   so the court becomes an outdoor court. One switch by the walkway door runs both. Called once from app.js with H.court. */
export function sportsParts({ THREE, scene, H, keep, S }){
  const C = H.court; if (!C) return { tools: [], step(){} };
  const cm = (C.x0 + C.x1)/2, g = new THREE.Group(); scene.add(g);
  const metal = keep(new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: .45, metalness: 1 })), wood = keep(new THREE.MeshStandardMaterial({ color: 0xb08a62, roughness: .7 }));
  const glass = keep(new THREE.MeshStandardMaterial({ color: 0x0a1012, roughness: .05, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide }));
  const boxM = (w, h, d, m) => new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), m);
  // roof halves: dark metal on top, timber underneath
  const roof = [-1, 1].map(s => { const o = new THREE.Group(), w = (C.x1 - C.x0)/2 + .3, d = C.z1 - C.z0 + .6; const top = boxM(w, .16, d, metal); top.position.y = .18; const und = boxM(w, .1, d, wood); o.add(top, und); o.userData.x = cm + s*w/2; o.position.set(o.userData.x, C.roof + .05, (C.z0 + C.z1)/2); g.add(o); return o; });
  // glass wall panels on both long sides (the west side leaves the walkway door)
  const spans = [[C.x0 - .2, [[C.z0, -6.9], [-4.7, C.z1]]], [C.x1 + .2, [[C.z0, C.z1]]]], panels = [];
  for (const [x, list] of spans) for (const [a, b] of list){ const n = Math.max(1, Math.round((b - a)/2.9)), w = (b - a)/n; for (let i = 0; i < n; i++){ const p = new THREE.Group(), z = a + w*(i + .5);
      const gl = boxM(.04, C.h - .1, w - .1, glass); gl.position.y = (C.h - .1)/2; p.add(gl); for (const y of [.04, C.h - .1]){ const f = boxM(.12, .1, w, metal); f.position.y = y; p.add(f); } for (const s of [-1, 1]){ const f = boxM(.12, C.h, .08, metal); f.position.set(0, C.h/2, s*(w/2 - .04)); p.add(f); }
      p.position.set(x, 0, z); g.add(p); panels.push(p); } }
  g.traverse(o => { if (o.isMesh){ o.renderOrder = o.material === glass ? 3 : 0; } });
  let goal = 0, k = 0; const col = [0, 1, 2].map(i => H.colliders[C.col + i]), top = col.map(c => c[5]);
  const tools = [{ id: "court-roof", tool: true, at: [C.x0 + .25, 1.3, -7.25], r: .25, reach: 2.6, get label(){ return goal ? "Close the court (roof and walls)" : "Open the court to the sky"; }, fn(){ goal = goal ? 0 : 1; S.tone(goal ? 90 : 120, goal ? 140 : 70, 2, .05, "sawtooth"); } }];
  return { tools, get open(){ return k; }, step(dt){ if (Math.abs(goal - k) < 1e-4) return; k += Math.sign(goal - k)*Math.min(Math.abs(goal - k), dt/6);
    const e = k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2)/2, r = Math.min(1, e*1.6), w = Math.max(0, e*1.6 - .6)/1;
    roof.forEach((o, i) => { o.position.x = o.userData.x + (i ? 1 : -1)*8*r; }); panels.forEach(p => { p.position.y = -C.h*Math.min(1, w); });
    col.forEach((c, i) => { c[5] = w > .7 ? -99 : top[i]; }); } };
}
