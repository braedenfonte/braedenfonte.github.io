/* The Compound as a mountain lodge on a hill above a lake (Design D): stone, timber and glass main house, a three-story bedroom tower
   with a spiral stair around a glass lift, twin curved stairs in the entry, an infinity pool on the cliff edge. Plan: src/LODGE-PLAN.md.
   x = east, y = up, z = toward the front drive. The lake and the sunset are to -z. Runs in the browser and in node (src/bake.mjs). */
export const LAKE = -40;   // lake surface
// height of the land anywhere: flat hilltop around the house, a steep wooded drop to the lake, mountains across the water
export function land(x, z){
  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a)/(b - a))); return t*t*(3 - 2*t); };
  const n = Math.sin(x*.031 + z*.017)*1.2 + Math.cos(x*.013 - z*.029)*1.6 + Math.sin(x*.071)*Math.cos(z*.063)*.5;
  const core = 1 - sm(0, 40, Math.max(Math.abs(x + 14) - 70, z - 70, -36 - z, 0));   // 1 on the house plateau
  let y = -.15 + (1 - core)*n*.6;
  const d = -36 - z; if (d > 0) y -= 46*sm(0, 95, d) + Math.sin(x*.05)*2*sm(0, 30, d)*(1 - sm(60, 95, d));   // the hillside down to the water
  y += Math.max(0, Math.abs(x + 14) - 230)*.16*(1 - sm(-60, 200, z)*.4);   // valley walls left and right
  const far = sm(-900, -1250, z); if (far > 0){ const r = Math.abs(Math.sin(x*.0042 + 1.3)) + Math.abs(Math.sin(x*.0091 + .4))*.55 + Math.abs(Math.cos(x*.0021))*.6; y = Math.max(y, LAKE - 10 + far*(55 + r*150*(.3 + .7*sm(60, 320, Math.abs(x + 150))))); }   // mountains across the lake
  if (z > 130) y += (z - 130)*.06;
  return y;
}
export function addLodge(K, h){
  const { at, zone, quad, box, cbox, soft, lathe, cyl, ball, tube, sheet, wall, block, blockAt, post, floor, light, rnd, seed } = K, PI = Math.PI;
  const { UP, fl, cl, can, plant, pine, cards, lantern, sconce, tableLamp, pic, LAMP, WARM } = h;
  const R2 = UP*2, TT = UP*3, GY = -.15, T = .3, t2 = .2;
  const SX = [-41, -25], SZ = [-17, 1], SC = [-33, -4];   // tower box and the spiral's center
  const ST = { c: [-13, 0], r0: 3.6, r1: 5, a0: .35, a1: PI - .35 };   // twin entry stairs
  const SP = { r0: 1.35, r1: 3.2, lift: 1.22, gap: .62 };   // spiral: tread radii, glass lift radius, landing half-angle
  const LIFT = { x: SC[0], z: SC[1], r: SP.lift, top: 3, stops: [0, UP, UP*2, UP*3], y: 0, doorCol: 0 }, colliders0 = () => K.colliders.length;   // the lift car: sportsapp.js moves LIFT.y
  const STONE = ["out", "lstone"], room = (z, m = "wall", t) => [z, m, t];
  const extra = [];   // custom ground for the tower floors (round stair holes)
  const zones = [];   // [x0, z0, x1, z1, y0, y1, zone]: first match wins
  const Z = (x0, z0, x1, z1, y0, y1, name) => zones.push([x0, z0, x1, z1, y0, y1, name]);

  /* ---------- small parts ---------- */
  // floor-to-ceiling glass between x/z a0..a1 on line c, with timber mullions every ~m meters
  function glazing(axis, c, a0, a1, y0, y1, { m = 1.8, mat = "timber", zi = "out", doors = [] } = {}){ const n = Math.max(1, Math.round((a1 - a0)/m)), w = (a1 - a0)/n;
    zone(zi, () => { for (let i = 0; i < n; i++){ const p = a0 + i*w, q = p + w; if (doors.some(([d0, d1]) => p >= d0 - .01 && q <= d1 + .01)) continue;
        if (axis === "x") quad("glass", [p, y0, c], [w, 0, 0], [0, y1 - y0, 0], { step: 9 }); else quad("glass", [c, y0, q], [0, 0, -w], [0, y1 - y0, 0], { step: 9 }); }
      const inDoor = p => doors.some(([d0, d1]) => p > d0 + .05 && p < d1 - .05); for (let i = 0; i <= n; i++){ const p = a0 + i*w; if (inDoor(p)) continue; axis === "x" ? box(mat, p - .06, y0, c - .08, p + .06, y1, c + .08) : box(mat, c - .08, y0, p - .06, c + .08, y1, p + .06); }
      const runs = []; let r0 = a0; for (const [d0, d1] of doors){ runs.push([r0, d0]); r0 = d1; } runs.push([r0, a1]); for (const y of [y0, y1 - .1]) for (const [b0, b1] of (y === y0 ? runs : [[a0, a1]])) if (b1 > b0) axis === "x" ? box(mat, b0, y, c - .09, b1, y + .1, c + .09) : box(mat, c - .09, y, b0, c + .09, y + .1, b1); });
    let s = a0; for (const [d0, d1] of [...doors, [a1, a1]]){ if (d0 > s) axis === "x" ? block(s, c - .1, d0, c + .1, y0, y1) : block(c - .1, s, c + .1, d0, y0, y1); s = d1; } }
  // glass guard rail with a dark metal cap
  function rail(axis, c, a0, a1, y, zi = "out"){ zone(zi, () => { axis === "x" ? quad("glass", [a0, y, c], [a1 - a0, 0, 0], [0, 1.05, 0], { step: 9 }) : quad("glass", [c, y, a1], [0, 0, a0 - a1], [0, 1.05, 0], { step: 9 });
    axis === "x" ? box("metal", a0, y + 1.02, c - .03, a1, y + 1.08, c + .03) : box("metal", c - .03, y + 1.02, a0, c + .03, y + 1.08, a1); });
    axis === "x" ? block(a0, c - .06, a1, c + .06, y - .2, y + 1.1) : block(c - .06, a0, c + .06, a1, y - .2, y + 1.1); }
  // slab: walkable top at y, ceiling underneath
  function slab(z, top, bot, x0, z0, x1, z1, y, { th = .3, cz = z } = {}){ fl(z, top, x0, z0, x1, z1, y); if (bot) cl(cz, bot, x0, z0, x1, z1, y - th); }
  const pendant = (x, y, z, drop, I = 4) => { tube("metal", [[x, y, z], [x, y - drop, z]], .008, 5); lathe("metal", x, y - drop - .28, z, [[.001, 0], [.2, 0], [.14, .26], [.03, .3]], 16); lathe("glow", x, y - drop - .28, z, [[1e-4, .01], [.17, .01]], 14); light(x, y - drop - .33, z, I, WARM, { down: true, r: .15 }); };
  const beam = (x0, z0, x1, z1, y, d = .35, w = .3) => Math.abs(x1 - x0) > Math.abs(z1 - z0) ? box("timber", x0, y - d, (z0 + z1)/2 - w/2, x1, y, (z0 + z1)/2 + w/2) : box("timber", (x0 + x1)/2 - w/2, y - d, z0, (x0 + x1)/2 + w/2, y, z1);

  /* ---------- land, lake edge, plantings ---------- */
  zone("out", () => {
    const grass = (x0, z0, x1, z1, st = 2.2, mat = "grass") => { const nu = Math.max(1, Math.round((x1 - x0)/st)), nv = Math.max(1, Math.round((z1 - z0)/st)); sheet(mat, nu, nv, (s, q) => { const x = x0 + (x1 - x0)*s, z = z1 - (z1 - z0)*q; return [x, land(x, z), z]; }, { uv: (s, q, p) => [p[0]*.4, -p[2]*.4] }); };
    grass(-150, -170, 130, -96, 2.6); grass(-150, -96, 130, -36.3, 1.6, "rock"); { const H0 = h.HOLES || [], xs = [...new Set([-150, 130, ...H0.flatMap(q => [q[0], q[2]])])].sort((a, b) => a - b), zs = [...new Set([5, 130, ...H0.flatMap(q => [q[1], q[3]])])].sort((a, b) => a - b);
      for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++){ const cx = (xs[i] + xs[i + 1])/2, cz = (zs[j] + zs[j + 1])/2; if (!H0.some(q => cx > q[0] && cx < q[2] && cz > q[1] && cz < q[3])) grass(xs[i], zs[j], xs[i + 1], zs[j + 1]); } } grass(-150, -36.3, -44, 5); grass(16, -36.3, 130, 5);
    // stone terrace and pool deck along the lake side, and around the tower
    const pave = (x0, z0, x1, z1, y = -.02) => { quad("stone", [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { step: .9 }); floor(x0, z0, x1, z1, y); };
    pave(-44, -36, 16, -33.9); pave(-44, -25.6, 16, -20); pave(-44, -33.9, -19.4, -25.6); pave(5.4, -33.9, 16, -25.6); pave(-44, -20, -41, 5); pave(-41, -20, -22, -17); pave(-25, -17, -22, 5); pave(12, -20, 16, 5); pave(-44, 1, -25, 5);
    quad("grass", [-41, -.03, 1], [16, 0, 0], [0, 0, 0], { step: 9 });
    // retaining wall where the terrace meets the drop, glass rail on top
    box("lstone", -44.4, -9, -36.4, 16.4, -.02, -36, { no: "y", step: .8 }); box("lstone", -44.4, -9, -36.4, -44, -.02, 5, { no: "y", step: .8 }); box("lstone", 16, -9, -36.4, 16.4, -.02, 5, { no: "y", step: .8 });
    rail("x", -36.1, -44, 16, -.02); rail("z", -44.1, -36, 5, -.02); rail("z", 16.1, -36, -20, -.02);
    // forecourt under the entry canopy and the drive out to the road
    quad("asphalt", [-25, GY + .02, 24], [24, 0, 0], [0, 0, -19], { step: .9 }); floor(-25, 5, -1, 24, GY + .02);
   
    // pines on the slope and around the yard, boulders on the drop
    seed(311); for (let i = 0; i < 46; i++){ const x = -140 + rnd()*260, z = -40 - rnd()*70; if (land(x, z) < LAKE + 2) continue; pine(x, z, 9 + rnd()*9, land(x, z)); }
    for (let i = 0; i < 30; i++){ const s = rnd() > .5 ? 1 : -1, x = -14 + s*(40 + rnd()*70), z = -30 + rnd()*120; if (x > -64 && x < 62 && z < 78) continue; pine(x, z, 10 + rnd()*10, land(x, z)); }
    for (let i = 0; i < 40; i++){ const x = -120 + rnd()*230, z = -42 - rnd()*60, y = land(x, z); if (y < LAKE) continue; soft("rock", x, y - .4, z, 1 + rnd()*2.6, .8 + rnd()*1.6, 1 + rnd()*2.4, .4, { seg: 5, puff: .1 }); }
    for (const [x, z] of [[-30, 10], [4, 9], [8, 14], [-34, 16]]) for (let k = 0; k < 3; k++) cards(x + k*.9, .25, z, .7, 40, .32, [.8, 1, .7]);
  });

  /* ---------- pool on the cliff edge ---------- */
  const PX0 = -19, PX1 = 5, PZ0 = -33.5, PZ1 = -26;
  zone("out", () => { const b = -1.6; quad("pooltile", [PX0, b, PZ1], [PX1 - PX0, 0, 0], [0, 0, PZ0 - PZ1], { step: .5 }); quad("pooltile", [PX0, b, PZ1], [0, 0, PZ0 - PZ1], [0, -b - .3, 0], { step: .5 }); quad("pooltile", [PX1, b, PZ0], [0, 0, PZ1 - PZ0], [0, -b - .3, 0], { step: .5 });
    quad("pooltile", [PX1, b, PZ1], [PX0 - PX1, 0, 0], [0, -b - .3, 0], { step: .5 }); quad("pooltile", [PX0, b, PZ0], [PX1 - PX0, 0, 0], [0, -b - .3, 0], { step: .5 });
    for (const [a, c, e, f] of [[PX0 - .4, PZ1, PX1 + .4, PZ1 + .4], [PX0 - .4, PZ0 - .4, PX0, PZ1], [PX1, PZ0 - .4, PX1 + .4, PZ1]]) box("cap", a, -.3, c, e, 0, f, { no: "y" });
    box("lstone", PX0 - .4, -.6, PZ0 - .4, PX1 + .4, -.26, PZ0, { no: "y" });   // the infinity edge sits a little low: the water runs over it toward the lake
    for (let k = 0; k < 4; k++) box("cap", PX1 - 3.2, -1.6 + k*.32, PZ1 - .4 - k*.4, PX1 - .2, -1.28 + k*.32, PZ1 - k*.4);
    for (const x of [-15, -7, 1]) light(x, -.9, PZ1 + .1, 7, [.45, 1, .95], { r: .2 }); block(PX0, PZ0, PX1, PZ1, -1, 1);
    // loungers along the pool, a fire table with a sofa facing the sunset
    const lounger = (x, z, ry) => at(x, 0, z, ry, () => { box("teak", -.36, .2, -.95, .36, .27, .95); for (const a of [-.3, .3]) for (const c of [-.85, .85]) cbox("teak", a, 0, c, .07, .2, .07); soft("white", 0, .27, .28, .66, .1, 1.3, .04, { seg: 5 }); at(0, .3, -.55, 0, () => soft("white", 0, 0, 0, .66, .1, .8, .04, { seg: 5 }), -.9); block(-.4, -1, .4, 1, 0, .6); });
    for (let i = 0; i < 6; i++) lounger(-17 + i*3.6, -24.3, PI);
    at(10.2, 0, -29, 0, () => { soft("lstone", 0, 0, 0, 2.2, .42, 1, .03); box("black", -.8, .42, -.14, .8, .44, .14); soft("linen", 0, 0, 1.7, 3.2, .42, .9, .1, { seg: 6 }); soft("linen", 0, .42, 2.05, 3.2, .45, .22, .08, { seg: 6 }); block(-1.6, -.5, 1.6, 2.2, 0, .8); });
    for (const x of [-44, 16]) for (const z of [-36, -20]) lantern(x, 1.1, z, 1.2, 6);
  });

  /* ---------- main house shell ---------- */
  // lake side: two stories of glass, sliders onto the terrace from the great room and the dining room
  glazing("x", -20, -22, -4.2, 0, R2 - .3, { m: 2.2, doors: [[-15.2, -10.8]] }); glazing("x", -20, -4.2, 12, 0, UP - .3, { m: 2, doors: [[1.8, 5.8]] }); glazing("x", -20, -4.2, 12, UP, R2 - .3, { m: 2 });
  zone("out", () => { box("lstone", -22.6, -.3, -20.6, -21.7, R2, -19.7); box("lstone", 11.7, -.3, -20.6, 12.6, R2, -19.7); box("timber", -22.6, UP - .3, -20.25, 12.6, UP, -19.75); box("timber", -4.35, 0, -20.3, -4.05, R2, -19.7); });
  // west wall: stone, two stories, with the links to the tower
  wall("z", -22, T, -20, 5, -.3, R2, [[-7.5, -5.5, 0, 2.8], [-5.5, -3.6, UP, UP + 2.8], [-2.2, -.8, .9, 2.4]], room("great", "wall"), STONE, { step: .6 });
  // front: stone with the tall entry glass and the pivot door
  wall("x", 5, T, -22, -18, -.3, R2, [[-21, -19.3, .9, 2.4]], STONE, room("foyer", "wall"), { step: .6 }); wall("x", 5, T, -8, 12, -.3, R2, [[-6, -4, .9, 2.5], [-1, 1, .9, 2.5], [4, 6, .9, 2.5], [9, 11, .9, 2.5], [-6, -4, UP + .7, UP + 2.4], [-1, 1, UP + .7, UP + 2.4], [4, 6, UP + .7, UP + 2.4], [9, 11, UP + .7, UP + 2.4]], STONE, room("lib", "wall"), { step: .6 });
  wall("x", 5, T, -18, -8, -.3, R2, [[-16.6, -9.4, 0, R2 - .4]], STONE, room("foyer", "wall"), { step: .6 });
  glazing("x", 5, -16.6, -9.4, 0, R2 - .4, { m: 1.44, doors: [[-15.2, -10.8]] });
  zone("foyer", () => { box("timber", -15.25, 3.4, 4.85, -10.75, 3.55, 5.15); for (const x of [-15.25, -10.85]) box("timber", x, 0, 4.88, x + .1, 3.4, 5.12); });   // frame for the two big doors (they swing in sportsapp.js)
  // east wall with the door to the future walkway
  wall("z", 12, T, -20, 5, -.3, R2, [[-6.6, -5, 0, 2.6], [-17, -15, .9, 2.4], [-13, -11, .9, 2.4], [-1, 1, .9, 2.4], [2.5, 4.5, .9, 2.4], [-17, -15, UP + .7, UP + 2.4], [-13, -11, UP + .7, UP + 2.4], [-1, 1, UP + .7, UP + 2.4], [2.5, 4.5, UP + .7, UP + 2.4]], STONE, room("hall", "wall"), { step: .6 });
  // windows in those stone holes
  zone("out", () => { const pane = (axis, c, a0, a1, y0, y1) => { axis === "x" ? quad("glass", [a0, y0, c], [a1 - a0, 0, 0], [0, y1 - y0, 0], { step: 9 }) : quad("glass", [c, y0, a1], [0, 0, a0 - a1], [0, y1 - y0, 0], { step: 9 }); axis === "x" ? box("metal", a0, y1, c - .16, a1, y1 + .05, c + .16) : box("metal", c - .16, y1, a0, c + .16, y1 + .05, a1); };
    for (const x of [-6, -1, 4, 9]){ pane("x", 5, x, x + 2, .9, 2.5); pane("x", 5, x, x + 2, UP + .7, UP + 2.4); } pane("x", 5, -21, -19.3, .9, 2.4); pane("z", -22, -2.2, -.8, .9, 2.4);
    for (const z of [-17, -13, -1, 2.5]){ pane("z", 12, z, z + 2, .9, 2.4); pane("z", 12, z, z + 2, UP + .7, UP + 2.4); } });
  // the entry canopy: a deep timber roof on stone piers
  zone("out", () => { for (const x of [-16.6, -9.4]) for (const z of [9.6]) { cbox("lstone", x, -.15, z, .9, 4.2, .9); } box("timber", -17.5, 4.05, 5.15, -8.5, 4.5, 10.4); box("metal", -17.7, 4.5, 5.15, -8.3, 4.62, 10.6); for (const x of [-15.2, -13, -10.8]) beam(x, 5.2, x, 10.3, 4.05, .3, .22); for (const x of [-15, -11]) can(x, 4.05, 7.6, 4); block(-17.05, 9.15, -16.15, 10.05, -1, 4); block(-9.85, 9.15, -8.95, 10.05, -1, 4); });
  // roof: a walkable deck over the great room and entry, a sloped metal roof over the east wing, deep eaves on the lake side
  zone("out", () => { quad("stone", [-22, R2, 5], [17.8, 0, 0], [0, 0, -25], { step: 1.2 }); floor(-22, -20, -4.2, 5, R2); box("lstone", -22.15, R2, -20.15, -21.85, R2 + .5, -5.6); box("lstone", -22.15, R2, -3.5, -21.85, R2 + .5, 5.15); box("lstone", -22.15, R2, 4.85, -4.2, R2 + .5, 5.15); box("lstone", -22.15, R2, -20.15, -4.2, R2 + .5, -19.85);
    for (const [ax, c, a0, a1] of [["z", -22.2, -20, -5.6], ["z", -22.2, -3.5, 5], ["x", 5.2, -22, -4.2], ["x", -20.2, -22, -4.2]]) rail(ax, c, a0, a1, R2 + .5); block(-22.3, -20.3, -21.7, -5.6, R2, R2 + 1.6); block(-22.3, -3.5, -21.7, 5.3, R2, R2 + 1.6);
    box("metal", -22.4, R2 - .35, -22.4, 12.6, R2, -20.15, { step: 1.2 }); for (const x of [-20, -16, -12, -8, -4, 0, 4, 8, 12]) beam(x, -22.3, x, -20.15, R2 - .35, .35, .2);
    const ry = 2.1; quad("metal", [-4.2, R2 + .3, 5.6], [17.1, 0, 0], [0, ry, -26.2], { step: 1.4 }); quad("timber", [12.9, R2 + .3, 5.6], [-17.1, 0, 0], [0, ry, -26.2], { step: 1.4 }); box("timber", -4.2, R2, -20.6, 12.9, R2 + .3 + ry, -20.4);
    for (const x of [-4.2, 12]) sheet("lstone", 6, 1, (s, q) => { const zz = 5 - 25.6*s; return [x, R2 + q*(.3 + ry*(5 - zz)/26.2), zz]; }, { both: true });
    // chimney through the deck: an outdoor fireplace on the roof faces the lake
    box("lstone", -22.7, R2, -14.6, -20.4, R2 + 3.6, -10.4, { step: .6 }); box("black", -20.39, R2 + .5, -13.4, -20.38, R2 + 1.5, -11.6); block(-22.7, -14.6, -20.4, -10.4, R2 - .5, R2 + 4);
    soft("linen", -17.5, R2, -12.5, 1, .42, 4.2, .1, { seg: 6 }); soft("linen", -17.9, R2 + .42, -12.5, .25, .45, 4.2, .08, { seg: 6 }); block(-18.1, -14.6, -17, -10.4, R2, R2 + .8);
    for (const [x, z] of [[-20.5, 3.5], [-6, 3.5], [-20.5, -18.5], [-6, -18.5]]) lantern(x, R2 + .5, z, 1, 5); });
  Z(-22.5, -20.5, -4.2, 5.2, R2 - .2, 40, "out");

  const frontCol = K.colliders.length; block(-15.15, 4.95, -13, 5.05, 0, 3.4); block(-13, 4.95, -10.85, 5.05, 0, 3.4);   // the front doors while shut
  /* ---------- ground floor inside ---------- */
  // floors and ceilings
  slab("great", "wood", null, -22, -20, -3.9, -5, 0); fl("great", "wood", -8, -5, -3.9, -3.1, 0); slab("foyer", "lstone", null, -18, -5, -8, 5, 0); fl("foyer", "wood", -22, -5, -18, 5, 0);
  fl("din", "wood", -3.9, -20, 12, -9.15, 0); fl("hall", "wood", 5.9, -9.15, 12, -3.1, 0); fl("lib", "wood", -8, -3.1, 10.55, 5, 0); fl("lib", "wood", 11.85, -3.1, 12, 5, 0); fl("lib", "wood", 10.55, 3.4, 11.85, 5, 0); fl("lib", "wood", 10.55, -3.1, 11.85, -1.6, 0);
  cl("great", "ceilwood", -22, -20, -4.2, -5.5, R2 - .3); cl("foyer", "ceilwood", -18, -3.4, -8, 5, R2 - .3); cl("foyer", "ceil", -22, -5, -18, 5, UP - .3); 
  cl("din", "ceil", -4.2, -20, 12, -8.85, UP - .3); cl("hall", "ceil", 5.9, -8.85, 12, -3.1, UP - .3); cl("lib", "ceil", -8, -3.1, 12, 5, UP - .3);
  Z(-22, -20, -3.9, -3.1, -1, R2 - .3, "great"); Z(-22, -5, -8, 5, -1, R2 - .3, "foyer"); Z(-4.2, -20, 12, -8.85, -1, UP - .1, "din"); Z(-3.9, -8.85, 5.9, -3.1, -1, UP - .1, "kitchen"); Z(5.9, -8.85, 12, -3.1, -1, UP - .1, "hall"); Z(-8, -3.1, 12, 5, -1, UP - .1, "lib");
  // inside walls
  wall("x", -3.1, t2, -8, -3.9, 0, UP - .3, [[-6.4, -5, 0, 2.6]], room("lib", "wall"), room("great", "wall"));
  wall("x", -3.1, t2, -3.9, 5.9, 0, 3, [[-3.4, -.8, 0, 2.6]], room("lib", "wall"), room("kitchen", "kwall")); wall("x", -3.1, t2, 5.9, 12, 0, UP - .3, [[8, 9.4, 0, 2.5]], room("lib", "wall"), room("hall", "wall"));
  wall("x", -9, T, -3.9, 5.9, 0, 3, [[-1.7, 1.9, 1.2, 2.55]], room("kitchen", "kwall"), room("din", "wall")); wall("x", -9, T, 5.9, 12, 0, UP - .3, [[7.4, 10.6, 0, 2.7]], room("hall", "wall"), room("din", "wall"));
  zone("din", () => quad("glass", [-1.7, 1.2, -9.15], [3.6, 0, 0], [0, 1.35, 0], { step: 9 }));
  wall("z", 6, t2, -9, -3.1, 0, 3, [[-4.9, -3.3, 0, 2.4]], room("hall", "wall"), room("kitchen", "kwall"));
  wall("z", -8, T, -3.1, 5, 0, R2 - .3, [], room("lib", "wall"), room("foyer", "wall")); wall("z", -18, T, -5, 5, 0, R2 - .3, [[-4.7, -3.6, 0, 2.5], [-5, -3.5, UP, UP + 2.7]], room("foyer", "wall"), room("foyer", "wall"));
  wall("x", -5, t2, -22, -18, 0, UP - .3, [[-21.2, -19.8, 0, 2.5]], room("foyer", "wall"), room("great", "wall"));
  // a sliver of wall closes the kitchen's west end beside the island run
  // the stone fireplace and the TV over it
  zone("great", () => { box("lstone", -21.85, 0, -14.6, -20.9, R2 - .3, -10.4, { no: "x", step: .5 }); box("black", -20.91, .45, -13.3, -20.9, 1.45, -11.7); box("lstone", -20.9, .3, -13.6, -20.4, .45, -11.4); box("timber", -20.95, 2.05, -14.8, -20.6, 2.2, -10.2);
    light(-20.6, .8, -12.5, 6, [1, .5, .18], { r: .3, fire: true }); block(-21.85, -14.6, -20.4, -10.4, 0, 6);
    at(-20.86, 3.15, -12.5, PI/2, () => box("black", -1.12, -.64, 0, 1.12, .64, .06));
    // trusses across the great room
    for (const x of [-19, -15.5, -12, -8.5, -5.5]){ beam(x, -20, x, -5.5, R2 - .3, .45, .32); tube("timber", [[x, R2 - .75, -19.5], [x, R2 - 2.4, -12.7], [x, R2 - .75, -6]], .12, 6); }
    for (const z of [-18, -14, -10, -7]) beam(-22, z, -4.2, z, R2 - .3, .25, .2);
    for (const [x, z] of [[-17, -15.5], [-17, -9.5], [-10, -15.5], [-10, -9.5]]) pendant(x, R2 - .3, z, 2.2, 5);
    // a big sectional facing the fire, a rug, a coffee table, armchairs toward the view
    soft("rug", -16.2, 0, -12.5, 6.2, .025, 6.4, .012, { seg: 12, t: [.85, .78, .7] }); const sx = -13.6; soft("linen", sx, .08, -12.5, 1, .42, 5.2, .06, { seg: 6 }); soft("linen", sx + .36, .48, -12.5, .3, .5, 5.2, .07, { seg: 6 });
    for (const s of [-1, 1]){ soft("linen", -15.6, .08, -12.5 + s*2.75, 4, .42, 1, .06, { seg: 6 }); soft("linen", -15.6, .48, -12.5 + s*3.1, 4, .5, .3, .07, { seg: 6 }); } block(sx - .5, -15.4, sx + .55, -9.6, 0, .9); block(-17.6, -15.6, -13.6, -14.2, 0, .9); block(-17.6, -10.8, -13.6, -9.4, 0, .9);
    soft("timber", -16.6, 0, -12.5, 1.6, .42, 2.6, .04); block(-17.4, -13.8, -15.8, -11.2, 0, .5);
    for (const x of [-18.5, -15.5]) at(x, 0, -18.2, PI, () => { soft("leather", 0, .1, 0, .95, .42, .9, .1, { seg: 6 }); soft("leather", 0, .5, -.35, .95, .55, .22, .08, { seg: 6 }); block(-.5, -.5, .5, .5, 0, .8); });
    plant(-21, 0, -19, 2.2, 1.3); post(-21, -19, .35, 0, 2); plant(-5, 0, -19, 2, 1.2); post(-5, -19, .35, 0, 2); });
  // real bookcases: dark wood boxes, shelves every 42 cm, rows of books of mixed size and colour
  const bookRow = (a, b, y, h, put) => { let x = a; while (x < b - .03){ if (rnd() < .07){ x += .08 + rnd()*.12; continue; } const w = .022 + rnd()*.035, q = h*(.62 + rnd()*.32), c = [[.62, .2, .16], [.2, .3, .6], [.25, .45, .3], [1.2, 1.05, .85], [.8, .6, .3], [.25, .22, .22], [.55, .18, .25], [.95, .9, .8]][Math.floor(rnd()*8)], v = .7 + rnd()*.5; put(x, Math.min(b, x + w), y, y + q, .15 + rnd()*.06, c.map(e => e*v)); x += w + .002; } };
  const caseAt = (L, H) => { const D = .4, n = Math.max(1, Math.round(L/1.1)), w = L/n, top = H > 1 ? H - .12 : H, base = H > 1 ? .45 : .08, rows = Math.max(1, Math.floor((top - base)/.42));
    box("darkwood", 0, 0, -D, L, base, 0, { no: "Z", step: .4 }); box("darkwood", -.02, top, -D - .03, L + .02, H, 0, { no: "Z", step: .4 }); quad("darkwood", [L, base, -.015], [-L, 0, 0], [0, top - base, 0], { step: .4, t: [.7, .7, .7] });
    for (let i = 0; i <= n; i++) box("darkwood", Math.max(0, w*i - .025), base, -D, Math.min(L, w*i + .025), top, 0, { no: "Z", step: .4 });
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++){ const y = base + j*(top - base)/rows; if (j) box("darkwood", w*i + .025, y - .022, -D, w*(i + 1) - .025, y, 0, { no: "Z", step: .5 }); bookRow(w*i + .05, w*(i + 1) - .05, y, Math.min(.36, (top - base)/rows - .05), (p, q, y0, y1, d, t) => box("leather", p, y0, -.03 - d, q, y1, -.03, { t, no: "Zy", step: .5 })); } };
  const shelves = (a, b, y, H) => { at(a, y, 4.85, 0, () => caseAt(b - a, H)); block(a, 4.4, b, 4.85, y, y + H); };
  const shelvesW = (x, z0, z1, y, H) => { at(x, y, z0, -PI/2, () => caseAt(z1 - z0, H)); block(x, z0, x + .42, z1, y, y + H); };
  // dining: a long table for the whole crew under a row of lights, facing the lake
  zone("din", () => { const tz = -14.6; box("timber", -1, .72, tz - .7, 9, .8, tz + .7); for (const x of [-.6, 8.6]) box("metal", x - .05, 0, tz - .55, x + .05, .72, tz + .55); block(-1, tz - .7, 9, tz + .7, 0, .9);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]){ const x = -.1 + i*1.65; at(x, 0, tz + s*1.05, s > 0 ? 0 : PI, () => { soft("leather", 0, .42, 0, .5, .08, .5, .03, { seg: 4 }); box("leather", -.25, .5, .2, .25, 1, .26); for (const a of [-.2, .2]) for (const c of [-.2, .2]) cbox("metal", a, 0, c, .03, .42, .03); }); }
    for (let i = 0; i < 4; i++) pendant(.4 + i*2.6, UP - .3, tz, 1.1, 3); for (const x of [8, 11]) can(x, UP - .3, -11, 2); });
  zone("hall", () => { for (const z of [-7.5, -4.5]) can(9, UP - .3, z, 2.5); });
  zone("lib", () => { for (const x of [-6, -1, 4, 9]) can(x, UP - .3, 1, 2.5); for (const [a, b] of [[-7.7, -6.25], [-3.75, -1.25], [1.25, 3.75], [6.25, 8.75], [11.25, 11.8]]) shelves(a, b, 0, 2.75); for (const [a, b] of [[-6, -4], [-1, 1], [4, 6], [9, 11]]) shelves(a, b, 0, .85); shelvesW(-7.85, -2.2, 4.4, 0, 2.75); soft("rug", -4.6, 0, 1.2, 4.6, .025, 4.4, .012, { seg: 10, t: [.7, .62, .55] }); soft("leather", 3, .1, .2, 3, .42, .95, .08, { seg: 6 }); block(1.5, -.3, 4.5, .7, 0, .8); });
  zone("foyer", () => { for (const z of [-3, 3]) can(-20, UP - .3, z, 2.5); for (let i = 0; i < 4; i++) box("timber", -21.85, 1.6 + i*.03, -3 + i*2, -21.5, 1.65, -1.6 + i*2); });

  /* ---------- entry: twin curved stairs up to the gallery ---------- */
  zone("foyer", () => { const [cx, cz] = ST.c, { r0, r1, a0, a1 } = ST, NS = 22, pt = (s, r, a) => [cx + s*Math.sin(a)*r, cz + Math.cos(a)*r];
    for (const s of [-1, 1]){
      const RS = UP/NS, top = u => UP*u + RS + .06;   // the stringers run a hand's width above every tread, so the steps sit inside them
      for (let k = 0; k < NS; k++){ const b0 = a0 + (a1 - a0)*k/NS, b1 = a0 + (a1 - a0)*(k + 1)/NS, y1 = UP*(k + 1)/NS, y0 = UP*k/NS;
        sheet("wood", 4, 2, (u, q) => { const a = b0 + (b1 - b0)*u, p = pt(s, r0 + (r1 - r0)*q, a); return [p[0], y1, p[1]]; }, { flip: s < 0, uv: (u, q) => [q*1.4, u*.4] });
        sheet("wood", 1, 1, (u, q) => { const p = pt(s, r0 + (r1 - r0)*u, b0); return [p[0], y1 - .05 + q*.05, p[1]]; }, { both: true });   // the tread's nosing
        sheet("wall", 1, 1, (u, q) => { const p = pt(s, r0 + (r1 - r0)*u, b0); return [p[0], y0 + (y1 - .05 - y0)*q, p[1]]; }, { both: true }); }   // white riser
      // stringers: curved timber bands on both edges from under the stair to above the treads, a smooth plaster underside
      for (const r of [r0, r1]) sheet("timber", 44, 2, (u, q) => { const a = a0 + (a1 - a0)*u, p = pt(s, r, a), lo = Math.max(0, UP*u - .45); return [p[0], lo + (top(u) - lo)*q, p[1]]; }, { both: true });
      for (const r of [r0, r1]) sheet("timber", 44, 1, (u, q) => { const a = a0 + (a1 - a0)*u, p = pt(s, r + (q - .5)*.1, a); return [p[0], top(u), p[1]]; }, { both: true });
      sheet("wall", 44, 2, (u, q) => { const a = a0 + (a1 - a0)*u, p = pt(s, r0 + (r1 - r0)*q, a), y = UP*u; return [p[0], Math.max(0, y - .45), p[1]]; }, { both: true });
      // glass balustrade standing on the inner stringer, with a dark rail along its top
      const rl = []; for (let i = 0; i <= 44; i++){ const a = a0 + (a1 - a0)*i/44, p = pt(s, r0, a); rl.push([p[0], top(i/44) + .98, p[1]]); } tube("metal", rl, .028, 6);
      sheet("glass", 44, 1, (u, q) => { const a = a0 + (a1 - a0)*u, p = pt(s, r0, a); return [p[0], top(u) + q*.96, p[1]]; }, { both: true });
      for (let i = 0; i <= 22; i++){ const u = i/22, a = a0 + (a1 - a0)*u, p = pt(s, r0 + .05, a); post(p[0], p[1], .12, UP*u - .5, UP*u + 1.1); }
      // under the stair: blocked where it is low; walk under the high end
      for (let i = 0; i <= 26; i++){ const u = i/26, a = a0 + (a1 - a0)*u, y = UP*u; if (y < 2.1) for (const r of [r0 + .45, r1 - .45]){ const p = pt(s, r, a); post(p[0], p[1], .45, -1, y - .2); } } }
    // gallery bridge at the top, chandelier in the middle of the double height
    const cy = R2 - .3; tube("metal", [[cx, cy, 1.2], [cx, 4.6, 1.2]], .012, 6); for (let k = 0; k < 3; k++){ const r = .9 - k*.25, y = 4.4 - k*.35; tube("metal", Array.from({ length: 33 }, (_, i) => [cx + Math.cos(i/32*2*PI)*r, y, 1.2 + Math.sin(i/32*2*PI)*r]), .02, 5); for (let i = 0; i < 10; i++){ const a = i/10*2*PI; lathe("glow", cx + Math.cos(a)*r, y, 1.2 + Math.sin(a)*r, [[.025, 0], [.025, .1]], 6); } }
    light(cx, 4.2, 1.2, 10, WARM, { r: .4 }); for (const x of [-16, -10]) light(x, 2.6, -4, 2, WARM, { down: true });
    soft("rug", cx, 0, 1.6, 3.4, .02, 4.6, .01, { seg: 8, t: [.8, .7, .6] }); });
  // gallery floor (over the passage into the great room) and the second floor rooms
  slab("gal", "wood", "ceilwood", -22, -5.5, -8, -3.4, UP, { cz: "great" }); slab("gal", "wood", "ceil", -8, -5.5, -4.2, -3.1, UP, { cz: "great" });
  rail("x", -5.6, -22, -4.2, UP, "gal"); for (const [a, b] of [[-18, -16.75], [-14.2, -11.8], [-9.25, -8]]) rail("x", -3.3, a, b, UP, "gal");
  zone("gal", () => { for (const x of [-20, -14.5, -11.5, -6]) can(x, R2 - .3, -4.45, 1.8); });
  Z(-22, -5.6, -4.2, -3.1, UP - .1, R2 - .3, "gal"); cl("gal", "ceilwood", -22, -5.5, -8, -3.4, R2 - .3);
  // upstairs: library over the kitchen and study, bar lounge over the dining room with a glass rail to the great room
  slab("lib", "wood", null, -4.2, -8.85, 12, 5, UP); fl("lib", "wood", -8, -3.1, -4.2, 5, UP); slab("lounge", "wood", null, -4.2, -20, 12, -8.85, UP);
  cl("lib", "ceil", -8, -8.85, 12, 5, R2 - .3); cl("lounge", "ceilwood", -4.2, -20, 12, -8.85, R2 - .3);
  wall("z", -4.2, t2, -8.85, -3.1, UP, R2 - .3, [[-4.9, -3.7, UP, UP + 2.5]], room("lib", "wall"), room("great", "wall")); wall("x", -3.1, t2, -8, -4.2, UP, R2 - .3, [], room("lib", "wall"), room("gal", "wall"));
  wall("x", -8.85, t2, -4.2, 12, UP, R2 - .3, [[-3.4, -1.8, UP, UP + 2.5]], room("lib", "wall"), room("lounge", "wall"));
  wall("x", -3.4, t2, -22, -18, UP, R2 - .3, [], room("gal", "wall"), null); rail("z", -4.1, -20, -8.85, UP, "lounge");
  zone("lounge", () => { const bz = -10.2; box("timber", 1, UP, bz - .35, 9, UP + 1.05, bz + .35); box("lstone", .9, UP + 1.05, bz - .42, 9.1, UP + 1.11, bz + .42); block(1, bz - .4, 9, bz + .4, UP, UP + 1.1);
    for (let i = 0; i < 6; i++){ const x = 1.8 + i*1.3; cyl("metal", x, UP, bz - .8, .03, .7, 8); soft("leather", x, UP + .7, bz - .8, .42, .08, .42, .04, { seg: 4 }); }
    for (let i = 0; i < 5; i++) box("timber", 1 + i*1.6, UP + 1.4, -9.12, 2.4 + i*1.6, UP + 1.45, -8.95);
    soft("linen", 4, UP + .08, -16, 6, .42, 1, .06, { seg: 6 }); soft("linen", 4, UP + .48, -15.65, 6, .5, .3, .07, { seg: 6 }); block(1, -16.5, 7, -15.4, UP, UP + .9);
    for (let i = 0; i < 4; i++) pendant(2 + i*2.2, R2 - .3, bz, .9, 2.5); for (const x of [0, 8]) can(x, R2 - .3, -16, 2.5); });
  zone("lib", () => { for (const x of [-6, -1, 4, 9]) for (const z of [-6, 1]) can(x, R2 - .3, z, 2.2); for (const [a, b] of [[-3.75, -1.25], [1.25, 3.75], [6.25, 8.75], [11.25, 11.8]]) shelves(a, b, UP, 2.75); for (const [a, b] of [[-1, 1], [4, 6], [9, 11]]) shelves(a, b, UP, .85); soft("rug", 4, UP, -1, 5, .02, 4, .01, { seg: 8 }); });
  Z(-4.2, -20, 12, -8.85, UP - .1, R2 - .3, "lounge"); Z(-8, -8.85, 12, 5, UP - .1, R2 - .3, "lib");

  /* ---------- tower: stone, bedrooms toward the lake, spiral stair around a glass lift ---------- */
  const [X0, X1] = SX, [Z0, Z1] = SZ, BZ = -8.9;
  // a floor (or ceiling) filling the tower from its walls in to the round stair hole
  const ring = (m, y, zb, down) => sheet(m, 64, 2, (s, q) => { const a = s*2*PI, ca = Math.cos(a), sa = Math.sin(a), rr = Math.min(Math.abs(ca) > 1e-6 ? ((ca > 0 ? X1 : X0) - SC[0])/ca : 1e9, Math.abs(sa) > 1e-6 ? ((sa > 0 ? Z1 : zb) - SC[1])/sa : 1e9), r = 3.3 + (rr - 3.3)*q; return [SC[0] + ca*r, y, SC[1] + sa*r]; }, { flip: down, uv: (s, q, p) => [p[0], -p[2]] });
  for (let f = 0; f < 3; f++){ const y = UP*f, yt = y + UP - .3, bz = ["br_josh", "br_braeden"], bz2 = [["br_josh", "br_braeden"], ["br_ethan", "br_owen"], ["br_bridger", "br_jess"]][f], core = "tw" + f;
    // lake side: glass from wall to wall in both bedrooms
    for (const [a, b, zn] of [[X0, -33, bz2[0]], [-33, X1, bz2[1]]]) glazing("x", Z0, a + .3, b - .1, y, yt, { m: 2, zi: "out" });
    zone("out", () => { box("lstone", X0 - .3, y - .3, Z0 - .3, X1 + .3, y, Z0 + .3); });
    wall("z", X0, T, Z0, Z1, y - .3, y + UP, [[-6, -2, y + .8, y + 2.6]], room(bz2[0], "wall"), STONE, { step: .6 });
    wall("z", X1, T, Z0, Z1, y - .3, y + UP, [f === 0 ? [-7.5, -5.5, y, y + 2.8] : [-5.5, -3.6, y, y + 2.8]], STONE, room(bz2[1], "wall"), { step: .6 });
    wall("x", Z1, T, X0, X1, y - .3, y + UP, [[-38, -35, y + .8, y + 2.6], [-31, -28, y + .8, y + 2.6]], STONE, room(core, "wall"), { step: .6 });
    zone("out", () => { quad("glass", [X0, y + .8, -2], [0, 0, -4], [0, 1.8, 0], { step: 9 }); for (const x of [-38, -31]) quad("glass", [x, y + .8, Z1], [3, 0, 0], [0, 1.8, 0], { step: 9 }); if (f) quad("glass", [X1, y + .8, -2], [0, 0, -1.6], [0, 1.8, 0], { step: 9 }); });
    // bedrooms: the party wall and the doors to the core
    wall("z", -33, t2, Z0, BZ, y, yt, [], room(bz2[1], "wall"), room(bz2[0], "wall")); wall("x", BZ, t2, X0, X1, y, yt, [[-36.25, -35.2, y, y + 2.3], [-28.3, -27.25, y, y + 2.3]], room(core, "wall"), null);
    for (const [zn, a, b] of [[bz2[0], X0, -33], [bz2[1], -33, X1]]){ slab(zn, "wood", null, a, Z0, b, BZ, y); cl(zn, "ceil", a, Z0, b, BZ, yt); Z(a, Z0, b, BZ, y - .1, y + UP - .1, zn); }
    // core floor: everything but the round stair hole
    zone(core, () => { ring(f ? "wood" : "lstone", y, BZ, false); if (f) ring("ceil", y - .3, BZ, true); if (f === 2) ring("ceil", TT - .3, Z0, true);
      for (const [x, z] of [[-38.5, -1], [-27.5, -1], [-38.5, -7.5], [-27.5, -7.5]]) can(x, yt, z, 2.6); });
    Z(X0, BZ, X1, Z1, y - .1, y + UP - .1, core); Z(X1, -7.6, -22, -3.5, y - .1, y + UP - .1, f === 2 ? "out" : core);
    // glass links to the main house (floor 3 opens onto the roof deck)
    { const [a, b] = f === 0 ? [-7.5, -5.5] : [-5.5, -3.6]; fl(core, f ? "wood" : "lstone", X1, a, -22, b, y); zone("out", () => { box("lstone", X1, y - .3, a, -22, y, b, { no: "Y" }); quad("glass", [X1, y, a], [3, 0, 0], [0, 2.9, 0], { step: 9 }); quad("glass", [-22, y, b], [-3, 0, 0], [0, 2.9, 0], { step: 9 }); box("metal", X1, y + 2.9, a - .1, -22, y + 3.05, b + .1); });
      block(X1, a - .1, -22, a, y, y + 2.9); block(X1, b, -22, b + .1, y, y + 2.9); }
  }
  // the spiral: treads wrapped around the lift, a timber stringer, a glass rail, one full turn per floor
  zone("tw0", () => { const { r0, r1, lift, gap } = SP, N = 30, [cx, cz] = SC;
    const RS = UP/N, top = (f, u) => UP*f + UP*u + RS + .06;
    for (let f = 0; f < 3; f++) for (let k = 0; k < N; k++){ const a0 = 2*PI*k/N, a1 = 2*PI*(k + 1)/N, y1 = UP*f + UP*(k + 1)/N, y0 = y1 - RS; const zn = "tw" + f, P = (a, r, y) => [cx + Math.cos(a)*r, y, cz - Math.sin(a)*r];
      zone(zn, () => { sheet("wood", 3, 2, (u, q) => { const a = a0 + (a1 - a0)*u, r = r0 + (r1 - r0)*q; return P(a, r, y1); }, { uv: (u, q) => [q*1.6, u*.6] });
        sheet("wood", 1, 1, (u, q) => P(a0, r0 + (r1 - r0)*u, y1 - .05 + q*.05), { both: true }); sheet("wall", 1, 1, (u, q) => P(a0, r0 + (r1 - r0)*u, y0 + (y1 - .05 - y0)*q), { both: true }); }); }
    for (let f = 0; f < 3; f++) zone("tw" + f, () => { const pts = [], P = (a, r, y) => [cx + Math.cos(a)*r, y, cz - Math.sin(a)*r];
      // stringers on both edges rise above the treads; plaster underneath; glass on the outer stringer with a dark rail
      for (const r of [r0 - .02, r1 + .02]) sheet("timber", 60, 1, (u, q) => { const a = 2*PI*u, lo = UP*f + UP*u - .4; return P(a, r, lo + (top(f, u) - lo)*q); }, { both: true });
      for (const r of [r0 - .02, r1 + .02]) sheet("timber", 60, 1, (u, q) => P(2*PI*u, r + (q - .5)*.08, top(f, u)), { both: true });
      sheet("wall", 60, 1, (u, q) => P(2*PI*u, r0 + (r1 - r0)*q, UP*f + UP*u - .4), { flip: true });
      const g = gap/(2*PI), U = u => g + (1 - 2*g)*u;   // the rail stops at each landing (east), where you step off onto the floor
      sheet("glass", 52, 1, (u, q) => P(2*PI*U(u), r1 + .02, top(f, U(u)) + q*.95), { both: true });
      for (let i = 0; i <= 52; i++) pts.push(P(2*PI*U(i/52), r1 + .02, top(f, U(i/52)) + .97)); tube("metal", pts, .026, 6); for (const u of [0, 1]) tube("metal", [P(2*PI*U(u), r1 + .02, top(f, U(u)) - .1), P(2*PI*U(u), r1 + .02, top(f, U(u)) + .97)], .03, 6); });
    // glass lift shaft, ground to the top deck, with a car standing at the ground floor
    const ga = .42; sheet("glass", 40, 1, (u, q) => { const a = ga + (2*PI - 2*ga)*u; return [cx + Math.cos(a)*lift, q*(TT + 2.9), cz - Math.sin(a)*lift]; }, { both: true }); for (let f = 0; f <= 3; f++) lathe("metal", cx, UP*f - .05, cz, [[lift + .06, 0], [lift + .06, .12]], 40); for (const a of [ga, -ga, PI]) tube("metal", [[cx + Math.cos(a)*lift, 0, cz - Math.sin(a)*lift], [cx + Math.cos(a)*lift, TT + 2.9, cz - Math.sin(a)*lift]], .035, 6); lathe("metal", cx, TT + 2.9, cz, [[lift + .1, 0], [lift + .1, .2], [.001, .25]], 40);
    lathe("lstone", cx, 0, cz, [[3.36, .001], [lift + .02, .001]], 48); light(cx, 2.5, cz, 3, [1, .9, .8], { down: true }); });
  // walking the spiral: posts make the outer rail (open only at the landing to the east) and the lift shaft
  { const { r1, lift, gap } = SP, [cx, cz] = SC; for (let i = 0; i < 28; i++){ const a = 2*PI*(i + .5)/28; if (Math.min(a, 2*PI - a) < .42) continue; post(cx + Math.cos(a)*lift, cz - Math.sin(a)*lift, .14, -1, TT + 3); }   // the glass shaft, open to the east at each stop
    LIFT.doorCol = colliders0(); for (const y of LIFT.stops) block(cx + lift - .08, cz - .55, cx + lift + .08, cz + .55, y, y + 2.4); for (let f = 0; f < 4; f++) for (let i = 0; i < 40; i++){ const a = 2*PI*(i + .5)/40, aa = Math.min(a, 2*PI - a); if (aa < gap) continue; const x = cx + Math.cos(a)*(r1 + .2), z = cz - Math.sin(a)*(r1 + .2);
      post(x, z, .17, UP*f - .3, UP*f + 1.1); if (f < 3) post(x, z, .17, UP*f + UP*a/(2*PI) - .3, UP*f + UP*a/(2*PI) + 1.1); } }
  // tower top: deck, glass rail, a glass kiosk over the stair, the hot tub with the sunset view
  zone("out", () => { const y = TT; ring("stone", y, Z0, false);
    box("lstone", X0 - .3, y - .3, Z0 - .3, X1 + .3, y + .45, Z0); box("lstone", X0 - .3, y - .3, Z1, X1 + .3, y + .45, Z1 + .3); box("lstone", X0 - .3, y - .3, Z0, X0, y + .45, Z1); box("lstone", X1, y - .3, Z0, X1 + .3, y + .45, Z1);
    rail("x", Z0 - .15, X0, X1, y + .45); rail("x", Z1 + .15, X0, X1, y + .45); rail("z", X0 - .15, Z0, Z1, y + .45); rail("z", X1 + .15, Z0, Z1, y + .45);
    const [cx, cz] = SC, R = 3.7; cyl("glass", cx, y, cz, R, 2.8, 48, { cap: 0, step: 9 }); lathe("metal", cx, y + 2.8, cz, [[R + .5, 0], [R + .5, .2], [.001, .5]], 48); for (let i = 0; i < 12; i++){ const a = i/12*2*PI; if (Math.min(a, 2*PI - a) < .4) continue; tube("metal", [[cx + Math.cos(a)*R, y, cz - Math.sin(a)*R], [cx + Math.cos(a)*R, y + 2.8, cz - Math.sin(a)*R]], .03, 5); post(cx + Math.cos(a)*R, cz - Math.sin(a)*R, .2, y - .2, y + 2.8); }
    for (let i = 0; i < 24; i++){ const a = (i + .5)/24*2*PI; if (Math.min(a, 2*PI - a) < .45) continue; post(cx + Math.cos(a)*(R - .05), cz - Math.sin(a)*(R - .05), .2, y - .2, y + 2.8); }
    // hot tub
    const tx = -37, tz = -13.4, s = 1.35, iw = 1.05; box("lstone", tx - s, y, tz - s, tx + s, y + .55, tz + s, { no: "Yy", step: .3 });   // open hot tub: stone skirt, a coping rim, tiled inside, a bench round it
    for (const [a, b, c, d] of [[-s - .05, -s - .05, s + .05, -iw], [-s - .05, iw, s + .05, s + .05], [-s - .05, -iw, -iw, iw], [iw, -iw, s + .05, iw]]) box("cap", tx + a, y + .55, tz + b, tx + c, y + .63, tz + d, { no: "y" });
    { const y0 = y + .05, h = .58, w = 2*iw; quad("pooltile", [tx - iw, y0, tz + iw], [0, 0, -w], [0, h, 0], { step: .3 }); quad("pooltile", [tx + iw, y0, tz - iw], [0, 0, w], [0, h, 0], { step: .3 }); quad("pooltile", [tx - iw, y0, tz - iw], [w, 0, 0], [0, h, 0], { step: .3 }); quad("pooltile", [tx + iw, y0, tz + iw], [-w, 0, 0], [0, h, 0], { step: .3 }); quad("pooltile", [tx - iw, y0, tz + iw], [w, 0, 0], [0, 0, -w], { step: .3 });
      box("pooltile", tx - iw, y0, tz - iw, tx + iw, y + .36, tz - iw + .42, { no: "y" }); box("pooltile", tx - iw, y0, tz - iw + .42, tx - iw + .42, y + .36, tz + iw, { no: "y" }); for (const [a, b] of [[-.5, .3], [.4, -.4], [.3, .5]]) light(tx + a, y + .15, tz + b, 1.2, [.45, 1, .95], { r: .05 }); }
    box("cap", tx + s, y, tz - .5, tx + s + .4, y + .28, tz + .5);   // a step up to the rim
    block(tx - s, tz - s, tx + s, tz + s, y - .5, y + .5);
    light(tx, y + .2, tz, 3, [.45, 1, .95], { r: .2 }); for (const x of [-39.6, -38.4]) at(x, y, -10, PI, () => { box("teak", -.36, .2, -.95, .36, .27, .95); soft("white", 0, .27, .28, .66, .1, 1.3, .04, { seg: 5 }); at(0, .3, -.55, 0, () => soft("white", 0, 0, 0, .66, .1, .8, .04, { seg: 5 }), -.9); blockAt(.8, 2, .6); });
    for (const [x, z] of [[X0 + .4, Z0 + .4], [X1 - .4, Z0 + .4], [X0 + .4, Z1 - .4], [X1 - .4, Z1 - .4]]) lantern(x, y + .45, z, 1, 5);
    // tower walls above the top floor's ceiling, stone band and a little cornice of timber
    box("timber", X0 - .4, y - .35, Z0 - .4, X1 + .4, y - .3, Z1 + .4, { no: "Y" }); });
  Z(X0 - .5, Z0 - .5, X1 + .5, Z1 + .5, TT - .2, 40, "out");

  // walking: the twin stairs, the spiral and the tower floors around the stair hole
  function stairY(x, z, y){ let best = null; const take = v => { if (v <= y + .55 && (best === null || v > best)) best = v; };
    { const dx = x - ST.c[0], dz = z - ST.c[1], r = Math.hypot(dx, dz), a = Math.atan2(Math.abs(dx), dz); if (r >= ST.r0 - .05 && r <= ST.r1 + .05 && a >= ST.a0 - .02 && a <= ST.a1 + .05) take(Math.min(UP, Math.max(0, UP*(a - ST.a0)/(ST.a1 - ST.a0))) + .04); }
    { const dx = x - SC[0], dz = z - SC[1], r = Math.hypot(dx, dz); if (r < SP.lift) take(LIFT.y + .02); if (r >= SP.lift && r <= SP.r1 + .12){ let a = Math.atan2(-dz, dx); if (a < 0) a += 2*PI; const u = a/(2*PI); for (let f = 0; f < 3; f++) take(UP*f + UP*u + .04); for (let f = 1; f <= 3; f++) if (u > .9 || u < .1) take(UP*f); } }
    if (x > SX[0] && x < SX[1] && z > SZ[0] && z < SZ[1]){ const r = Math.hypot(x - SC[0], z - SC[1]); if (r > SP.r1 + .1){ if (z > -8.9) for (let f = 0; f < 3; f++) take(UP*f); take(TT); } }
    return best; }

  // places, things to click, how to see each zone
  const rooms = [
    { name: "Front door", at: [-13, GY, 16], look: [-13, 2.6, 4] }, { name: "Entry", at: [-13, 0, 3.2], look: [-13, 1.8, -12] }, { name: "Great room", at: [-11.5, 0, -7], look: [-16, 1.4, -20] },
    { name: "Kitchen", at: [-2.9, 0, -4.5], look: [3.4, 1.1, -7.2] }, { name: "Dining room", at: [11, 0, -12], look: [2, 1, -18] }, { name: "Gallery", at: [-13, UP, -4.4], look: [-16, UP + .6, -20] },
    { name: "Bar lounge", at: [10.5, UP, -12], look: [2, UP + 1, -18] }, { name: "Library", at: [9, UP, 2], look: [0, UP + 1.2, -4] }, { name: "Tower stairs", at: [-27.6, 0, -2], look: [-33, 2.6, -4] },
    { name: "Tower top deck", at: [-28, TT, -6], look: [-37, TT + 1.6, -40] }, { name: "Roof deck", at: [-8, R2, -2], look: [-14, R2 + 1.5, -40] }, { name: "Pool", at: [9, 0, -22.5], look: [-7, .6, -60] }
  ];
  const secrets = [
    { id: "milk", label: "Take the shot of milk", dot: true, at: [.15, .98, -6.0], r: .14, act: "drink" },
    { id: "hearth", label: "Fire on / off", at: [-20.8, .9, -12.5], r: .6, act: "hearth" },
    { id: "tv", label: "TV on / off", at: [-20.8, 3.15, -12.5], r: .8, act: "tv" },
    { id: "tub", label: "Bubbles on / off", at: [-37, TT + .5, -13.4], r: .9, act: "bubbles" }
  ];
  const zinfo = { out: { probe: [-8, 1.8, -24], exp: 1.5 }, foyer: { probe: [-13, 2, 1], exp: .95 }, great: { probe: [-13, 1.8, -12], exp: 1.15 }, din: { probe: [4, 1.6, -14.5], exp: 1.15 }, hall: { probe: [9, 1.6, -6], exp: 1.3 },
    lib: { probe: [3, 1.6, 1], exp: 1.25 }, gal: { probe: [-13, UP + 1.6, -4.4], exp: 1.1 }, lounge: { probe: [4, UP + 1.6, -14], exp: 1.15 }, tw0: { probe: [-28, 1.6, -4], exp: 1.2 }, tw1: { probe: [-28, UP + 1.6, -4], exp: 1.2 }, tw2: { probe: [-28, R2 + 1.6, -4], exp: 1.2 } };
  for (const b of ["josh", "braeden", "ethan", "owen", "bridger", "jess"]){ const i = ["josh", "braeden", "ethan", "owen", "bridger", "jess"].indexOf(b), f = i >> 1, x = i % 2 ? -29 : -37; zinfo["br_" + b] = { probe: [x, UP*f + 1.6, -13], exp: 1.15 }; }
  zones.sort((a, b) => (a[2] - a[0])*(a[3] - a[1]) - (b[2] - b[0])*(b[3] - b[1])); const roomAt = (x, y, z) => { for (const q of zones) if (x >= q[0] && x <= q[2] && z >= q[1] && z <= q[3] && y >= q[4] && y < q[5]) return q[6]; return "out"; };
  return { lift: LIFT, doors: [{ hinge: [-15.15, 5], w: 2.15, h: 3.4, y: 0, open: 1, col: frontCol }, { hinge: [-10.85, 5], w: -2.15, h: 3.4, y: 0, open: -1, col: frontCol + 1 }], stairY, roomAt, zinfo, rooms, secrets, spawn: { x: -13, y: GY, z: 16, yaw: 0 }, pool: { x0: PX0, x1: PX1, z0: PZ0, z1: PZ1, y: -.2 }, tub: { x: -37, z: -13.4, r: 1, y: TT + .48 },
    fires: [{ p: [-20.75, .48, -12.5], w: 1.3, h: .6, zone: "great", id: "hearth", ry: PI/2 }, { p: [-20.3, R2 + .55, -12.5], w: 1.4, h: .55, zone: "out", id: "roof", ry: PI/2 }, { p: [10.2, .44, -29], w: 1.3, h: .32, zone: "out", id: "table" }],
    tv: { p: [-20.79, 3.15, -12.5], ry: PI/2, w: 2.16, h: 1.2, tilt: 0 },
    fly: { path: [[-70, 60, -190], [-58, 30, -95], [-56, 15, -30], [-40, 8, 20], [-20, 3.5, 25], [-13, 1.51, 16]], aim: [[-20, 10, -10], [-20, 7, -10], [-18, 5, -5], [-14, 3.5, 2], [-13, 2.6, 4], [-13, 2.46, 4]] },
    land, lake: LAKE, near: [-150, -170, 130, 130] };
}
