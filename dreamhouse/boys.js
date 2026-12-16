/* Each boy's own stuff in his bedroom (3D, lit by the bake). Posters, pennants, screens and the moving/clickable bits are in decor.js.
   Called by wing.js inside each room's frame: x = right, z = toward the hallway (the back wall is at z = -D), y = up from the floor.
   Free spots: corner = by the closet at the back (x ~1.4, z ~-5), west = floor along the west wall (x ~-3.4, z ~-4.6),
   shelf = floating shelf on the west wall (y 1.2, z -5..-3.6), over the TV = y 2.3 on the hallway wall. After any change: node dreamhouse/src/bake.mjs 160 */
export function addBoyProps(K, B, F){
  const { at, box, cbox, soft, cyl, ball, tube, lathe, quad, blockAt, light } = K, { hw, D, bx, plant, LAMP } = F, PI = Math.PI, c = B.c;
  const shelf = () => { box("darkwood", -hw, 1.18, -5.05, -hw + .26, 1.22, -3.55); quad("led", [-hw + .02, 1.175, -3.58], [0, 0, -1.44], [.22, 0, 0], { step: 9 }); };
  const glasses = (x, y, z, ry = 0) => at(x, y, z, ry, () => { for (const s of [-1, 1]) tube("black", Array.from({ length: 13 }, (_, i) => [s*.035 + Math.cos(i/12*2*PI)*.024, .02 + Math.sin(i/12*2*PI)*.017, 0]), .002, 4); tube("black", [[-.011, .022, 0], [.011, .022, 0]], .002, 4); for (const s of [-1, 1]) tube("black", [[s*.059, .025, 0], [s*.062, .025, -.12]], .002, 4); });
  const shoes = (x, z, ry, t = [1, 1, 1]) => at(x, 0, z, ry, () => { for (const s of [-1, 1]){ soft("white", s*.07, 0, 0, .1, .1, .29, .04, { t }); box("white", s*.07 - .05, 0, -.145, s*.07 + .05, .025, .145, { t: [.95, .95, .95] }); } });
  const medals = (x, y, z, ry, n = 5) => at(x, y, z, ry, () => { box("black", -.4, 0, 0, .4, .04, .03); for (let i = 0; i < n; i++){ const mx = -.32 + i*(.64/(n - 1)); box("white", mx - .015, -.22, .03, mx + .015, 0, .034, { t: [[.9, .2, .2], [.2, .3, .9], [.95, .75, .2]][i % 3] }); at(mx, -.26, .035, 0, () => cyl("brass", 0, 0, 0, .035, .006, 16), PI/2); } });
  const footballShape = (x, y, z, ry = 0, rz = 0) => at(x, y, z, ry, () => lathe("leather", 0, -.14, 0, [[1e-4, 0], [.05, .04], [.085, .14], [.05, .24], [1e-4, .28]], 14, { t: [.55, .32, .2] }), 0, rz + PI/2);
  const rack3 = (x, z, balls) => at(x, 0, z, 0, () => { for (const s of [-1, 1]) box("black", s*.3 - .02, 0, -.15, s*.3 + .02, .9, .15); for (const y of [.25, .6]) box("black", -.3, y, -.15, .3, y + .02, .15); balls.forEach(([m, r, t], i) => ball(m, -.15 + (i % 2)*.3, (i < 2 ? .27 : .62) + r, 0, r, 14, t ? { t } : undefined)); blockAt(.7, .4, .9); });

  if (B.id === "josh"){
    // kegerator with a stout tap, pint on top
    at(1.35, 0, -5.1, 0, () => { box("steel", -.3, 0, -.3, .3, .85, .3); box("black", -.27, .06, .301, .27, .8, .31); tube("chrome", [[0, .85, -.05], [0, 1.25, -.05], [0, 1.25, .12]], .025, 8); box("black", -.015, 1.27, .08, .015, 1.45, .12); cyl("black", .12, .85, .05, .045, .15, 14); cyl("white", .12, 1.0, .05, .046, .02, 14); blockAt(.62, .62, 1); });
    // groundhog's bed (he's in decor.js so he can move)
    at(-3.35, 0, -4.6, 0, () => { lathe("plush", 0, 0, 0, [[1e-4, .08], [.36, .08], [.4, .16], [.36, .2], [.3, .14], [1e-4, .12]], 24, { t: [.8, .55, .35] }); blockAt(.8, .8, .3); });
    shelf(); // civil engineering: a truss bridge on the shelf
    at(-hw + .13, 1.22, -4.3, PI/2, () => { for (const z of [-.06, .06]){ tube("steel", [[-.5, 0, z], [.5, 0, z]], .006, 5); tube("steel", [[-.4, .16, z], [.4, .16, z]], .006, 5); for (let i = 0; i < 5; i++){ const x = -.4 + i*.2; tube("steel", [[x, 0, z], [x, .16, z]], .005, 4); if (i < 4) tube("steel", [[x, .16, z], [x + .2, 0, z]], .005, 4); } tube("steel", [[-.5, 0, z], [-.4, .16, z]], .006, 4); tube("steel", [[.5, 0, z], [.4, .16, z]], .006, 4); } box("cap", -.55, -.01, -.08, .55, .005, .08); });
    // Ohio State crew oar over the TV
    at(bx, 2.42, -.08, 0, () => { tube("oak", [[-1.9, 0, 0], [1.2, 0, 0]], .02, 8); soft("white", 1.45, -.09, 0, .55, .18, .012, .006, { t: [.75, .08, .1] }); box("white", 1.3, -.09, .006, 1.34, .09, .008); });
    medals(-hw + .02, 2.15, -3.0, PI/2, 6);
    shoes(1.5, -3.2, -.4, [1, .5, .2]);
  }
  if (B.id === "braeden"){
    // THE stick of butter: pedestal, glass case, spotlight
    at(1.35, 0, -5.0, 0, () => { cbox("white", 0, 0, 0, .42, 1, .42); lathe("kglaze", 0, 1.0, 0, [[1e-4, 0], [.14, .005], [.15, .02]], 24); box("white", -.06, 1.01, -.025, .06, 1.05, .025, { t: [1.15, 1.02, .52] }); box("clear", -.19, 1.0, -.19, .19, 1.4, .19); light(0, 2.4, 0, 1.6, [1, .95, .85], { down: true, r: .05 }); blockAt(.45, .45, 1.4); });
    shelf(); // cologne collection
    for (let i = 0; i < 8; i++){ const z = -4.95 + i*.18, h = .1 + (i % 3)*.03, tc = [[.9, .7, .3], [.4, .5, .9], [.2, .2, .22], [.8, .3, .3], [.6, .8, .6], [.95, .9, .8], [.3, .6, .8], [.7, .5, .9]][i]; at(-hw + .13, 1.22, z, 0, () => { box("white", -.03, 0, -.04, .03, h, .04, { t: tc.map(v => v*.6) }); box("clear", -.035, 0, -.045, .035, h + .005, .045); cyl(i % 2 ? "chrome" : "black", 0, h + .005, 0, .016, .03, 10); }); }
    // Xbox Series X next to the console
    at(bx + .75, .5, -.22, 0, () => { box("black", -.075, 0, -.075, .075, .3, .075); cyl("kdark", 0, .3, 0, .06, .004, 20); quad("led", [-.05, .301, .05], [.1, 0, 0], [0, 0, -.1], { t: [.1, 1, .2] }); });
    rack3(-3.4, -4.6, [["white", .11], ["padorange", .12, [1.2, .7, .4]], ["leather", .1, [.55, .32, .2]], ["white", .034, [.85, 1, .2]]]);
    glasses(-hw + .75, .76, -2.4, PI/2 + .3);
    medals(-hw + .02, 2.2, -2.9, PI/2, 4);
  }
  if (B.id === "ethan"){
    // volleyball cart
    at(1.3, 0, -5.0, 0, () => { for (const [x, z] of [[-.3, -.25], [.3, -.25], [-.3, .25], [.3, .25]]){ tube("chrome", [[x, .06, z], [x, .8, z]], .012, 5); cyl("black", x, 0, z, .03, .06, 8); } for (const y of [.3, .8]) tube("chrome", [[-.3, y, -.25], [.3, y, -.25], [.3, y, .25], [-.3, y, .25], [-.3, y, -.25]], .01, 5); for (let i = 0; i < 6; i++) ball("white", -.15 + (i % 3)*.15, .43 + Math.floor(i/3)*.2, (i % 2 ? .08 : -.08), .105, 14, { t: [[1, 1, 1], [1, .9, .3], [.35, .5, 1]][i % 3] }); blockAt(.7, .6, .9); });
    // suitcases with travel stickers: he's lived everywhere
    at(-3.35, 0, -4.7, .1, () => { box("black", -.35, 0, -.22, .35, .55, .22); box("white", -.3, .55, -.18, .3, .95, .18, { t: [.3, .35, .45] }); tube("chrome", [[-.08, .95, 0], [-.08, 1.05, 0], [.08, 1.05, 0], [.08, .95, 0]], .01, 5); for (let i = 0; i < 5; i++) box("white", -.3 + i*.12, .1 + (i % 2)*.22, .221, -.22 + i*.12, .2 + (i % 2)*.22, .224, { t: [[1, .4, .3], [.3, .7, 1], [1, .9, .3], [.4, .9, .5], [.9, .5, .9]][i] }); blockAt(.75, .5, 1); });
    shelf(); at(-hw + .13, 1.22, -4.3, 0, () => { cyl("brass", 0, 0, 0, .06, .02, 14); tube("brass", Array.from({ length: 9 }, (_, i) => [Math.cos(i/8*PI - PI/2)*.13, .15 + Math.sin(i/8*PI - PI/2)*.13, 0]), .006, 4); ball("blue", 0, .15, 0, .11, 18, { t: [.6, .9, 1.2] }); });
    // tennis racket on the hallway wall
    at(-3.2, 1.75, -.02, 0, () => { tube("black", Array.from({ length: 25 }, (_, i) => [Math.cos(i/24*2*PI)*.13, .2 + Math.sin(i/24*2*PI)*.17, 0]), .012, 5); tube("black", [[0, .03, 0], [0, -.3, 0]], .016, 6); }, -PI/2 + PI/2);
    glasses(-hw + .75, .76, -2.4, PI/2 - .3);
  }
  if (B.id === "owen"){
    // surfboard leaning in the corner
    at(1.55, 0, -5.4, -.5, () => { at(0, 1.05, 0, 0, () => soft("white", 0, -1.05, 0, .55, 2.1, .07, .03, { seg: 8, t: [.4, .85, 1] }), -.14); });
    at(1.55, 0, -5.4, -.5, () => blockAt(.6, .3, 2));
    // guitar on a stand and an amp
    at(-3.35, 0, -4.4, .5, () => { tube("black", [[0, 0, -.15], [0, .6, -.05]], .012, 5); tube("black", [[-.15, 0, .1], [0, .3, -.05], [.15, 0, .1]], .012, 5); at(0, .48, 0, 0, () => { lathe("darkwood", 0, -.27, 0, [[1e-4, 0], [.19, .04], [.2, .16], [.15, .25], [.17, .38], [.12, .46], [1e-4, .48]], 20, { sz: .3, t: [1.4, .6, .3] }); box("darkwood", -.025, .2, -.02, .025, .82, .02); box("black", -.04, .82, -.025, .04, .98, .015); }, -.2); blockAt(.5, .5, 1.1); });
    at(-3.4, 0, -5.3, .3, () => { box("black", -.3, 0, -.18, .3, .5, .18); quad("linen", [-.25, .06, .181], [.5, 0, 0], [0, .36, 0], { t: [.25, .23, .2] }); blockAt(.62, .4, .5); });
    // Owen's reserve: a shot glass of milk on the nightstand
    at(bx - 1.3, .58, -D + .25, 0, () => { cyl("white", 0, 0, 0, .019, .05, 14); cyl("clear", 0, 0, 0, .023, .065, 14); });
    // molecule model on the desk
    at(-hw + .6, .76, -2.45, 0, () => { const P = [[0, .12, 0], [.08, .18, .05], [-.08, .18, .05], [0, .2, -.09], [0, .02, 0]]; P.forEach((p, i) => ball("white", ...p, i ? .022 : .035, 10, { t: i ? [1, 1, 1] : [1, .25, .2] })); for (let i = 1; i < 5; i++) tube("steel", [P[0], P[i]], .006, 4); });
    ball("white", 1.4, .11, -3.4, .11, 16);
  }
  if (B.id === "bridger"){
    // the super nice espresso machine on its own cabinet
    at(1.35, 0, -5.05, 0, () => { box("darkwood", -.35, 0, -.28, .35, .9, .28); box("kmarble", -.37, .9, -.3, .37, .93, .3); at(0, .93, -.05, 0, () => { box("steel", -.25, 0, -.18, .25, .42, .18); box("chrome", -.26, .42, -.19, .26, .44, .19); for (const s of [-1, 1]){ cyl("chrome", s*.11, .22, .18, .035, .06, 12); tube("black", [[s*.11, .22, .2], [s*.11, .2, .32]], .01, 5); lathe("kglaze", s*.11, .02, .25, [[1e-4, 0], [.03, 0], [.035, .06]], 12); } cyl("black", .2, .3, .19, .02, .02, 10); quad("led", [-.05, .34, .181], [.1, 0, 0], [0, .04, 0], { t: [.4, 1, .6] }); }); blockAt(.75, .62, 1.4); });
    // king salmon mounted on the west wall
    at(-hw + .03, 1.9, -4.3, PI/2, () => { soft("darkwood", 0, -.25, 0, 1.0, .5, .04, .02); at(0, 0, .05, 0, () => { soft("white", -.05, -.11, 0, .72, .22, .08, .08, { seg: 7, t: [.75, .72, .72] }); soft("white", -.05, -.06, .041, .6, .06, .002, .001, { t: [1, .45, .45] }); K.tri("white", [.3, 0, 0], [.44, .12, 0], [.44, -.12, 0], [.6, .6, .62]); }); });
    // QB1 football on a stand, hiking boots, mini hoop over the hallway wall
    shelf(); at(-hw + .13, 1.22, -3.9, 0, () => { lathe("brass", 0, 0, 0, [[1e-4, 0], [.06, 0], [.04, .05], [.03, .07]], 12); footballShape(0, .14, 0, .4); });
    shoes(-3.3, -5.4, .3, [.45, .32, .2]);
    at(-3.1, 2.25, -.02, 0, () => { box("white", -.3, 0, -.02, .3, .4, 0); tube("padorange", Array.from({ length: 17 }, (_, i) => [Math.cos(i/16*2*PI)*.11, .05, -.15 + Math.sin(i/16*2*PI)*.11]), .006, 4); });
  }
  if (B.id === "jess"){
    // steeplechase barrier
    at(-3.3, 0, -4.6, PI/2, () => { box("white", -.7, .79, -.06, .7, .91, .06, { t: [.95, .95, .95] }); for (let i = 0; i < 5; i++) box("black", -.62 + i*.28, .79, .061, -.5 + i*.28, .91, .062); for (const s of [-1, 1]){ box("darkwood", s*.6 - .05, 0, -.05, s*.6 + .05, .79, .05); box("darkwood", s*.6 - .05, 0, -.35, s*.6 + .05, .06, .35); } blockAt(1.5, .7, 1); });
    // Birkenstocks by the bed
    for (const [x, z, r] of [[bx - 1.4, -D + 1.3, .2], [bx - 1.15, -D + 1.6, -.4]]) at(x, 0, z, r, () => { for (const s of [-1, 1]){ soft("leather", s*.06, 0, 0, .1, .03, .27, .012, { t: [.7, .52, .36] }); for (const z2 of [-.05, .05]) soft("leather", s*.06, .03, z2, .1, .02, .05, .01, { t: [.3, .22, .16] }); } });
    // plants: environmental engineering
    plant(1.5, 0, -5.4, 1.4, 1.1); plant(-hw + .3, 0, -.4, 1.1, .9);
    // boombox on the nightstand (Billy Bounce, see decor.js)
    at(bx + 1.3, .58, -D + .25, 0, () => { box("black", -.18, 0, -.06, .18, .16, .06); for (const s of [-1, 1]) at(s*.1, .08, .061, 0, () => cyl("steel", 0, 0, 0, .05, .004, 14), PI/2); tube("chrome", [[-.12, .16, 0], [-.12, .22, 0], [.12, .22, 0], [.12, .16, 0]], .006, 5); });
    shelf(); medals(-hw + .02, 2.15, -3.0, PI/2, 6);
    for (let i = 0; i < 2; i++) at(-hw + .13, 1.22, -4.9 + i*.35, 0, () => { box("brass", -.08, 0, -.08, .08, .04, .08); cyl("brass", 0, .04, 0, .02, .14, 8); lathe("brass", 0, .18, 0, [[1e-4, 0], [.06, .02], [.07, .12], [1e-4, .12]], 14); });
  }
}
