/* The Compound's lower level, under the main house: the game room (arcade, poker, darts, beer pong), the home theater,
   the golf simulator, the speakeasy behind a bookshelf, and a secret tunnel from a hollow wall panel to the garage lounge.
   The stair comes down from the library's east end. Bookshelf and panel move in sportsapp.js (H.sliders). */
export function addLower(K, h){
  const { at, zone, quad, box, cbox, soft, lathe, cyl, ball, tube, sheet, wall, block, blockAt, floor, light, rnd, seed } = K, PI = Math.PI;
  const { can, WARM } = h, BY = -3.6, CH = BY + 3, T = .3, zones = [], Z = (x0, z0, x1, z1, n) => zones.push([x0, z0, x1, z1, BY - .5, -.35, n]);
  const R = (z, m = "wall", t) => [z, m, t], COOL = [.8, .9, 1];
  const fl = (z, m, x0, z0, x1, z1, y = BY) => { zone(z, () => quad(m, [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { step: .45 })); floor(x0, z0, x1, z1, y); };
  const cl = (z, m, x0, z0, x1, z1, y = CH) => zone(z, () => quad(m, [x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], { step: .6 }));
  const S1 = { x0: 10.55, x1: 11.85, zt: 3.4, zb: -1.6 };

  /* ---------- shell: outer walls, rooms, floors and ceilings ---------- */
  wall("z", -22, T, -8, 5, BY, -.3, [], R("thr", "rug"), R("thr")); wall("z", -22, T, -20, -8, BY, -.3, [], R("bar", "timber"), R("bar"));
  wall("z", 12, T, -20, 5, BY, -.3, [[-6.6, -5, BY, BY + 2.3]], R("tun", "cap"), R("game"));
  wall("x", 5, T, -22, 12, BY, -.3, [], R("game"), R("game"));
  wall("x", -20, T, -22, -4, BY, -.3, [], R("bar", "timber"), R("bar")); wall("x", -20, T, -4, 12, BY, -.3, [], R("gsim"), R("gsim"));
  wall("z", -9, T, -8, 5, BY, CH, [[-2.2, -.8, BY, BY + 2.3]], R("game"), R("thr", "rug"));
  wall("x", -8, T, -22, -4, BY, CH, [[-7.2, -5.6, BY, BY + 2.3]], R("game"), R("bar", "timber")); wall("x", -8, T, -4, 12, BY, CH, [[4, 5.6, BY, BY + 2.3]], R("game"), R("gsim"));
  wall("z", -4, T, -20, -8, BY, CH, [], R("gsim"), R("bar", "timber"));
  fl("game", "wood", -9, -8, 12, 5); fl("thr", "rug", -22, -8, -9, 5); fl("bar", "wood", -22, -20, -4, -8); fl("gsim", "court", -4, -20, 12, -8);
  cl("game", "ceil", -9, -8, S1.x0, 5); cl("game", "ceil", S1.x1, -8, 12, 5); cl("game", "ceil", S1.x0, -8, S1.x1, S1.zb - .05); cl("thr", "black", -22, -8, -9, 5); cl("bar", "ceilwood", -22, -20, -4, -8); cl("gsim", "ceil", -4, -20, 12, -8);
  Z(-9, -8, 12, 5, "game"); Z(-22, -8, -9, 5, "thr"); Z(-22, -20, -4, -8, "bar"); Z(-4, -20, 12, -8, "gsim");

  /* ---------- the stair down from the library ---------- */
  zone("game", () => { const n = 18; for (let i = 0; i < n; i++){ const z1 = S1.zt - i*(S1.zt - S1.zb)/n, z0 = z1 - (S1.zt - S1.zb)/n, y = -(i + 1)*3.6/n; box("oak", S1.x0, y - .06, z0, S1.x1, y + .02, z1); }
    { const ty = z => BY + (z - S1.zb)/(S1.zt - S1.zb)*3.6, X = S1.x0 - .06, Zb = S1.zb + .05;   // under the stair: a painted wall, an oak stringer and a glass rail that follows the steps down
      sheet("wall", 12, 4, (u, q) => { const z = Zb + (S1.zt - Zb)*u; return [X, BY + q*(ty(z) - .12 - BY), z]; }, { both: true });
      sheet("oak", 12, 1, (u, q) => { const z = Zb + (S1.zt - Zb)*u; return [X - .015, ty(z) - .12 + q*.26, z]; }, { both: true });
      sheet("glass", 1, 1, (u, q) => { const z = Zb + (S1.zt - Zb)*u; return [X, ty(z) + .14 + q*.86, z]; }, { both: true }); tube("chrome", [[X, BY + 1.02, Zb], [X, 1.02, S1.zt]], .025, 8); }
    quad("glass", [S1.x0 - .05, 0, S1.zb - .05], [0, 0, S1.zt - S1.zb + .05], [0, 1.05, 0], { step: 9 }); quad("glass", [S1.x0, 0, S1.zb - .05], [S1.x1 - S1.x0, 0, 0], [0, 1.05, 0], { step: 9 });
    box("chrome", S1.x0 - .07, 1.03, S1.zb - .08, S1.x0 - .02, 1.08, S1.zt); box("chrome", S1.x0, 1.03, S1.zb - .08, S1.x1, 1.08, S1.zb - .03);
    for (let i = 0; i < 6; i++){ const z = S1.zt - .5 - i*.85, y = -3.6*(S1.zt - z)/(S1.zt - S1.zb); quad("led", [S1.x1 - .01, y + .3, z - .2], [0, 0, .4], [0, .04, 0], { t: [1, .8, .55] }); } });
  block(S1.x0 - .15, S1.zb - .1, S1.x0 - .02, S1.zt, -.2, 1.1); block(S1.x0 - .15, S1.zb + .3, S1.x0 - .02, S1.zt, BY, -.2); block(S1.x0, S1.zb - .1, S1.x1, S1.zb - .02, -.2, 1.1);

  /* ---------- game room: arcade row, poker table, darts, beer pong, a sectional and a neon sign ---------- */
  zone("game", () => { for (const [x, z] of [[-6, 2], [-1, 2], [4, 2], [-6, -4], [-1, -4], [4, -4], [8.5, -5]]) can(x, CH, z, 3);
    const neon = [1, .2, .55]; quad("led", [3, BY + 2.1, 4.84], [-5, 0, 0], [0, .12, 0], { t: neon }); quad("led", [2.5, BY + 1.8, 4.84], [-4, 0, 0], [0, .08, 0], { t: [.2, .7, 1] }); light(.5, BY + 2, 4.3, 2.5, neon, { r: .3 });
    // arcade cabinets along the north wall
    for (let i = 0; i < 4; i++) at(-7.6 + i*1.2, BY, 4.35, 0, () => { box("black", -.45, 0, -.35, .45, 1.85, .35); quad("glow", [.33, 1.05, -.36], [-.66, 0, 0], [0, .5, .12], { t: [[.3, .6, 1], [1, .3, .2], [.3, 1, .4], [1, .8, .2]][i] }); box("padorange", -.45, .9, -.5, .45, .98, -.2); for (const x of [-.2, .15]) ball("padblue", x, 1, -.38, .03, 8); quad("led", [.4, 1.7, -.36], [-.8, 0, 0], [0, .12, 0], { t: [[.3, .6, 1], [1, .3, .2], [.3, 1, .4], [1, .8, .2]][i] }); blockAt(.95, .8, 1.9); });
    // poker table with six chairs
    at(3.5, BY, -1.5, 0, () => { lathe("oak", 0, 0, 0, [[.3, 0], [.15, .1], [.12, .72], [1.25, .74], [1.25, .8], [.001, .8]], 32); lathe("court", 0, .801, 0, [[1.08, 0], [.001, 0]], 32, { t: [.15, .5, .2] }); for (let i = 0; i < 6; i++){ const a = i/6*2*PI; at(Math.cos(a)*1.65, 0, Math.sin(a)*1.65, -a + PI/2, () => { soft("leather", 0, .45, 0, .48, .1, .48, .04, { seg: 4 }); soft("leather", 0, .55, .22, .48, .5, .08, .03, { seg: 4 }); box("metal", -.03, 0, -.03, .03, .45, .03); }); } for (let k = 0; k < 5; k++) cyl(["white", "padorange", "padblue", "black", "white"][k], -.4 + k*.18, .8, .3, .025, .02*(k + 2), 12); blockAt(2.6, 2.6, .9); });
    // dartboard on the theater wall with an oche line, and a beer-pong table
    at(-8.84, BY + 1.73, -5.5, PI/2, () => { lathe("black", 0, 0, 0, [[.25, 0], [.25, .04], [.001, .04]], 24); for (let r = 0; r < 4; r++) lathe(r % 2 ? "white" : "padorange", 0, .041 + r*.001, 0, [[.22 - r*.05, 0], [.001, 0]], 20); }, PI/2);
    quad("white", [-6.2, BY + .005, -6.5], [0, 0, 2], [.05, 0, 0]);
    at(1, BY, -6.4, 0, () => { box("white", -1.22, .72, -.3, 1.22, .76, .3); for (const x of [-1.1, 1.1]) for (const z of [-.25, .25]) box("black", x - .03, 0, z - .03, x + .03, .72, z + .03); for (let i = 0; i < 6; i++){ const tri = [[0, 0], [1, -.5], [1, .5], [2, -1], [2, 0], [2, 1]][i]; for (const s of [-1, 1]) lathe("padorange", s*(1.05 - tri[0]*.09), .76, tri[1]*.09, [[.035, 0], [.045, .12], [.001, .12]], 10, { t: s < 0 ? [1.4, .2, .1] : [.15, .3, 1.2] }); } blockAt(2.5, .7, .8); });
    // the sectional facing a big TV on the stair side
    { const L = [.18, .17, .2]; soft("leather", 7.45, BY + .1, -3.2, 1, .42, 3.6, .08, { seg: 6, t: L }); soft("leather", 7.05, BY + .5, -3.2, .3, .55, 3.6, .08, { seg: 6, t: L }); for (const z of [-5.1, -1.3]) soft("leather", 7.45, BY + .1, z, 1, .66, .28, .08, { seg: 5, t: L }); block(6.85, -5.25, 7.95, -1.15, BY, BY + .9);   // a deep couch facing the big TV on the east wall
      box("darkwood", 11.4, BY, -4.6, 11.85, BY + .55, -1.8, { step: .4 }); quad("led", [11.39, BY + .05, -4.55], [0, 0, 2.7], [0, .02, 0], { t: [.2, .5, 1] }); block(11.4, -4.6, 11.85, -1.8, BY, BY + .55); light(10.6, BY + 1.8, -3.2, 1.2, [.5, .6, 1], { r: .3 }); } });

  /* ---------- home theater: three tiers of recliners, a star ceiling and a big screen on the west wall ---------- */
  zone("thr", () => { quad("white", [-21.83, BY + .6, 3.6], [0, 0, -10.2], [0, 3.4*.62, 0], { t: [.9, .92, 1] }); light(-20, BY + 1.6, -1.5, 3, [.6, .65, .9], { r: .5 });
    for (const z of [4.2, -7.2]) for (let i = 0; i < 4; i++) { light(-19 + i*3, BY + 2.2, z > 0 ? z - .2 : z + .2, .6, WARM, { r: .1 }); box("timber", -19.1 + i*3, BY + 2, z - .1, -18.9 + i*3, BY + 2.4, z + .1); }
    seed(7); for (let i = 0; i < 140; i++) { const x = -21.8 + rnd()*12.6, z = -7.8 + rnd()*12.6; quad("led", [x, CH - .005, z], [.03, 0, 0], [0, 0, .03], { t: [1, .95, .85] }); }
    for (let r = 0; r < 3; r++){ const x = -17 + r*2.3, y = BY + r*.4; if (r) box("rug", x - 1.1, BY, -7, x + 1.2, y, 4); if (r) floor(x - 1.1, -7, x + 1.2, 4, y);
      for (let i = 0; i < 5; i++) at(x, y, -4.4 + i*1.6, 0, () => { soft("leather", 0, .12, 0, .85, .35, .75, .08, { seg: 5, t: [.25, .07, .06] }); soft("leather", .42, .45, 0, .18, .65, .75, .06, { seg: 5, t: [.25, .07, .06] }); for (const s of [-1, 1]) soft("leather", 0, .45, s*.42, .85, .2, .12, .04, { seg: 4, t: [.25, .07, .06] }); }); }
    for (let r = 1; r < 3; r++) for (const z of [-6.6, 3.7]) box("led", -17 + r*2.3 - 1.1, BY + r*.4 + .001, z, -17 + r*2.3 - 1.08, BY + r*.4 + .01, z + .3);
    // the popcorn machine and a sign
    at(-10, BY, 4.3, 0, () => { box("padorange", -.35, 0, -.3, .35, .8, .3); box("clear", -.33, .8, -.28, .33, 1.4, .28); box("padorange", -.35, 1.4, -.3, .35, 1.6, .3); for (let i = 0; i < 40; i++) ball("white", -.25 + rnd()*.5, .85 + rnd()*.25, -.2 + rnd()*.4, .02, 4, { t: [1.2, 1.1, .7] }); blockAt(.8, .7, 1.6); }); });
  box("rug", -11.2, BY, -2.4, -10.2, BY + .4, -.6); floor(-11.2, -2.4, -10.2, -.6, BY + .4); block(-11.2, -7, -10.2, -2.4, BY, BY + .4); block(-11.2, -.6, -10.2, 4, BY, BY + .4);

  /* ---------- golf simulator: impact screen, hitting mat, launch monitor, a lounge rail ---------- */
  zone("gsim", () => { quad("white", [-2.5, BY, -19.83], [13, 0, 0], [0, 2.95, 0], { t: [.45, .75, .5] }); quad("glow", [-2, BY + .1, -19.82], [12, 0, 0], [0, 2.7, 0], { t: [.25, .5, .7] });
    for (const x of [-2.6, 10.6]) quad("net", [x, BY, -19.8], [0, 0, 5], [0, 2.95, 0], { both: true, uv: [0, 0, 20, 12] });
    soft("court", 4, BY + .01, -13.5, 2, .04, 1.6, .01, { t: [.2, .55, .25] }); ball("white", 4, BY + .07, -13.7, .021, 10); box("black", 5.3, BY, -13.6, 5.6, BY + .25, -13.3);
    for (const [x, z] of [[0, -16], [4, -16], [8, -16], [0, -10], [8, -10]]) can(x, CH, z, 2.5); light(4, CH - .2, -13.5, 6, COOL, { down: true, r: .3 });
    for (const [a, b] of [[-3.8, 3], [5.4, 11.8]]){ box("oak", a, BY + .9, -9.6, b, BY + 1, -9.2); box("darkwood", a + .05, BY, -9.5, b - .05, BY + .9, -9.3, { step: .5 }); quad("led", [a + .1, BY + .08, -9.29], [b - a - .2, 0, 0], [0, .02, 0], { t: [.3, .8, .5] }); }   // the drink rail stops at the doorway so you walk between its ends block(-3.8, -9.6, 3, -9.2, BY, BY + 1); block(5.4, -9.6, 11.8, -9.2, BY, BY + 1);
    for (const x of [-2.5, -1, 7, 8.5, 10]) at(x, BY, -8.7, 0, () => { cyl("black", 0, 0, 0, .2, .02, 12); cyl("chrome", 0, 0, 0, .03, .7, 6); soft("leather", 0, .7, 0, .38, .08, .38, .04); }); });

  /* ---------- the speakeasy: a long bar, a lit back bar of bottles, leather booths, low warm light ---------- */
  zone("bar", () => { box("darkwood", -20, BY, -18.4, -9, BY + 1.05, -17.7); box("oak", -20.1, BY + 1.05, -18.5, -8.9, BY + 1.12, -17.55); quad("led", [-20, BY + .15, -17.69], [11, 0, 0], [0, .03, 0], { t: [1, .6, .25] });
    box("darkwood", -20.8, BY, -19.97, -8.2, BY + 2.8, -19.65); for (const y of [1.2, 1.7, 2.2]){ box("glass", -20.6, BY + y, -19.65, -8.4, BY + y + .03, -19.3); quad("led", [-20.6, BY + y + .035, -19.64], [12.2, 0, 0], [0, .02, 0], { t: [1, .7, .35] }); }
    seed(41); for (let i = 0; i < 70; i++){ const x = -20.4 + rnd()*11.8, y = BY + [1.233, 1.733, 2.233][i % 3], hgt = .22 + rnd()*.14, c = [[.4, .2, .05], [.12, .3, .12], [.6, .5, .4], [.35, .08, .06]][i % 4]; lathe("kglass", x, y, -19.48, [[.04, 0], [.04, hgt*.65], [.014, hgt*.85], [.013, hgt], [.001, hgt]], 8, { t: c }); }
    block(-20.1, -18.5, -8.9, -17.55, BY, BY + 1.1); for (let i = 0; i < 7; i++) at(-19.2 + i*1.6, BY, -16.9, 0, () => { cyl("black", 0, 0, 0, .22, .02, 12); cyl("chrome", 0, 0, 0, .03, .78, 6); soft("leather", 0, .78, 0, .4, .09, .4, .04, { t: [.35, .12, .05] }); });
    for (const z of [-12.5, -9.8]) at(-20.9, BY, z, 0, () => { soft("leather", 0, .1, 0, .7, .4, 1.9, .08, { seg: 5, t: [.35, .12, .05] }); soft("leather", -.3, .5, 0, .14, .7, 1.9, .05, { seg: 5, t: [.35, .12, .05] }); blockAt(.8, 2, .9); });
    for (const z of [-12.5, -9.8]) at(-19.6, BY, z, 0, () => { lathe("darkwood", 0, 0, 0, [[.25, 0], [.06, .05], [.05, .7], [.45, .72], [.45, .76], [.001, .76]], 20); lathe("glow", 0, .77, 0, [[.04, 0], [.04, .08], [.001, .08]], 10, { t: [1, .6, .2] }); blockAt(.9, .9, .8); });
    for (let i = 0; i < 4; i++){ const x = -19 + i*3; tube("black", [[x, CH, -18.1], [x, CH - .7, -18.1]], .008, 4); lathe("glow", x, CH - .95, -18.1, [[.001, 0], [.08, .05], [.09, .25], [.001, .26]], 12, { t: [1, .55, .2] }); light(x, CH - 1, -18.1, 1.5, [1, .6, .3], { r: .1 }); }
    light(-15, CH - .3, -11, 2.5, [1, .55, .3], { r: .4 }); });

  /* ---------- the secret tunnel to the underground garage: concrete, LED floor strips, straight north beside the house ---------- */
  const TX0 = 12.3, TX1 = 14.3, TZ1 = 8;
  wall("x", -6.8, T, 12, TX1, BY, -.3, [], R("tun", "cap"), R("tun", "cap")); wall("x", -4.8, T, 12, TX0, BY, -.3, [], R("tun", "cap"), R("tun", "cap"));
  wall("z", TX1, T, -6.8, TZ1 - .15, BY, -.3, [], R("tun", "cap"), R("tun", "cap")); wall("z", TX0, T, -4.8, TZ1 - .15, BY, -.3, [], R("tun", "cap"), R("tun", "cap"));
  fl("tun", "cap", 12, -6.8, TX1, -4.8); fl("tun", "cap", TX0, -4.8, TX1, TZ1 + .2); cl("tun", "cap", 12, -6.8, TX1, -4.8, -.3); cl("tun", "cap", TX0, -4.8, TX1, TZ1, -.3);
  zone("tun", () => { for (const x of [TX0 + .17, TX1 - .2]) quad("led", [x, BY + .02, -6.6], [.03, 0, 0], [0, 0, 14.4], { t: [.3, .7, 1] });
    for (let z = -5.8; z < 8; z += 3.4) { light(13.3, -.4, z, 2, COOL, { down: true, r: .15 }); box("glow", 13.2, -.33, z - .5, 13.4, -.3, z + .5); }
    quad("white", [TX1 - .16, BY + 1.4, 2.5], [0, 0, -3], [0, .5, 0], { t: [.6, .6, .6] }); });
  Z(12, -6.8, TX1, -4.8, "tun"); zones.push([TX0, -4.8, TX1, TZ1, BY - .5, -.35, "tun"]);

  /* ---------- the two moving pieces: the bookshelf into the speakeasy and the hollow panel into the tunnel ---------- */
  const shelfCol = K.colliders.length; block(-7.2, -8.15, -5.6, -7.85, BY, BY + 2.3);
  const panelCol = K.colliders.length; block(11.85, -6.6, 12.15, -5, BY, BY + 2.3);
  const sliders = [{ id: "bookshelf", label: "Pull the red book", open: "Close the bookshelf", box: [-7.2, BY, -8.15, -5.6, BY + 2.3, -7.85], kind: "shelf", slide: [1.6, 0, 0], col: shelfCol, at: [-6.1, BY + 1.45, -7.75], say: "The whole shelf rolls aside. A speakeasy." },
    { id: "panel", label: "Knock on this panel", open: "Close the panel", box: [11.85, BY, -6.6, 12.15, BY + 2.3, -5], kind: "panel", slide: [0, 0, 1.6], col: panelCol, at: [11.8, BY + 1.3, -5.8], say: "Hollow. It slides open onto a tunnel to the garage." }];
  const stairY = (x, z, y) => { let v = null;
    if (x >= S1.x0 - .02 && x <= S1.x1 + .02 && z >= S1.zb - .02 && z <= S1.zt + .02) v = Math.min(0, Math.max(BY, -3.6*(S1.zt - z)/(S1.zt - S1.zb)));
    return v !== null && v <= y + .55 ? v : null; };
  zones.sort((a, b) => (a[2] - a[0])*(a[3] - a[1]) - (b[2] - b[0])*(b[3] - b[1]));
  const rooms = [{ name: "Basement game room", at: [2, BY, 3.4], look: [3.5, BY + .9, -1.5] }, { name: "Home theater", at: [-12.5, BY + .8, -1.5], look: [-21.8, BY + 1.6, -1.5] }, { name: "Golf simulator", at: [4, BY, -11], look: [4, BY + 1.3, -19.8] }];
  const zinfo = { game: { probe: [2, BY + 1.6, -1], exp: 1.15 }, thr: { probe: [-15, BY + 1.6, -1.5], exp: 1.3 }, bar: { probe: [-14, BY + 1.6, -13], exp: 1.35 }, gsim: { probe: [4, BY + 1.6, -13], exp: 1.15 }, tun: { probe: [24, BY + 1.4, -5.8], exp: 1.3 } };
  return { zones, rooms, zinfo, stairY, sliders, golfsim: [4, BY + .07, -13.7] };
}
