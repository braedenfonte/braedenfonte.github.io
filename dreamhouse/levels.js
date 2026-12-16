/* The Compound's extra levels: the basement (home theater, a speakeasy bar hidden behind a bookshelf, gaming lounge with arcade
   cabinets, beer pong / darts / poker, golf simulator, car showroom), the rooftop deck with a hot tub on the bedroom wing, and the pool's
   diving board and slide. The elevator at the wing's west end stops at all of them (games.js runs the elevator panel and the games).
   Called by buildHouse() in house.js. After any change run: node dreamhouse/src/bake.mjs 160 */
export const BASE = { y: -3.6, x0: -36, x1: -12.15, z0: -20, z1: 6, ceil: 3, roof: 6.5 };
export function addLevels(K, H){
  const { at, zone, quad, box, cbox, soft, cyl, ball, tube, lathe, wall, block, blockAt, light, floor, rnd, seed } = K, { fl, cl, can, room, plant, LAMP, WARM, PX0, PX1, PZ0 } = H, PI = Math.PI;
  const { y: Y, x0: X0, x1: X1, z0: Z0, z1: Z1, ceil: CH } = BASE, T = .3, top = Y + CH, LX = -34.2, LA = -8.33, LB = -6.37, out = {};
  const R = (z, m = "wall", t) => room(z, m, t);

  /* ---------- basement walls, floors, ceilings ---------- */
  wall("x", Z0, T, X0, -24, Y, top + .3, [], R("bth", "wall", [.35, .32, .36]), null); wall("x", Z0, T, -24, X1, Y, top + .3, [], R("bar", "wall", [.55, .45, .38]), null);
  wall("x", Z1, T, X0, X1, Y, top + .3, [], null, R("bsm", "wall"));
  wall("z", X0, T, Z0, -12, Y, top + .3, [], R("bth", "wall", [.35, .32, .36]), null); wall("z", X0, T, -12, Z1, Y, top + .3, [[-8.4, -6.3, Y, top]], R("bsm", "wall"), null);
  wall("z", X1, T, Z0, -12, Y, top + .3, [], null, R("bar", "wall", [.55, .45, .38])); wall("z", X1, T, -12, Z1, Y, top + .3, [], null, R("bsm", "wall"));
  wall("x", -12, .2, X0, -24, Y, top + .3, [[-26.6, -25.3, Y, Y + 2.3]], R("bsm", "wall"), R("bth", "wall", [.35, .32, .36]));
  wall("z", -24, .2, Z0, -12, Y, top + .3, [], R("bar", "wall", [.55, .45, .38]), R("bth", "wall", [.35, .32, .36]));
  wall("x", -12, .2, -24, X1, Y, top + .3, [[-19.05, -17.85, Y, Y + 2.25]], R("bsm", "wall"), R("bar", "wall", [.55, .45, .38]));
  fl("bth", "carpet", X0, Z0, -24, -12, Y, { t: [.45, .12, .14] }); cl("bth", "ceil", X0, Z0, -24, -12, top);
  fl("bar", "darkwood", -24, Z0, X1, -12, Y); cl("bar", "ceil", -24, Z0, X1, -12, top);
  fl("bsm", "oak", X0, -12, X1, Z1, Y); cl("bsm", "ceil", X0, -12, X1, Z1, top);
  // elevator cab (same as upstairs)
  zone("bsm", () => { box("steel", X0, Y, LA, LX, top, LA + .04); box("steel", X0, Y, LB - .04, LX, top, LB); box("steel", X0 + .15, Y, LA, X0 + .19, top, LB); fl("bsm", "black", X0 + .15, LA, LX, LB, Y + .002); quad("glow", [X0 + .05, Y + 2.38, LA + .1], [LX - X0 - .1, 0, 0], [0, 0, LB - LA - .2]); box("chrome", LX - .05, Y, LA, LX + .05, top, LA + .2); box("chrome", LX - .05, Y, LB - .2, LX + .05, top, LB); box("black", X0 + .19, Y + 1.05, -7.49, X0 + .23, Y + 1.55, -7.21); quad("led", [X0 + .235, Y + 1.1, -7.25], [0, 0, -.2], [0, .4, 0]); light(LX - .9, Y + 2.3, -7.35, 1.4, [.9, .95, 1], { down: true, r: .3 }); });
  // ceiling lights across the open part
  zone("bsm", () => { for (let x = -33; x < -12.5; x += 3) for (let z = -10; z < 6; z += 3.2) can(x, top, z, 3); quad("led", [X0 + .2, top - .02, -11.75], [X1 - X0 - .4, 0, 0], [0, 0, -.04], { step: 9 }); });

  /* ---------- home theater ---------- */
  zone("bth", () => { box("black", -32.5, Y + .45, Z0 + .16, -27.5, Y + 2.95, Z0 + .2); quad("screen", [-32.4, Y + .55, Z0 + .21], [4.8, 0, 0], [0, 2.3, 0]);
    for (const [r, z, h] of [[0, -16.4, 0], [1, -14.4, .3]]){ if (h){ box("carpet", X0, Y, z - .8, -24.1, Y + h, -12.1, { t: [.45, .12, .14] }); floor(X0, z - .8, -24.1, -12.1, Y + h); }
      for (let i = 0; i < 4; i++) at(-33.2 + i*1.4 + r*.3, Y + h, z, 0, () => { soft("leather", 0, .1, 0, .9, .35, .95, .07, { t: [.25, .2, .22] }); soft("leather", 0, .3, .38, .85, .8, .2, .07, { t: [.25, .2, .22] }); for (const s of [-1, 1]) soft("leather", s*.47, .1, 0, .16, .55, .95, .06, { t: [.25, .2, .22] }); quad("led", [-.45, .05, -.48], [.9, 0, 0], [0, .03, 0], { t: [.2, .3, 1] }); blockAt(1, 1, .9); }); }
    seed(31); for (let i = 0; i < 90; i++) ball("glow", X0 + .5 + rnd()*11, top - .01, Z0 + .5 + rnd()*7, .012 + rnd()*.01, 4);
    for (const x of [X0 + .2, -24.2]) for (const z of [-18, -14.5]) light(x + (x < -30 ? .15 : -.15), Y + 2.1, z, .5, [.6, .4, 1], { r: .2 });
    at(-25, Y, -12.7, PI, () => { box("padorange", -.3, 0, -.25, .3, .9, .25, { t: [1.3, .3, .2] }); box("clear", -.28, .9, -.23, .28, 1.45, .23); for (let i = 0; i < 25; i++) ball("white", -.2 + (i % 5)*.1, .95 + Math.floor(i/5)*.03, -.15 + ((i*3) % 5)*.07, .025, 4, { t: [1.1, 1, .7] }); box("padorange", -.3, 1.45, -.25, .3, 1.6, .25, { t: [1.3, .3, .2] }); light(0, 1.35, 0, .4, LAMP, { r: .1 }); blockAt(.62, .52, 1.6); }); });

  /* ---------- speakeasy bar (the door is a bookshelf, see games.js) ---------- */
  zone("bar", () => { box("darkwood", -22, Y, -19.3, -14, Y + 1.05, -18.6); box("kmarble", -22.05, Y + 1.05, -19.35, -13.95, Y + 1.1, -18.5); block(-22, -19.3, -14, -18.6, Y, Y + 1.2);
    for (let r = 0; r < 3; r++){ box("darkwood", -21.8, Y + 1.4 + r*.5, Z0 + .15, -14.2, Y + 1.43 + r*.5, Z0 + .45); quad("led", [-21.8, Y + 1.395 + r*.5, Z0 + .16], [7.6, 0, 0], [0, 0, .28], { t: [1, .6, .25], step: 9 }); for (let x = -21.6; x < -14.3; x += .16 + rnd()*.08){ const h = .22 + rnd()*.12, c = [[.35, .2, .05], [.1, .3, .1], [.6, .5, .3], [.1, .1, .12], [.5, .15, .1]][Math.floor(rnd()*5)]; lathe("white", x, Y + 1.43 + r*.5, Z0 + .3, [[1e-4, 0], [.035, 0], [.035, h*.6], [.012, h*.8], [.012, h], [1e-4, h]], 8, { t: c }); } }
    at(-18, Y + 1.1, -18.95, 0, () => { box("chrome", -.4, 0, -.04, .4, .06, .04); tube("chrome", [[-.3, 0, 0], [-.3, .35, 0], [.3, .35, 0], [.3, 0, 0]], .02, 8); for (const [x, m] of [[-.2, "black"], [0, "padorange"], [.2, "oak"]]){ tube("chrome", [[x, .35, 0], [x, .3, .06]], .01, 5); box(m, x - .015, .36, -.015, x + .015, .52, .015); } lathe("kglass", .45, 0, .1, [[1e-4, 0], [.035, 0], [.042, .15], [1e-4, .15]], 12); cyl("white", .45, .15, .1, .04, .015, 12); });
    for (let i = 0; i < 6; i++) at(-21.3 + i*1.3, Y, -17.9, 0, () => { cyl("black", 0, 0, 0, .2, .02, 14); tube("chrome", [[0, 0, 0], [0, .7, 0]], .025, 6); cyl("leather", 0, .7, 0, .19, .08, 14, { t: [.4, .22, .12] }); blockAt(.42, .42, .8); });
    for (let i = 0; i < 3; i++) at(-21 + i*3, Y + 2.3, -18.95, 0, () => { tube("black", [[0, .7, 0], [0, 0, 0]], .006, 4); lathe("brass", 0, -.12, 0, [[.1, 0], [.07, .1], [.02, .14]], 14); ball("glow", 0, -.06, 0, .035, 6); light(0, -.1, 0, 1.3, LAMP, { down: true, r: .06 }); });
    // booth along the east wall
    at(-12.75, Y, -15.5, -PI/2, () => { soft("leather", 0, 0, 0, 3.4, .45, .6, .08, { t: [.6, .15, .12] }); soft("leather", 0, .45, -.25, 3.4, .7, .15, .07, { t: [.6, .15, .12] }); blockAt(3.4, .7, 1); }); for (const z of [-16.6, -14.4]){ cyl("darkwood", -13.6, Y, z, .05, .72, 8); cyl("kmarble", -13.6, Y + .72, z, .38, .04, 20); block(-14, z - .4, -13.2, z + .4, Y, Y + .8); }
    can(-20, top, -16.5, 2.4); can(-16, top, -16.5, 2.4); });
  // bookshelf wall on the lounge side (its middle part is the secret door)
  zone("bsm", () => { box("darkwood", -21.6, Y, -11.9, -19.05, Y + 2.6, -11.55, { no: "z" }); box("darkwood", -17.85, Y, -11.9, -15.3, Y + 2.6, -11.55, { no: "z" }); box("darkwood", -19.05, Y + 2.25, -11.9, -17.85, Y + 2.6, -11.55, { no: "z" }); });
  out.shelf = { block: K.colliders.length, x: -19.05, z: -11.72, w: 1.2, h: 2.25, y: Y }; block(-19.05, -12.1, -17.85, -11.55, Y, Y + 2.3);
  zone("bsm", () => { for (let r = 0; r < 5; r++) for (let x = -21.5; x < -15.4; ){ if (x > -19.2 && x < -17.7){ x = -17.7; continue; } const w = .03 + rnd()*.035, h = .26 + rnd()*.12; box("white", x, Y + .05 + r*.5, -11.95, x + w, Y + .05 + r*.5 + h, -11.6, { t: [[.6, .15, .15], [.15, .3, .5], [.2, .4, .25], [.8, .7, .5], [.3, .25, .2]][Math.floor(rnd()*5)] }); x += w + .004; } });

  /* ---------- gaming lounge + arcade ---------- */
  zone("bsm", () => { box("black", X0 + .15, Y + .9, -5.2, X0 + .22, Y + 2.65, -1.8); quad("screen", [X0 + .225, Y + .95, -1.85], [0, 0, -3.3], [0, 1.65, 0]); box("darkwood", X0 + .15, Y + .2, -5.4, X0 + .6, Y + .55, -1.6); quad("led", [X0 + .6, Y + .19, -5.35], [0, 0, 3.7], [-.4, 0, 0], { t: [.3, .4, 1], step: 9 });
    at(X0 + .35, Y + .55, -4.6, 0, () => { box("black", -.1, 0, -.15, .1, .32, .15); quad("led", [.101, .05, -.12], [0, 0, .24], [0, .02, 0], { t: [.2, 1, .3] }); }); at(X0 + .35, Y + .55, -2.4, 0, () => { box("white", -.1, 0, -.13, .1, .36, .13, { t: [1, 1, 1] }); quad("led", [.101, .3, -.1], [0, 0, .2], [0, .02, 0], { t: [.4, .6, 1] }); });
    at(-31.3, Y, -3.5, -PI/2, () => { soft("leather", 0, 0, 0, 3.6, .42, .95, .08, { t: [.3, .3, .34] }); soft("leather", 0, .42, -.35, 3.6, .55, .25, .08, { t: [.3, .3, .34] }); soft("leather", 1.45, 0, 1.3, .9, .42, 1.8, .08, { t: [.3, .3, .34] }); for (let i = 0; i < 4; i++) soft("white", -1.3 + i*.85, .45, -.15, .5, .4, .14, .06, { t: [.3, .4, .8] }); blockAt(3.7, 1.1, .9); at(1.45, 0, 1.3, 0, () => blockAt(1, 1.9, .9)); });
    at(-33.5, Y, -3.5, 0, () => { box("darkwood", -.5, .3, -.9, .5, .38, .9); for (const s of [-1, 1]) box("black", -.45, 0, s*.8 - .05, .45, .3, s*.8 + .05); box("black", -.1, .38, -.2, .1, .41, .2); blockAt(1.05, 1.85, .4); });
    soft("rug", -32.6, Y, -3.5, 3.2, .02, 4.2, .01, { t: [.4, .45, .6] });
    for (let i = 0; i < 4; i++) at(-33 + i*1.2, Y, -11.45, 0, () => { box("black", -.36, 0, -.35, .36, 1.75, .35); box("black", -.36, .95, .2, .36, 1.05, .5); quad("screen", [-.3, 1.15, .345], [.6, 0, 0], [0, .5, -.06]); box("black", -.38, 1.75, -.35, .38, 1.95, .38); quad("led", [-.36, 1.77, .381], [.72, 0, 0], [0, .16, 0], { t: [[1, .2, .5], [.2, 1, .6], [1, .8, .2], [.3, .5, 1]][i] }); for (const s of [-1, 1]) quad("led", [s*.361, .05, s*.3], [0, 0, -s*.6], [0, 1.6, 0], { t: [[1, .2, .5], [.2, 1, .6], [1, .8, .2], [.3, .5, 1]][i].map(v => v*.25) }); ball("padorange", -.1, 1.07, .32, .025, 6); for (let b = 0; b < 3; b++) cyl("padblue", .06 + b*.08, 1.05, .34, .018, .015, 8); blockAt(.75, .75, 2); }); });

  /* ---------- game area: beer pong, darts, poker ---------- */
  zone("bsm", () => { at(-18, Y, -6.5, 0, () => { box("white", -1.22, .72, -.305, 1.22, .76, .305, { t: [.15, .25, .55] }); box("white", -.05, .761, -.305, .05, .762, .305, { t: [1, 1, 1] }); for (const sx of [-1.1, 1.1]) for (const sz of [-.25, .25]) box("black", sx - .03, 0, sz - .03, sx + .03, .72, sz + .03); blockAt(2.5, .65, .8); });
    at(X1 - .17, Y + 1.73, -10, -PI/2, () => { cyl("black", 0, -.02, 0, .32, .04, 32); }, PI/2); box("black", -14.55, Y + .001, -10.5, -14.5, Y + .004, -9.5);
    at(-16, Y, -2.8, 0, () => { cyl("darkwood", 0, 0, 0, .25, .05, 16); cyl("darkwood", 0, .05, 0, .07, .66, 10); lathe("darkwood", 0, .71, 0, [[1e-4, 0], [.82, 0], [.85, .04], [.82, .08], [1e-4, .08]], 32); lathe("white", 0, .79, 0, [[1e-4, 0], [.72, 0], [.72, .003]], 32, { t: [.1, .45, .2] }); seed(8); for (let i = 0; i < 6; i++){ const a = i/6*2*PI; at(Math.cos(a)*1.2, 0, Math.sin(a)*1.2, -a - PI/2, () => { soft("leather", 0, .45, 0, .48, .08, .48, .03, { t: [.25, .2, .2] }); soft("leather", 0, .5, -.22, .46, .5, .06, .03, { t: [.25, .2, .2] }); for (const s of [-1, 1]) for (const q of [-1, 1]) box("black", s*.2 - .02, 0, q*.2 - .02, s*.2 + .02, .45, q*.2 + .02); }); for (let k = 0; k < 4; k++) cyl("white", Math.cos(a)*.55 + (k % 2)*.05, .794 + Math.floor(k/2)*.0, Math.sin(a)*.55, .02, .02 + k*.006, 10, { t: [[1, .2, .2], [.2, .3, 1], [.1, .1, .1], [1, 1, 1]][k] }); } blockAt(1.8, 1.8, .9); light(0, 2.1, 0, 2.6, LAMP, { down: true, r: .2 }); lathe("black", 0, 2.25, 0, [[.45, 0], [.35, .15], [.03, .25]], 20); tube("black", [[0, 2.5, 0], [0, CH, 0]], .008, 4); }); });

  /* ---------- golf simulator ---------- */
  zone("bsm", () => { box("black", -33.2, Y, Z1 - .2, -26.8, Y + 2.9, Z1 - .15); quad("screen", [-26.9, Y + .1, Z1 - .21], [-6.2, 0, 0], [0, 2.7, 0]); quad("grass", [-33.2, Y + .004, 5.8], [6.4, 0, 0], [0, 0, -5.8], { t: [1.4, 2, 1.1], step: 1 });
    for (const x of [-33.2, -26.8]) quad("net", [x, Y, 0], [0, 0, Z1 - .2], [0, 2.9, 0]); box("black", -30.5, Y + .005, 1.3, -29.5, Y + .03, 2.3); quad("grass", [-30.45, Y + .031, 2.25], [.9, 0, 0], [0, 0, -.9], { t: [1.2, 1.7, 1], step: 1 }); ball("white", -30, Y + .055, 1.8, .021, 8);
    at(-32.5, Y, 1.0, 0, () => { box("black", -.2, 0, -.15, .2, .9, .15); for (let i = 0; i < 6; i++) tube("chrome", [[-.12 + i*.05, .5, 0], [-.12 + i*.05, 1.25, .02]], .008, 4); blockAt(.4, .4, 1); }); });

  /* ---------- car showroom (under the garage) ---------- */
  const car = (x, z, ry, c, truck) => at(x, Y, z, ry, () => { const L = truck ? 2.5 : 2.3, Hb = truck ? .75 : .52, Wd = 1.0; lathe("slate", 0, 0, 0, [[1e-4, 0], [2.8, 0], [2.8, .06], [1e-4, .06]], 40); quad("led", [-2.7, .061, 0], [5.4, 0, 0], [0, 0, .01], { t: [.3, .4, 1] });
    soft("white", 0, (truck ? .55 : .32), 0, L*2, Hb, Wd*2, .14, { t: c, seg: 7 }); soft("kglass", truck ? .3 : -.15, (truck ? .55 : .32) + Hb - .05, 0, truck ? 1.8 : 2.0, truck ? .55 : .42, Wd*1.75, .18, { seg: 7 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) at(sx*L*.66, truck ? .42 : .34, sz*(Wd - .02), 0, () => { cyl("black", 0, -.13, 0, truck ? .42 : .34, .26, 18); cyl("chrome", 0, .13, 0, truck ? .25 : .22, .005, 14); }, PI/2);
    for (const sz of [-1, 1]){ quad("glow", [L + .001, (truck ? .85 : .55), sz*.7 - .15*sz], [0, 0, sz*.3], [0, .07, 0]); quad("led", [-L - .001, (truck ? .85 : .6), sz*.7], [0, 0, -sz*.3], [0, .05, 0], { t: [1, .05, .05] }); }
    blockAt(L*2 + .3, Wd*2 + .3, 1.6); });
  zone("bsm", () => { car(-21, 2.6, .35, [1.25, .45, .1]); car(-15, 2.6, -.35, [.12, .16, .3], true); for (const x of [-21, -15]){ can(x - 1, top, 2.6, 4); can(x + 1, top, 2.6, 4); } });

  /* ---------- rooftop deck on the wing ---------- */
  const RY = BASE.roof, rx0 = X0 - .3, rx1 = X1 - .3, rz0 = -14.7, rz1 = -6;
  zone("out", () => { quad("teak", [rx0 + .3, RY + .004, rz1 - .3], [rx1 - rx0 - .6, 0, 0], [0, 0, rz0 - rz1 + .6], { step: 1 }); floor(rx0, rz0, rx1, rz1, RY);
    for (const [a, b, c2, d] of [[rx0, rz0, rx1, rz0 + .3], [rx0, rz1 - .3, rx1, rz1], [rx0, rz0, rx0 + .3, rz1], [rx1 - .3, rz0, rx1, rz1]]){ block(a, b, c2, d, RY - .5, RY + 1.6); }
    for (const [p, u] of [[[rx0 + .15, RY + .35, rz0 + .15], [rx1 - rx0 - .3, 0, 0]], [[rx1 - .15, RY + .35, rz1 - .15], [rx0 - rx1 + .3, 0, 0]], [[rx0 + .15, RY + .35, rz1 - .15], [0, 0, rz0 - rz1 + .3]], [[rx1 - .15, RY + .35, rz0 + .15], [0, 0, rz1 - rz0 - .3]]]){ quad("clear", p, u, [0, .75, 0], { step: 9 }); tube("chrome", [[p[0], p[1] + .78, p[2]], [p[0] + u[0], p[1] + .78, p[2] + u[2]]], .025, 6); }
    box("cap", rx1 - .3, RY, rz0, rx1, RY + .35, rz1);
    // elevator penthouse at the west end
    box("brick", X0 - .15, RY, -8.55, LX + .3, RY + 2.9, -8.4); box("brick", X0 - .15, RY, -6.3, LX + .3, RY + 2.9, -6.15); box("brick", X0 - .3, RY, -8.55, X0, RY + 2.9, -6.15); box("slate", X0 - .4, RY + 2.9, -8.75, LX + .5, RY + 3.05, -5.95);
    box("steel", X0, RY, LA, LX, RY + 2.8, LA + .04); box("steel", X0, RY, LB - .04, LX, RY + 2.8, LB); box("steel", X0, RY, LA, X0 + .04, RY + 2.8, LB); quad("glow", [X0 + .05, RY + 2.75, LA + .1], [LX - X0 - .1, 0, 0], [0, 0, LB - LA - .2]); box("black", X0 + .04, RY + 1.05, -7.49, X0 + .08, RY + 1.55, -7.21); quad("led", [X0 + .085, RY + 1.1, -7.25], [0, 0, -.2], [0, .4, 0]); light(LX - .9, RY + 2.6, -7.35, 1.2, [.9, .95, 1], { down: true, r: .3 }); block(X0 - .3, -8.55, LX + .3, -8.4, RY, RY + 3); block(X0 - .3, -6.3, LX + .3, -6.15, RY, RY + 3);
    // hot tub
    at(-17, RY, -11, 0, () => { for (const [a, b, c2, d] of [[-1.5, -1.5, 1.5, -1.3], [-1.5, 1.3, 1.5, 1.5], [-1.5, -1.3, -1.3, 1.3], [1.3, -1.3, 1.5, 1.3]]) box("teak", a, 0, b, c2, .85, d); box("pooltile", -1.3, 0, -1.3, 1.3, .2, 1.3); box("stone", -1.55, .85, -1.55, 1.55, .9, 1.55, { no: "y" }); box("teak", -.6, 0, 1.5, .6, .4, 1.9); for (let i = 0; i < 6; i++){ const a = i/6*2*PI; quad("led", [Math.cos(a)*1.29, .3, Math.sin(a)*1.29], [Math.sin(a)*.3, 0, -Math.cos(a)*.3], [0, .05, 0], { t: [.2, .7, 1] }); } light(0, .5, 0, 1.4, [.4, .75, 1], { r: .5 }); blockAt(3.1, 3.1, 1); });
    // loungers, grill, planters, string lights
    for (let i = 0; i < 3; i++) at(-31 + i*2.2, RY, -13.2, 0, () => { box("white", -.35, .25, -.9, .35, .35, .9, { t: [.9, .9, .88] }); at(0, .35, -.75, 0, () => soft("white", 0, 0, 0, .66, .7, .08, .03, { t: [.95, .95, .92] }), .9); for (const s of [-1, 1]) for (const q of [-1, 1]) box("black", s*.3 - .02, 0, q*.8 - .02, s*.3 + .02, .25, q*.8 + .02); soft("padblue", 0, .35, .3, .66, .08, 1.2, .03, { t: [.9, 1.3, 1.6] }); blockAt(.75, 1.9, .5); });
    at(-22, RY, -7, PI, () => { box("black", -.6, .1, -.3, .6, .9, .3); box("steel", -.62, .9, -.32, .62, .95, .32); lathe("black", 0, .95, 0, [[.6, 0], [.5, .25], [1e-4, .3]], 16, { sz: .5 }); for (const s of [-1, 1]) cyl("black", s*.5, 0, 0, .05, .1, 8); blockAt(1.3, .7, 1); });
    for (const x of [-28, -24, -20.5, -13.5]) plant(x, RY, -6.7, 1.2, 1);
    const posts = [[rx0 + .4, rz0 + .4], [rx1 - .4, rz0 + .4], [rx1 - .4, rz1 - .4], [rx0 + .4, rz1 - .4]]; for (const [x, z] of posts) tube("black", [[x, RY, z], [x, RY + 3, z]], .04, 6);
    for (let k = 0; k < 4; k++){ const [a, b] = [posts[k], posts[(k + 1) % 4]], n = 14, pts = Array.from({ length: n + 1 }, (_, i) => { const t2 = i/n; return [a[0] + (b[0] - a[0])*t2, RY + 3 - Math.sin(t2*PI)*.5, a[1] + (b[1] - a[1])*t2]; }); tube("black", pts, .006, 3); pts.slice(1, -1).forEach((p, i) => { ball("glow", p[0], p[1] - .06, p[2], .04, 6); if (i % 4 === 1) light(p[0], p[1] - .1, p[2], .9, WARM, { r: .1 }); }); } });
  out.tub = { x: -17, z: -11, y: RY + .72, w: 2.6 };

  /* ---------- pool: diving board and slide ---------- */
  const pc = (PX0 + PX1)/2;
  zone("out", () => { at(pc, 0, PZ0, 0, () => { box("stone", -.35, 0, -1.2, .35, .45, -.2); box("white", -.25, .45, -1.1, .25, .52, 1.2, { t: [.9, .95, 1] }); box("black", -.26, .521, -1.1, .26, .525, 1.2); blockAt(.8, 1.1, .6); });
    at(PX1 + 1.4, 0, -19.5, 0, () => { for (const s of [-1, 1]) tube("chrome", [[.5, 0, s*.3], [.5, 2.3, s*.3]], .03, 6); for (let i = 1; i < 8; i++) tube("chrome", [[.5, i*.3, -.3], [.5, i*.3, .3]], .015, 4); box("white", .1, 2.25, -.35, .7, 2.32, .35, { t: [1.4, .3, .2] }); const N = 14; for (let i = 0; i < N; i++){ const a = i/N, b = (i + 1)/N, x0 = .1 - a*1.9, x1 = .1 - b*1.9, y0 = 2.3 - Math.pow(a, .8)*1.95, y1 = 2.3 - Math.pow(b, .8)*1.95; quad("white", [x0, y0, -.32], [x1 - x0, y1 - y0, 0], [0, 0, .64], { t: [1.4, .3, .2] }); for (const s of [-1, 1]) quad("white", [x0, y0, s*.32], [x1 - x0, y1 - y0, 0], [0, .18, 0].map(v => v), { t: [1.2, .25, .2] }); } blockAt(1, .8, 2.4); }); });
  out.dive = [pc, .6, PZ0 + .9]; out.slide = [PX1 + 1.6, 1.0, -19.5];
  return out;
}
