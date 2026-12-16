/* The Compound's grounds east and north of the lodge: the loop driveway, the 12-car garage, the sports pavilion
   (basketball court with a roof and side walls that open, the gym beside it), the tennis court and the covered walkways.
   The moving roof and walls are made in sportsapp.js from H.court. Runs in the browser and in node (src/bake.mjs). */
// openings in the lawn (the garage ramp, the stairwell down from the gym walkway): no grass there and the land is not ground
export const HOLES = [[3.9, 30, 8.6, 46], [33, 8.3, 35, 14.3]];
export function addGrounds(K, h){
  const { at, zone, quad, box, cbox, soft, lathe, cyl, ball, tube, sheet, wall, block, blockAt, post, floor, light, rnd, seed } = K, PI = Math.PI;
  const { can, plant, cards, lantern, pine, land, WARM } = h, COOL = [.85, .93, 1], T = .3, GY = -.15, zones = [], Z = (x0, z0, x1, z1, y0, y1, n) => zones.push([x0, z0, x1, z1, y0, y1, n]);
  const STONE = ["out", "lstone"], room = (z, m = "wall", t) => [z, m, t];
  const asph = (x0, z0, x1, z1) => { zone("out", () => quad("asphalt", [x0, GY + .02, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { step: 1.2 })); floor(x0, z0, x1, z1, GY + .02); };
  const pave = (x0, z0, x1, z1, y = -.02, m = "stone") => { zone("out", () => box(m, x0, y - .25, z0, x1, y, z1, { no: "y", step: .9 })); floor(x0, z0, x1, z1, y); };
  const beam = (x0, z0, x1, z1, y, d = .3, w = .25, m = "timber") => Math.abs(x1 - x0) > Math.abs(z1 - z0) ? box(m, x0, y - d, (z0 + z1)/2 - w/2, x1, y, (z0 + z1)/2 + w/2) : box(m, (x0 + x1)/2 - w/2, y - d, z0, (x0 + x1)/2 + w/2, y, z1);

  /* ---------- loop driveway: a ring around a fountain island, out to the road ---------- */
  const LC = [-13, 27], LR0 = 8.5, LR1 = 14.5;   // the ring runs under the porte-cochere at the front door (lodge.js), the forecourt and the road join it
  zone("out", () => { sheet("asphalt", 64, 2, (s, q) => { const a = s*2*PI, r = LR0 + (LR1 - LR0)*q; return [LC[0] + Math.cos(a)*r, GY + .03, LC[1] + Math.sin(a)*r]; }, { uv: (s, q, p) => [p[0]*.5, -p[2]*.5] });
    for (const r of [LR0]) sheet("cap", 64, 1, (s, q) => { const a = s*2*PI, rr = r + (q - .5)*.3; return [LC[0] + Math.cos(a)*rr, GY + .07, LC[1] + Math.sin(a)*rr]; });
    // the island: lawn, a low stone basin with a three-tier fountain, and a big old pine
    sheet("grass", 40, 2, (s, q) => { const a = s*2*PI, r = (LR0 - .15)*q; return [LC[0] + Math.cos(a)*r, GY + .1, LC[1] + Math.sin(a)*r]; }, { uv: (s, q, p) => [p[0]*.4, -p[2]*.4] });
    lathe("lstone", LC[0], GY, LC[1], [[3.2, 0], [3.2, .55], [2.9, .6], [2.9, .3], [.001, .3]], 48); lathe("pooltile", LC[0], GY + .29, LC[1], [[2.88, .2], [.001, .2]], 40);
    lathe("cap", LC[0], GY + .3, LC[1], [[.35, 0], [.3, 1.1], [1.2, 1.15], [1.15, 1.3], [.2, 1.3], [.16, 2.1], [.7, 2.15], [.65, 2.3], [.1, 2.3], [.06, 2.9], [.001, 3]], 32);
    for (let i = 0; i < 10; i++){ const a = (i + .5)/10*2*PI, x = LC[0] + Math.cos(a)*(LR1 + 1.3), z = LC[1] + Math.sin(a)*(LR1 + 1.3); if (z < LC[1] + 2 || Math.abs(x - LC[0]) < 6 || (x > -3 && z > 33)) continue; lantern(x, GY, z, 1, 4); }
    for (let i = 0; i < 12; i++){ const a = (i + .5)/12*2*PI, r = 5.2; cards(LC[0] + Math.cos(a)*r, GY + .3, LC[1] + Math.sin(a)*r, .6, 30, .3, [.8, 1, .7]); } });
  post(LC[0], LC[1], 3.4, -1, 3);
  // the road out: from the far side of the ring, downhill and away
  zone("out", () => sheet("asphalt", 2, 30, (s, q) => { const z = 37 + q*96, x = -13 + Math.sin(q*2.6)*12 + (s - .5)*6.6; return [x, land(x, z) + .05, z]; }, { flip: true, uv: (s, q, p) => [p[0]*.5, -p[2]*.5] }));

  /* ---------- the garage, all underground at the basement's level: 12 cars, a lift in the detailing bay, a lounge at the end.
     Cars come down a ramp from the end of the loop drive (bay 2 is the lane), people come in by the tunnel or the stair by the gym ---------- */
  const GB = -3.6, G = { x0: -5, x1: 38, z0: 8, z1: 30, h: 3.3, bays: 8, bw: 4.5, y: GB }, LX = G.x0 + G.bays*G.bw, GT = GB + G.h, RP = { x0: 3.9, x1: 8.6, z0: G.z1, z1: 46 }, S2 = { x0: 33, x1: 35, zt: 8.3, zb: 14.3 };
  const lane = 2, bayX = i => G.x0 + G.bw*(i + .5), front = [0, 1, 3, 4, 5, 6], back = [0, 1, 2, 4, 5], liftBay = 6;
  // the ramp: concrete with grooves, stone retaining walls that rise a little above the lawn, a roll-up door at the bottom
  zone("out", () => { sheet("cap", 2, 16, (s, q) => { const z = RP.z0 + (RP.z1 - RP.z0)*q, x = RP.x0 + (RP.x1 - RP.x0)*s; return [x, GB + (GY - GB)*q, z]; }, { flip: true, uv: (s, q, p) => [p[0]*.5, p[2]*.5] });
    for (let i = 1; i < 32; i++){ const q = i/32, z = RP.z0 + (RP.z1 - RP.z0)*q; quad("black", [RP.x0 + .2, GB + (GY - GB)*q + .006, z], [RP.x1 - RP.x0 - .4, 0, 0], [0, .004, -.04], { step: 9 }); }
    for (const [x, s] of [[RP.x0, 1], [RP.x1, -1]]){ sheet("lstone", 16, 1, (u, q) => { const z = RP.z0 + (RP.z1 - RP.z0)*u, yb = GB + (GY - GB)*u; return [x, yb + (GY + .6 - yb)*q, z]; }, { both: true, uv: (u, q, p) => [p[2]*.6, p[1]*.6] }); box("cap", x - (s > 0 ? .3 : 0), GY + .6, RP.z0, x + (s > 0 ? 0 : .3), GY + .68, RP.z1); }
    for (let i = 0; i < 4; i++){ const z = RP.z0 + 2 + i*4, y = GB + (GY - GB)*(z - RP.z0)/(RP.z1 - RP.z0); for (const x of [RP.x0 + .06, RP.x1 - .06]) light(x, y + 1, z, 2, WARM, { r: .1 }); }
    box("metal", RP.x0, GT - .45, G.z1 - .2, RP.x1, GT - .1, G.z1 + .3); for (const x of [RP.x0, RP.x1]) box("metal", x - .08, GB, G.z1 - .1, x + .08, GT - .45, G.z1 + .3); });
  block(RP.x0 - .3, RP.z0, RP.x0, RP.z1, GB, GY + .7); block(RP.x1, RP.z0, RP.x1 + .3, RP.z1, GB, GY + .7);
  // the lane to the garage: off the road, a smooth bend that lines up square with the top of the ramp
  { const W = RP.x1 - RP.x0, cx = (RP.x0 + RP.x1)/2 - 8, cz = RP.z1, y = GY + .045; zone("out", () => { sheet("asphalt", 2, 1, (u, q) => [-9 + (cx + 9)*u, y, cz + 8 + (q - .5)*W], { flip: true, uv: (s, q, p) => [p[0]*.5, -p[2]*.5] });
      sheet("asphalt", 20, 2, (u, q) => { const a = PI/2*(1 - u), r = 8 + (q - .5)*W; return [cx + Math.cos(a)*r, y, cz + Math.sin(a)*r]; }, { flip: true, uv: (s, q, p) => [p[0]*.5, -p[2]*.5] }); }); }
  // the shell: concrete walls, the ramp door in front, the tunnel door at the back, a door into the lounge
  { wall("x", G.z1, T, G.x0, G.x1, GB, GT, [[RP.x0, RP.x1, GB, GB + 2.8]], ["out", "lstone"], room("garage", "wall"), { step: .6 });
    wall("x", G.z0, T, G.x0, LX, GB, GT, [[12.45, 14.15, GB, GB + 2.4]], room("garage", "wall"), null, { step: .6 }); wall("x", G.z0, T, LX, G.x1, GB, GT, [], room("glounge", "wall"), null, { step: .6 });
    wall("z", G.x0, T, G.z0, G.z1, GB, GT, [], room("garage", "wall"), null, { step: .6 }); wall("z", G.x1, T, G.z0, G.z1, GB, GT, [], null, room("glounge", "wall"), { step: .6 });
    fl("garage", "stone", G.x0, G.z0, LX, G.z1, GB); zone("garage", () => quad("ceil", [G.x0, GT - .3, G.z0], [LX - G.x0, 0, 0], [0, 0, G.z1 - G.z0], { step: .8 }));
    Z(G.x0, G.z0, LX, G.z1, GB - .5, GT, "garage"); }
  const CARS = [[1.2, .1, .08], [.04, .05, .06], [.9, .9, .92], [.1, .2, .55], [.95, .62, .05], [.12, .3, .16], [.55, .05, .06], [.3, .3, .32], [.9, .4, .06], [.05, .4, .6], [.75, .75, .7], [.2, .12, .4]];
  const car = (x, z, ry, c, truck, y = GB) => at(x, y, z, ry, () => { const L = truck ? 2.5 : 2.3, Hb = truck ? .75 : .52, Wd = 1.0;
    soft("white", 0, (truck ? .55 : .32), 0, L*2, Hb, Wd*2, .14, { t: c, seg: 7 }); soft("kglass", truck ? .3 : -.15, (truck ? .55 : .32) + Hb - .05, 0, truck ? 1.8 : 2.0, truck ? .55 : .42, Wd*1.75, .18, { seg: 7 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) at(sx*L*.66, truck ? .42 : .34, sz*(Wd - .02), 0, () => { cyl("black", 0, -.13, 0, truck ? .42 : .34, .26, 18); cyl("chrome", 0, .13, 0, truck ? .25 : .22, .005, 14); }, PI/2);
    for (const sz of [-1, 1]){ quad("glow", [L + .001, (truck ? .85 : .55), sz*.7 - .15*sz], [0, 0, sz*.3], [0, .07, 0]); quad("led", [-L - .001, (truck ? .85 : .6), sz*.7], [0, 0, -sz*.3], [0, .05, 0], { t: [1, .05, .05] }); }
    if (y === GB) blockAt(L*2 + .3, Wd*2 + .3, 1.6); });
  zone("garage", () => { let n = 0; front.forEach(i => car(bayX(i), 25.6, -PI/2, CARS[n++], i === 6)); back.forEach(i => car(bayX(i), 12.6, PI/2, CARS[n++], false));
    for (let i = 0; i < G.bays; i++){ const x = bayX(i); if (i !== lane) for (const z of [12.6, 25.6]){ quad("led", [x - 1.3, GB + .005, z - 2.7], [2.6, 0, 0], [0, 0, .05], { t: [.6, .7, 1] }); quad("led", [x - 1.3, GB + .005, z + 2.65], [2.6, 0, 0], [0, 0, .05], { t: [.6, .7, 1] }); }
      for (const z of [12.6, 19, 25.6]) can(x, GT - .3, z, 4); if (i && i !== lane && i !== lane + 1) box("cap", G.x0 + G.bw*i - .06, GB, 9.4, G.x0 + G.bw*i + .06, GB + .12, 16); }
    // the detailing bay: a two-post lift holding the 12th car up, tool chests and a hose reel
    const bx = bayX(liftBay); for (const s of [-1, 1]){ box("padorange", bx + s*1.55 - .14, GB, 12.6 - .2, bx + s*1.55 + .14, GT - .35, 12.6 + .2); post(bx + s*1.55, 12.6, .25, GB, GT); for (const d of [-1.1, 1.1]) box("steel", bx + s*1.55 - .05, GB + 1.42, 12.6 + d*.0, bx + s*.3, GB + 1.48, 12.6 + d); }
    car(bx, 12.6, PI/2, CARS[n++], false, GB + 1.5); block(bx - 1.2, 10.2, bx + 1.2, 15, GB + 1.2, GT);
    for (const x of [bx - 1.6, bx + .6]) { box("padblue", x, GB, 8.35, x + 1, GB + 1.1, 8.95); for (let k = 0; k < 6; k++) box("steel", x + .05, GB + .15 + k*.16, 8.96, x + .95, GB + .2 + k*.16, 8.97); box("black", x, GB + 1.1, 8.35, x + 1, GB + 1.14, 8.95); } block(bx - 1.6, 8.3, bx + 1.6, 9, GB, GB + 1.2);
    cyl("padorange", bayX(7), GB + 1.6, 8.45, .35, .25, 20);
    // checkered floor stripe down the aisle, a painted lane from the ramp door, a neon name over the lounge glass
    for (let i = 0; i < LX - G.x0; i++) quad(i % 2 ? "black" : "white", [G.x0 + i, GB + .004, 18.6], [1, 0, 0], [0, 0, -.6], { step: 9 });
    for (const x of [RP.x0 + .1, RP.x1 - .2]) quad("led", [x, GB + .005, G.z1 - .2], [.1, 0, 0], [0, 0, -8], { t: [1, .8, .3] });
    quad("led", [LX - .2, GB + 2.5, 14], [0, 0, 10], [0, .12, 0], { t: [1, .25, .15] }); light(LX - 1, GB + 2.4, 19, 2, [1, .3, .2], { r: .3 }); });
  // the lounge: sofa facing the cars through glass, a bar fridge, a TV, the stair up to the gym walkway
  wall("z", LX, .12, G.z0, G.z1, GB, GT - .3, [[15, 17, GB, GB + 2.5]], room("glounge", "wall"), room("garage", "wall"), { solid: true });
  zone("glounge", () => { quad("glass", [LX + .07, GB + .1, 9], [0, 0, 5.5], [0, 2.6, 0], { step: 9 }); fl("glounge", "wood", LX, G.z0, G.x1, G.z1, GB + .01); for (const [a, b, c, d] of [[LX, G.z0, S2.x0, G.z1], [S2.x1, G.z0, G.x1, G.z1], [S2.x0, S2.zb, S2.x1, G.z1]]) quad("ceil", [a, GT - .3, b], [c - a, 0, 0], [0, 0, d - b], { step: .8 });
    soft("leather", LX + 2.4, GB + .08, 21, 1, .42, 4.2, .08, { seg: 6 }); soft("leather", LX + 2.75, GB + .5, 21, .3, .5, 4.2, .07, { seg: 6 }); block(LX + 1.8, 18.8, LX + 3, 23.2, GB, GB + .9);
    box("black", G.x1 - .25, GB + 1.1, 18.6, G.x1 - .2, GB + 2.3, 22.8); box("steel", G.x1 - .9, GB, 26.5, G.x1 - .2, GB + 1.6, 27.4); block(G.x1 - .95, 26.4, G.x1, 27.5, GB, GB + 1.7);
    soft("rug", LX + 3.5, GB + .01, 21, 4, .02, 5, .01, { seg: 8, t: [.6, .5, .45] }); for (const z of [12, 20, 27]) can(LX + 3.5, GT - .3, z, 2.5);
    // stair: solid steps up to the walkway, glass rails, a slot of daylight overhead
    const n = 20; for (let i = 0; i < n; i++){ const z1 = S2.zb - i*(S2.zb - S2.zt)/n, z0 = z1 - (S2.zb - S2.zt)/n, y = GB + (i + 1)*(GY - GB)/n; box("oak", S2.x0, y - .05, z0, S2.x1, y, z1); box("cap", S2.x0, GB, z0, S2.x1, y - .05, z1, { no: "Y" }); }
    for (const x of [S2.x0 - .05, S2.x1 + .05]) { sheet("glass", 1, 1, (s, q) => { const z = S2.zb - (S2.zb - S2.zt)*s, y = GB + (GY - GB)*s; return [x, y + .05 + q*.95, z]; }, { both: true }); tube("chrome", [[x, GB + 1.02, S2.zb + .3], [x, GB + 1.02, S2.zb], [x, GY + 1.02, S2.zt]], .025, 6); } });
  Z(LX, G.z0, G.x1, G.z1, GB - .5, GT, "glounge");
  // at the top: the stairwell is open to the sky under a glass canopy, with rails round it, off the gym's back walkway
  zone("out", () => { for (const x of [S2.x0 - .05, S2.x1 + .05]) { quad("glass", [x, GY, S2.zb], [0, 0, S2.zt - S2.zb], [0, 1.05, 0], { step: 9 }); box("chrome", x - .03, GY + 1.02, S2.zt, x + .03, GY + 1.07, S2.zb); }
    quad("glass", [S2.x0, GY, S2.zb + .05], [S2.x1 - S2.x0, 0, 0], [0, 1.05, 0], { step: 9 }); box("chrome", S2.x0, GY + 1.02, S2.zb + .02, S2.x1, GY + 1.07, S2.zb + .08);
    for (const s of [-1, 1]) sheet("lstone", 20, 1, (u, q) => { const x = s < 0 ? S2.x0 : S2.x1, z = S2.zt + (S2.zb - S2.zt)*u, yb = GB + (GY - GB)*(1 - u); return [x, yb + (GY - yb)*q, z]; }, { flip: s > 0 });
    box("metal", S2.x0 - .4, 2.9, S2.zt - .2, S2.x1 + .4, 3.05, S2.zb + .2); for (const [x, z] of [[S2.x0 - .3, S2.zb], [S2.x1 + .3, S2.zb]]) cbox("metal", x, GY, z, .1, 3.05 - GY, .1); can((S2.x0 + S2.x1)/2, 2.9, 11, 2); });
  block(S2.x0 - .12, S2.zt, S2.x0, S2.zb + .1, GB, GY + 1.1); block(S2.x1, S2.zt, S2.x1 + .12, S2.zb + .1, GB, GY + 1.1); block(S2.x0, S2.zb, S2.x1, S2.zb + .12, GY - .5, GY + 1.1);
  const holes = HOLES;
  const gStair = (x, z, y) => { let v = null;
    if (x >= RP.x0 && x <= RP.x1 && z >= RP.z0 && z <= RP.z1) v = GB + (GY - GB)*(z - RP.z0)/(RP.z1 - RP.z0);
    if (x >= S2.x0 - .02 && x <= S2.x1 + .02 && z >= S2.zt - .02 && z <= S2.zb + .02) v = Math.min(GY, Math.max(GB, GB + (GY - GB)*(S2.zb - z)/(S2.zb - S2.zt)));
    return v !== null && v <= y + .55 ? v : null; };

  /* ---------- the sports pavilion: basketball court under a roof that slides open, glass walls that lift, the gym beside it ---------- */
  const C = { x0: 22, x1: 36, z0: -17, z1: -2.5, h: 5.6, roof: 7.2 }, cm = (C.x0 + C.x1)/2;
  pave(16, -6.8, C.x0, -4.8); zone("out", () => { box("timber", 16, 3, -7.1, C.x0, 3.25, -4.5); box("metal", 15.9, 3.25, -7.2, C.x0, 3.35, -4.4); for (const x of [17, 19.5]) for (const z of [-7, -4.6]) cbox("metal", x, 0, z, .12, 3, .12); can(18, 3, -5.8, 2.5); can(20.5, 3, -5.8, 2.5); });
  // the hoop ends: stone walls with pads; the long sides are the moving glass walls
  for (const [z, s] of [[C.z0, -1], [C.z1, 1]]) wall("x", z, T, C.x0 - .3, C.x1 + .3, -.3, C.roof, s > 0 ? [[28, 30, 0, 2.4]] : [], s < 0 ? room("court", "paint") : STONE, s < 0 ? STONE : room("court", "paint"), { step: .6 });
  zone("court", () => { quad("court", [C.x0, 0, C.z1], [C.x1 - C.x0, 0, 0], [0, 0, C.z0 - C.z1], { step: .35, uv: [0, 0, 1, 1] }); floor(C.x0 - .3, C.z0, C.x1 + .3, C.z1, 0);
    // steel trusses that stay when the roof slides away, with the court lights hanging from them
    for (const z of [-15, -12.3, -9.75, -7.2, -4.5]){ box("metal", C.x0 - .3, C.roof - .45, z - .1, C.x1 + .3, C.roof - .3, z + .1); box("metal", C.x0 - .3, C.h, z - .06, C.x1 + .3, C.h + .1, z + .06); for (let i = 0; i <= 10; i++){ const x = C.x0 + i*1.4; tube("metal", [[x, C.h + .1, z], [x + (i % 2 ? -.7 : .7), C.roof - .45, z]], .03, 5); }
      for (const x of [cm - 4, cm, cm + 4]){ tube("black", [[x, C.h, z], [x, C.h - .4, z]], .01, 5); lathe("black", x, C.h - .72, z, [[.24, 0], [.2, .12], [.06, .3], [.04, .34]], 18); lathe("glow", x, C.h - .7, z, [[1e-4, 0], [.21, 0]], 16); light(x, C.h - .76, z, 12, COOL, { down: true, r: .18 }); } }
    for (const x of [C.x0 - .3, C.x1 + .3 - .25]) box("metal", x, C.h, C.z0, x + .25, C.roof, C.z1);
    const pad = (x, z, ry, n, w, c) => { for (let i = 0; i < n; i++) if (c(i)) at(x, 0, z, ry, () => soft(c(i), (i - (n - 1)/2)*w, .1, .04, w - .02, c(i) === "padorange" ? 2 : 3.2, .09, .035, { seg: 5 })); };
    pad(cm, C.z0 + .15, 0, 11, 1.23, i => i > 3 && i < 7 ? "padorange" : "padblue"); pad(cm, C.z1 - .15, PI, 11, 1.23, i => i > 3 && i < 7 ? null : "padblue");
    for (const [z, s] of [[C.z0, 1], [C.z1, -1]]) at(cm, 0, z + s*.15, s > 0 ? 0 : PI, () => { for (const x of [-.5, .5]){ tube("black", [[x, 4, 0], [x*.7, 3.6, 1.02]], .035, 6); tube("black", [[x, 2.7, 0], [x*.7, 3, 1.02]], .035, 6); } box("clear", -.9, 2.9, 1.1, .9, 3.97, 1.12); for (const [a, b, c, d] of [[-.93, 2.87, .93, 2.92], [-.93, 3.95, .93, 4], [-.93, 2.87, -.88, 4], [.88, 2.87, .93, 4]]) box("black", a, b, 1.08, c, d, 1.14); for (const [a, b, c, d] of [[-.3, 3.1, .3, 3.13], [-.3, 3.52, .3, 3.55], [-.3, 3.1, -.27, 3.55], [.27, 3.1, .3, 3.55]]) box("white", a, b, 1.121, c, d, 1.125); const R = .23, zc = 1.12 + .15 + R; tube("padorange", Array.from({ length: 25 }, (_, i) => [Math.cos(i/12*PI)*R, 3.05, zc + Math.sin(i/12*PI)*R]), .011, 6); box("padorange", -.07, 3, 1.12, .07, 3.06, zc - R); sheet("net", 24, 5, (u, q) => { const a = u*2*PI, r = R*(1 - .42*Math.pow(q, .7)); return [Math.cos(a)*r, 3.05 - q*.42, zc + Math.sin(a)*r]; }, { both: true, uv: (u, q) => [u*12, q*4] }); });
    at(C.x1 - 1.2, 0, -15.6, -.6, () => { for (const x of [-.6, .6]) for (const z of [-.18, .18]) tube("steel", [[x, 0, z], [x, 1.2, z]], .018, 6); for (const y of [.25, .65, 1.05]) for (const z of [-.1, .1]) tube("steel", [[-.6, y, z], [.6, y, z]], .012, 5); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) if ((i + j*3) % 5) ball("leather", -.42 + i*.28, .375 + j*.4, 0, .12, 14, { t: [2, 1.7, 1] }); blockAt(1.4, .6, 1.3); });
    for (const x of [C.x0 + .8, C.x1 - .8]) at(x, 0, -9.75, PI/2, () => { box("oak", -1.3, .42, -.17, 1.3, .47, .17); for (const xx of [-1.1, 1.1]) box("black", xx - .03, 0, -.15, xx + .03, .42, .15); blockAt(2.6, .4, .5); });
    // a scoreboard over the gym door
    box("black", 27.3, 3.3, C.z1 - .25, 30.7, 4.5, C.z1 - .15); quad("led", [30.5, 3.5, C.z1 - .26], [-3, 0, 0], [0, .8, 0], { t: [1, .3, .1] }); });
  Z(C.x0 - .3, C.z0, C.x1 + .3, C.z1, -1, C.roof + .5, "court");
  // the gym: rubber floor, a mirror wall, racks, a bench, treadmills facing out to the lawn
  { const g0 = C.z1, g1 = 6; wall("z", C.x0, T, g0, g1, -.3, 3.6, [[-1, 4, .9, 2.8]], room("gym", "wall"), STONE, { step: .6 }); wall("z", C.x1, T, g0, g1, -.3, 3.6, [], STONE, room("gym", "wall"), { step: .6 });
    wall("x", g1, T, C.x0, C.x1, -.3, 3.6, [[33, 35, 0, 2.5]], STONE, room("gym", "wall"), { step: .6 });
    zone("out", () => { quad("glass", [C.x0, .9, 4], [0, 0, -5], [0, 1.9, 0], { step: 9 }); box("metal", C.x0 - .5, 3.6, g0, C.x1 + .5, 3.85, g1 + .5); });
    fl("gym", "black", C.x0, g0, C.x1, g1, 0); zone("gym", () => { quad("ceil", [C.x0, 3.3, g0], [C.x1 - C.x0, 0, 0], [0, 0, g1 - g0], { step: .8 }); quad("mirror", [C.x1 - .16, .3, g0 + .4], [0, 0, 5.2], [0, 2.4, 0], { step: 2 });
      for (const [x, z] of [[25, 0], [29, 0], [33, 0], [25, 4], [29, 4]]) can(x, 3.3, z, 3);
      // squat rack with a loaded bar, dumbbell rack, bench, two treadmills, a rowing machine
      at(33.6, 0, 1, 0, () => { for (const x of [-.6, .6]) for (const z of [-.6, .6]) box("black", x - .04, 0, z - .04, x + .04, 2.3, z + .04); box("chrome", -1.1, 1.4, -.02, 1.1, 1.43, .02); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) cyl("black", s*(.8 + k*.06), 1.415, 0, .22 - k*.03, .04, 18); blockAt(1.4, 1.4, 2.3); });
      at(C.x1 - .6, 0, 4.4, PI/2, () => { box("black", -1.2, .3, -.25, 1.2, .35, .25); box("black", -1.2, .75, -.25, 1.2, .8, .25); for (let k = 0; k < 8; k++) for (const y of [.42, .87]) cyl("chrome", -1.05 + k*.3, y, 0, .06, .16, 10); blockAt(2.4, .6, 1); });
      at(29.5, 0, 1.5, PI/2, () => { box("padblue", -.6, .42, -.15, .6, .5, .15); box("black", -.05, 0, -.1, .05, .42, .1); blockAt(1.3, .4, .6); });
      for (const z of [-1, 1.3]) at(23.4, 0, z, PI/2, () => { box("black", -.9, 0, -.4, .9, .2, .4); quad("black", [-.85, .2, .35], [1.7, 0, 0], [0, 0, -.7]); box("black", .8, 0, -.38, .9, 1.3, -.32); box("black", .8, 0, .32, .9, 1.3, .38); box("black", .75, 1.2, -.38, .95, 1.5, .38); quad("glow", [.751, 1.25, .3], [0, 0, -.6], [0, .2, 0], { t: [.2, .4, .9] }); blockAt(1.9, .9, 1.5); });
      at(26.5, 0, 4.5, 0, () => { box("black", -1.2, .1, -.1, 1.2, .22, .1); box("black", -1.1, .22, -.18, -.7, .62, .18); soft("black", .2, .3, 0, .4, .08, .4, .03); blockAt(2.5, .5, .7); });
      soft("rug", 28, .01, 2, 3, .015, 2, .01, { seg: 6, t: [.15, .15, .17] }); });
    Z(C.x0, g0, C.x1, g1, -1, 3.6, "gym");
    // walkway from the gym's back door to the garage's lounge
    pave(32, 6, 36, S2.zt); zone("out", () => { box("timber", 31.8, 2.9, 5.9, 36.2, 3.1, 8.2); can(34, 2.9, 7, 2); }); }
  // the court's moving walls need colliders that sportsapp.js can switch off: one per long side, the west one split around the walkway door
  const courtCol = K.colliders.length; block(C.x0 - .35, C.z0, C.x0 - .05, -6.8, 0, C.h); block(C.x0 - .35, -4.8, C.x0 - .05, C.z1, 0, C.h); block(C.x1 + .05, C.z0, C.x1 + .35, C.z1, 0, C.h);
  // the walkway door frame on the west side stays put
  zone("court", () => { for (const z of [-6.85, -4.75]) box("metal", C.x0 - .35, 0, z - .06, C.x0 - .05, 2.6, z + .06); box("metal", C.x0 - .35, 2.6, -6.9, C.x0 - .05, 2.75, -4.7); });

  /* ---------- tennis court: hard court, net, fence, lights ---------- */
  const TN = { x0: 14, x1: 50, z0: 42, z1: 60 }, tc = [(TN.x0 + TN.x1)/2, (TN.z0 + TN.z1)/2];
  zone("out", () => { quad("blue2", [TN.x0, -.1, TN.z1], [TN.x1 - TN.x0, 0, 0], [0, 0, TN.z0 - TN.z1], { step: 1 }); floor(TN.x0, TN.z0, TN.x1, TN.z1, -.1);
    quad("padblue", [tc[0] - 11.9, -.095, tc[1] + 5.5], [23.8, 0, 0], [0, 0, -11], { step: 1 });
    const ln = (x0, z0, x1, z1) => quad("white", [x0, -.09, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { step: 9 }); const X = tc[0], Zc = tc[1];
    for (const z of [-5.485, 5.485, -4.115, 4.115]) ln(X - 11.885, Zc + z - .025, X + 11.885, Zc + z + .025); for (const x of [-11.885, 11.885]) ln(X + x - .025, Zc - 5.485, X + x + .025, Zc + 5.485);
    for (const x of [-6.4, 6.4]) ln(X + x - .025, Zc - 4.115, X + x + .025, Zc + 4.115); ln(X - 6.4, Zc - .025, X + 6.4, Zc + .025);
    // the net and its posts
    for (const s of [-1, 1]) cyl("metal", X, -.1, Zc + s*6.4, .04, 1.17, 10); sheet("net", 40, 4, (u, q) => [X, -.1 + .2 + q*.87, Zc - 6.4 + u*12.8], { both: true, uv: (u, q) => [u*64, q*4] }); box("white", X - .02, .93, Zc - 6.4, X + .02, 1, Zc + 6.4);
    // fence: dark posts and mesh all round, a gate toward the garage
    for (let x = TN.x0; x <= TN.x1 + .01; x += 3) for (const z of [TN.z0, TN.z1]) cyl("metal", x, -.1, z, .04, 3.2, 8);
    for (let z = TN.z0; z <= TN.z1 + .01; z += 3) for (const x of [TN.x0, TN.x1]) cyl("metal", x, -.1, z, .04, 3.2, 8);
    for (const [o, u] of [[[TN.x0, -.1, TN.z0], [TN.x1 - TN.x0, 0, 0]], [[TN.x1, -.1, TN.z1], [TN.x0 - TN.x1, 0, 0]], [[TN.x1, -.1, TN.z0], [0, 0, TN.z1 - TN.z0]], [[TN.x0, -.1, TN.z1], [0, 0, TN.z0 - TN.z1 + 3]]]) sheet("net", 30, 4, (u2, q) => [o[0] + u[0]*u2, o[1] + q*3.2, o[2] + u[2]*u2], { both: true, uv: (u2, q) => [u2*Math.hypot(u[0], u[2])*6, q*20] });
    for (const [x, z] of [[TN.x0 + 4, TN.z0], [TN.x1 - 4, TN.z0], [TN.x0 + 4, TN.z1], [TN.x1 - 4, TN.z1]]){ cyl("metal", x, -.1, z, .08, 7, 10); box("black", x - .5, 6.9, z - .25, x + .5, 7.3, z + .25); quad("glow", [x - .45, 6.88, z + .2], [.9, 0, 0], [0, 0, -.4]); light(x, 6.8, z + (z > tc[1] ? -1 : 1), 10, COOL, { down: true, r: .3 }); }
    for (const x of [TN.x0 + 7, TN.x1 - 7]) at(x, -.1, TN.z1 - .8, PI, () => { box("teak", -1.2, .42, -.2, 1.2, .47, .2); for (const xx of [-1, 1]) box("metal", xx - .03, 0, -.18, xx + .03, .42, .18); blockAt(2.4, .45, .5); }); });
  for (const [a, b, c, d] of [[TN.x0, TN.z0 - .1, TN.x1, TN.z0 + .1], [TN.x0, TN.z1 - .1, TN.x1, TN.z1 + .1], [TN.x1 - .1, TN.z0, TN.x1 + .1, TN.z1], [TN.x0 - .1, TN.z0, TN.x0 + .1, TN.z1 - 3]]) block(a, b, c, d, -1, 3.2);
  block(tc[0] - .05, tc[1] - 6.45, tc[0] + .05, tc[1] + 6.45, -1, 1);
  pave(11.4, 46, 14, 60, -.06);
  // a few pines and lanterns to settle it all into the land
  zone("out", () => { seed(97); for (const [x, z] of [[74, 20], [73, 5], [72, -10], [70, -30], [54, 40], [6, 56], [44, -28], [-34, 30], [-38, 44], [-30, 56], [10, 66], [30, 68]]) pine(x + rnd()*2, z + rnd()*2, 11 + rnd()*7, land(x, z));
    for (const [x, z] of [[2, 31], [2, 37], [39, 31], [39, 37], [16, -4], [16, -7.6]]) lantern(x, -.1, z, 1, 4); });
  function fl(z, m, x0, z0, x1, z1, y){ zone(z, () => quad(m, [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { step: .45 })); floor(x0, z0, x1, z1, y); }
  const rooms = [{ name: "Garage", at: [20, GB, 19.5], look: [8, GB + 1, 25] }, { name: "Garage lounge", at: [36.5, GB, 17], look: [30, GB + 1.2, 20] }, { name: "Basketball court", at: [cm, 0, -5], look: [cm, 2.4, -15] }, { name: "Gym", at: [24, 0, 4.5], look: [33, 1.2, 0] }, { name: "Tennis court", at: [17, -.1, 58.6], look: [32, 1, 51] }, { name: "Driveway", at: [-13, GY, 47], look: [-13, 2.5, 18] }];
  const zinfo = { garage: { probe: [14, GB + 1.8, 19], exp: 1.2 }, glounge: { probe: [36, GB + 1.6, 20], exp: 1.2 }, court: { probe: [cm, 2, -9.75], exp: 1.1 }, gym: { probe: [29, 1.6, 2], exp: 1.2 } };
  zones.sort((a, b) => (a[2] - a[0])*(a[3] - a[1]) - (b[2] - b[0])*(b[3] - b[1]));
  return { zones, rooms, zinfo, holes, stairY: gStair, hoop: [cm, 3.05, C.z0 + .15 + 1.5], ball: [cm + 2, .12, -8], court: { ...C, col: courtCol }, garage: G };
}
