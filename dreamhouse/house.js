/* The dream house: every wall, window and piece of furniture, in meters. x = right, y = up, z = toward the front yard.
   Modeled by eye from reference photos of a brick estate; the floor plan is our own. Runs in the browser and in node (see src/bake.mjs). */
import { makeKit } from "./kit.js?v=20261217u2";
import { addKitchen } from "./kitchen.js?v=20261217u2";
import { addLodge, nearSlide } from "./lodge.js?v=20261217u2";
import { addWing } from "./wing.js?v=20261217u2";
import { addGrounds, HOLES } from "./grounds.js?v=20261217u2";
import { addBackyard } from "./backyard.js?v=20261217u2";
import { addLower } from "./lowerlevel.js?v=20261217u2";
// material: a = average color for bounced light, occ 0 = casts no shadow (glass, leaves, glowing parts)
export const MATS = { kfloor: { a: [.058,.031,.021] }, kmarble: { a: [.74,.73,.72] }, koak: { a: [.62,.42,.22] }, kslate: { a: [.06,.062,.068] }, ktile: { a: [.8,.79,.77] }, ksnake: { a: [.22,.19,.16] }, kpaint: { a: [.86,.85,.83] }, kcream: { a: [.72,.67,.6] }, kwall: { a: [.66,.61,.54] }, kbead: { a: [.84,.83,.81] }, kglaze: { a: [.88,.88,.87] }, ksteel: { a: [.42,.42,.42] }, nickel: { a: [.5,.49,.47] }, kdark: { a: [.02,.02,.022] }, kglass: { a: [.01,.01,.01] }, kprops: { a: [.35,.22,.08] }, kleaf: { a: [.06,.14,.03] },  brick: { a: [.36,.19,.14] }, slate: { a: [.12,.13,.15] }, trimw: { a: [.8,.79,.75] }, paint: { a: [.8,.79,.76] }, wall: { a: [.62,.58,.53] }, ceil: { a: [.82,.81,.79] }, bead: { a: [.8,.79,.77] }, black: { a: [.03,.03,.035] },
  wood: { a: [.13,.07,.045] }, oak: { a: [.5,.34,.2] }, teak: { a: [.36,.27,.19] }, marble: { a: [.78,.77,.75] }, soap: { a: [.09,.1,.11] }, steel: { a: [.5,.5,.5] }, brass: { a: [.6,.45,.22] }, chrome: { a: [.7,.7,.7] },
  linen: { a: [.55,.5,.44] }, white: { a: [.82,.81,.79] }, pattern: { a: [.3,.27,.23] }, blue: { a: [.06,.1,.28] }, stripe: { a: [.12,.25,.45] }, leather: { a: [.35,.18,.09] }, croc: { a: [.1,.08,.07] }, rug: { a: [.62,.6,.56] }, hide: { a: [.5,.43,.36] }, curtain: { a: [.6,.55,.47] },
  court: { a: [.56,.36,.18] }, padblue: { a: [.02,.13,.42] }, padorange: { a: [.72,.16,.04] }, darkwood: { a: [.1,.05,.035] }, tile: { a: [.05,.16,.36] }, pooltile: { a: [.14,.4,.46] }, stone: { a: [.42,.42,.4] }, blue2: { a: [.4,.42,.43] }, cap: { a: [.5,.5,.47] }, asphalt: { a: [.1,.1,.105] }, grass: { a: [.07,.13,.035] }, soil: { a: [.06,.045,.03] }, bark: { a: [.12,.09,.07] }, plush: { a: [.45,.4,.33] }, carpet: { a: [.52,.48,.42] },
  leaf: { a: [.06,.13,.03], occ: 0 }, flower: { a: [.5,.1,.3], occ: 0 }, glass: { a: [0,0,0], occ: 0 }, clear: { a: [0,0,0], occ: 0 }, glow: { a: [1,1,1], occ: 0 }, curtglow: { a: [.8,.6,.35], occ: 0 }, screen: { a: [.01,.01,.012] }, art: { a: [.6,.58,.52] }, net: { a: [.8,.8,.8], occ: 0 }, stain: { a: [.15,.08,.04], occ: 0 }, mirror: { a: [.3,.3,.3] }, led: { a: [.6,.6,.6], occ: 0 },
  lstone: { a: [.33,.3,.26] }, sfloor: { a: [.36,.34,.31] }, timber: { a: [.34,.2,.11] }, metal: { a: [.05,.05,.055] }, ceilwood: { a: [.5,.34,.2] }, rock: { a: [.2,.19,.17] }, slide: { a: [.05,.32,.7] }, sand: { a: [.62,.55,.4] }, dirt: { a: [.24,.17,.1] } };
const WARM = [1, .74, .44], LAMP = [1, .66, .34], FIRE = [1, .42, .12], COOL = [1, .93, .82];
export const UP = 3.3;   // height of the second floor
export function buildHouse(props){
  const K = makeKit(MATS, props, "kitchen"), { at, zone, quad, box, cbox, soft, lathe, cyl, ball, tube, sheet, tri, wall, block, blockAt, post, floor, light, rnd, seed } = K, PI = Math.PI, g = (v, w = v, z = w) => [v, w, z];

  /* ---------- small parts ---------- */
  // window in a wall opening: w x h, glass, bars, outside trim, optional shutters, inside casing (room zone zi) and curtains
  function win(x, y, z, ry, w, h, { nx = 3, ny = 4, zi = null, shut = false, lit = false, drape = false, sill = true, lintel = true } = {}){ at(x, y, z, ry, () => {
      zone("out", () => { const f = .07; box("trimw", -w/2, 0, -.06, -w/2 + f, h, .06); box("trimw", w/2 - f, 0, -.06, w/2, h, .06); box("trimw", -w/2 + f, h - f, -.06, w/2 - f, h, .06); box("trimw", -w/2 + f, 0, -.06, w/2 - f, f, .06); box("trimw", -w/2 + f, h/2 - .03, -.04, w/2 - f, h/2 + .03, .05);
        for (let i = 1; i < nx; i++) cbox("trimw", -w/2 + w*i/nx, f, 0, .025, h - 2*f, .05); for (let j = 1; j < ny; j++) if (j*2 !== ny) cbox("trimw", 0, h*j/ny - .012, 0, w - 2*f, .025, .05);
        quad("glass", [-w/2, 0, .005], [w, 0, 0], [0, h, 0], { step: 9 });
        if (sill) box("cap", -w/2 - .08, -.1, .1, w/2 + .08, 0, .24); if (lintel){ box("cap", -w/2 - .14, h, .14, w/2 + .14, h + .24, .18); box("cap", -.09, h - .01, .15, .09, h + .3, .21); }
        if (shut) for (const s of [-1, 1]){ const a = s*(w/2 + .05), b = s*(w/2 + .5), l = Math.min(a, b), r = Math.max(a, b); box("black", l, 0, .15, r, h, .18); for (const q of [[.05, h*.48], [h*.54, h - .05]]) for (let v = q[0]; v < q[1]; v += .075) box("black", l + .05, v, .18, r - .05, v + .05, .2, { no: "xXzy" }); }
        if (lit) quad("curtglow", [-w/2, 0, -.12], [w, 0, 0], [0, h, 0], { step: 9, uv: [0, 0, 1, 1] }); });
      if (zi) zone(zi, () => { const q = -.15; box("paint", -w/2 - .12, -.06, q - .03, -w/2, h + .12, q); box("paint", w/2, -.06, q - .03, w/2 + .12, h + .12, q); box("paint", -w/2, h, q - .03, w/2, h + .12, q); box("paint", -w/2 - .16, -.1, q - .09, w/2 + .16, -.05, q);
        if (drape) for (const s of [-1, 1]) curtain(s*(w/2 + .16), -y + (drape.y || 0) + .02, q - .13, .5, (drape.h || 2.8) - .05); if (drape){ const yr = -y + (drape.y || 0) + (drape.h || 2.8); tube("brass", [[-w/2 - .55, yr, q - .13], [w/2 + .55, yr, q - .13]], .014, 6); } }); }); }
  function curtain(x, y, z, w, h, mat = "curtain"){ sheet(mat, 26, 5, (s, q) => [x + (s - .5)*w*(1 - .18*Math.sin(q*PI)), y + q*h, z + Math.sin(s*PI*10)*.035*(1.15 - .3*q)], { both: true, uv: (s, q) => [s*w*1.6, q*h] }); }
  // closed paneled door filling an opening
  function door(x, y, z, ry, w, h, mat = "paint", o = {}){ at(x, y, z, ry, () => { box(mat, -w/2, 0, -.025, w/2, h, .025); for (const s of [-1, 1]) for (const [a, b] of [[.12, .42], [.46, .93]]) for (const k of w > 1.1 ? [-1, 1] : [0]){ const cw = w > 1.1 ? w/2 - .2 : w - .28, cx = k*w/4, f = s*.025; box(mat, cx - cw/2, a*h, Math.min(f, f + s*.015), cx + cw/2, b*h, Math.max(f, f + s*.015)); }
      for (const s of [-1, 1]) ball("brass", (o.hand || 1)*(w/2 - .09), 1, s*.07, .035, 10); blockAt(w, .12, h); }); }
  const casing = (x, y, z, ry, w, h, t = .1) => at(x, y, z, ry, () => { for (const s of [-1, 1]){ const a = s*(t), b = s*(t + .03), l = Math.min(a, b), r = Math.max(a, b); box("paint", -w/2 - .13, 0, l, -w/2, h + .13, r); box("paint", w/2, 0, l, w/2 + .13, h + .13, r); box("paint", -w/2, h, l, w/2, h + .13, r); box("paint", -w/2 - .16, h + .13, Math.min(l, l + s*.02), w/2 + .16, h + .18, Math.max(r, r + s*.03)); } });
  function french(x, y, z, ry, w, h, { open = 0, zi = "out" } = {}){ at(x, y, z, ry, () => { for (const s of [-1, 1]) at(s*w/2, 0, 0, s*open, () => zone(zi, () => { const l = -s*w/2, a = Math.min(0, l), b = Math.max(0, l), f = .1; box("trimw", a, 0, -.025, a + f, h, .025); box("trimw", b - f, 0, -.025, b, h, .025); box("trimw", a + f, h - f, -.025, b - f, h, .025); box("trimw", a + f, 0, -.025, b - f, .25, .025);
        cbox("trimw", (a + b)/2, .25, 0, .022, h - .35, .03); for (let j = 1; j < 5; j++) box("trimw", a + f, .25 + (h - .35)*j/5 - .011, -.015, b - f, .25 + (h - .35)*j/5 + .011, .015); quad("glass", [a + f, .25, 0], [b - a - 2*f, 0, 0], [0, h - .35, 0], { step: 9 }); for (const q of [-1, 1]) ball("brass", l + s*.05, 1, q*.06, .028, 8); })); }); }
  // baseboard and crown molding along one wall line, skipping openings. n = direction into the room
  function trimLine(axis, c, n, a0, a1, y0, y1, gaps = [], crown = true){ let segs = [[a0, a1]]; gaps.forEach(([p, q]) => { segs = segs.flatMap(([a, b]) => q <= a || p >= b ? [[a, b]] : [[a, p], [q, b]].filter(s => s[1] - s[0] > .02)); });
    const put = (a, b, ya, yb, d) => axis === "x" ? box("paint", a, ya, Math.min(c, c + n*d), b, yb, Math.max(c, c + n*d), { step: .9 }) : box("paint", Math.min(c, c + n*d), ya, a, Math.max(c, c + n*d), yb, b, { step: .9 });
    segs.forEach(([a, b]) => { put(a, b, y0, y0 + .16, .02); put(a, b, y0, y0 + .03, .035); }); if (crown){ put(a0, a1, y1 - .07, y1, .13); put(a0, a1, y1 - .12, y1 - .07, .08); put(a0, a1, y1 - .17, y1 - .12, .035); } }
  const can = (x, y, z, I = 5) => { lathe("glow", x, y - .006, z, [[1e-4, 0], [.065, 0]], 12); lathe("paint", x, y - .012, z, [[.066, .004], [.1, 0], [.105, .012]], 14); light(x, y - .03, z, I, WARM, { down: true, r: .07 }); };
  function plant(x, y, z, h, s){ lathe("cap", x, y, z, [[.001, 0], [.16*s, 0], [.22*s, .2*s], [.24*s, .42*s], [.21*s, .42*s], [.2*s, .36*s], [.001, .36*s]], 16); for (let k = 0; k < 6; k++){ const a = k*1.1, l = h*(.6 + rnd()*.4); tube("bark", [[x, y + .3*s, z], [x + Math.cos(a)*.06, y + l*.5, z + Math.sin(a)*.06], [x + Math.cos(a)*.22, y + l, z + Math.sin(a)*.22]], .012, 5); cards(x + Math.cos(a)*.2, y + l*.85, z + Math.sin(a)*.2, .3, 12, .24, [1.1, 1.2, 1]); } }
  // loose leaf cards filling a ball: trees, hedges, flowers
  function cards(x, y, z, r, n, sz, t = [1, 1, 1], mat = "leaf", sy = 1){ for (let i = 0; i < n; i++){ const a = rnd()*6.283, c = rnd()*2 - 1, q = Math.pow(rnd(), .4)*r, s = Math.sqrt(1 - c*c), p = [x + Math.cos(a)*s*q, y + c*q*sy, z + Math.sin(a)*s*q], az = rnd()*6.283, tl = (rnd() - .5)*1.9, k = sz*(.7 + rnd()*.6), v = .75 + rnd()*.5;
      at(p[0], p[1], p[2], az, () => quad(mat, [-k/2, -k/2, 0], [k, 0, 0], [0, k, 0], { step: 9, t: [t[0]*v, t[1]*v, t[2]*v], uv: [0, 0, 1, 1] }), tl); } }
  function bouquet(x, y, z, s, t, n = 9){ for (let i = 0; i < n; i++){ const a = i*2.4, r = Math.sqrt(i/n)*.13*s; ball("flower", x + Math.cos(a)*r, y + .05*s - r*.4, z + Math.sin(a)*r, .045*s, 8, { t }); } cards(x, y - .05*s, z, .12*s, 8, .12*s); }
  const bush = (x, z, r, t = [1, 1, 1], sy = .85, y = -.15) => { ball("leaf", x, y + r*sy*.8, z, r*.82, 10, { sy, t: t.map(v => v*.45) }); cards(x, y + r*sy*.85, z, r, Math.round(70*r*r + 40), .3, t, "leaf", sy); block(x - r*.7, z - r*.7, x + r*.7, z + r*.7, -1, 1.5); };
  function tree(x, z, h, t = [1, 1, 1], n = 120){ const r = h*.3, l = (rnd() - .5)*.8; tube("bark", [[x, -.3, z], [x + l*.3, h*.25, z], [x + l, h*.6, z + l*.4]], h*.018 + .05, 8); for (let k = 0; k < 4; k++){ const a = k*1.57 + rnd(); tube("bark", [[x + l*.4, h*(.32 + k*.06), z], [x + Math.cos(a)*r*.6, h*.62, z + Math.sin(a)*r*.6]], h*.008 + .02, 5); }
    for (let k = 0; k < 7; k++){ const a = k*.9 + rnd(), q = k ? r*.62 : 0; cards(x + l + Math.cos(a)*q, h*(.58 + (k % 3)*.13), z + Math.sin(a)*q, r*.62, Math.round(n/7), h*.1 + .3, t); } block(x - .3, z - .3, x + .3, z + .3, -1, 3); }
  const clearOf = (x, z) => { const t = Math.max(0, Math.min(1, ((x + 58)*-12 + (z - 62)*-76)/(144 + 5776))), dx = x + 58 + 12*t, dz = z - 62 + 76*t; return Math.hypot(dx, dz) < 13 || nearSlide(x, z, 7) || (x > -46 && x < -18 && z > 60 && z < 125) || (x > 36 && x < 68 && z > -32 && z < 40); };
  const pine = (x, z, h, y = 0) => clearOf(x, z) ? null : pine1(x, z, h, y), pine1 = (x, z, h, y = 0) => { tube("bark", [[x, y - .3, z], [x, y + h*.95, z]], h*.012 + .05, 6); for (let k = 0; k < 9; k++){ const q = k/9, r = h*.2*(1 - q) + .3; cards(x, y + h*(.18 + q*.78), z, r, 16, r*.7, [.5, .62, .6], "leaf", .45); } block(x - .3, z - .3, x + .3, z + .3, y - 1, y + 3); };
  const lantern = (x, y, z, s = 1, I = 5) => { cbox("black", x, y, z, .2*s, .03*s, .2*s); cbox("glow", x, y + .06*s, z, .07*s, .2*s, .07*s); for (const a of [-1, 1]) for (const b of [-1, 1]) cbox("black", x + a*.085*s, y + .03*s, z + b*.085*s, .015*s, .3*s, .015*s); lathe("black", x, y + .33*s, z, [[.15*s, 0], [.03*s, .13*s], [.001, .2*s]], 4); light(x, y + .17*s, z, I, LAMP, { r: .06 }); };


  /* ---------- the lodge (lodge.js) around the kitchen (kitchen.js) ---------- */
  const fl = (z, m, x0, z0, x1, z1, y, o) => { zone(z, () => quad(m, [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { step: .35, ...o })); floor(x0, z0, x1, z1, y); }, cl = (z, m, x0, z0, x1, z1, y) => zone(z, () => quad(m, [x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], { step: .5 }));
  function pic(x, y, z, ry, w, h, k, mat = "black"){ at(x, y, z, ry, () => { box(mat, -w/2, -h/2, 0, w/2, h/2, .03); quad("art", [-w/2 + .03, -h/2 + .03, .032], [w - .06, 0, 0], [0, h - .06, 0], { step: 9, uv: [(k % 4)/4 + .005, .005 + (k > 3 ? .5 : 0), (k % 4 + 1)/4 - .005, .495 + (k > 3 ? .5 : 0)] }); }); }
  function sconce(x, y, z, ry, I = 2){ at(x, y, z, ry, () => { box("brass", -.05, -.12, 0, .05, .1, .02); tube("brass", [[0, -.06, .02], [0, -.08, .09], [0, 0, .1]], .009, 5); lathe("glow", 0, 0, .1, [[.065, 0], [.045, .15]], 12); light(0, .08, .13, I, LAMP, { r: .06 }); }); }
  function tableLamp(x, y, z, s = 1, I = 3){ lathe("cap", x, y, z, [[.001, 0], [.07*s, 0], [.08*s, .03*s], [.05*s, .07*s], [.085*s, .18*s], [.05*s, .3*s], [.015*s, .34*s], [.012*s, .42*s]], 16); lathe("glow", x, y + .38*s, z, [[.17*s, 0], [.12*s, .22*s]], 20, { t: [.5, .42, .3] }); light(x, y + .48*s, z, I, LAMP, { r: .08 }); }
  const room = (z, m = "wall", t) => [z, m, t];
  fl("kitchen", "kfloor", -3.9, -8.85, 5.9, -3.1, 0, { swap: true }); cl("kitchen", "kbead", -3.9, -8.85, 5.9, -3.1, 3);
  addKitchen(K);
  const L = addLodge(K, { HOLES, UP, fl, cl, can, plant, pine, cards, lantern, sconce, tableLamp, pic, LAMP, WARM });
  const W = addWing(K, { UP, can, trimLine, plant, LAMP, tableLamp }, { xs: [-41, -33, -25], z0: -16.85, zd: -9, zh: -8.8 }), ow = W.find(r => r.id === "owen").stain;
  const GR = addGrounds(K, { can, plant, cards, lantern, pine, land: L.land, WARM });
  const BY = addBackyard(K, { lantern, pine, land: L.land, TT: 9.9 });
  const LL = addLower(K, { can, WARM });
  K.finishCaps();
  const rooms = [...L.rooms.slice(0, 9), ...W.map(r => ({ name: r.name + "'s room", at: r.stand, look: r.look })), ...L.rooms.slice(9), ...GR.rooms, ...BY.rooms, ...LL.rooms];
  const secrets = [...L.secrets, { id: "stain", label: "Look at the stain", dot: true, at: ow, r: .28, from: [ow[0] + .9, ow[1] + .85, ow[2] + 1], say: "We don't talk about it." }, { id: "ball", label: "Shoot the ball", dot: true, at: GR.ball, r: .35, act: "shoot" }];
  const stairY = (x, z, y) => { let v = null; for (const f of [LL.stairY, L.stairY, GR.stairY]){ const a = f(x, z, y); if (a !== null && a !== undefined && (v === null || a > v)) v = a; } return v; };
  const roomAt = (x, y, z) => { for (const q of [...LL.zones, ...GR.zones]) if (x >= q[0] && x <= q[2] && z >= q[1] && z <= q[3] && y >= q[4] && y < q[5]) return q[6]; return L.roomAt(x, y, z); };
  const zinfo = { ...L.zinfo, ...GR.zinfo, ...LL.zinfo }, EXPO = { great: 1.7, lib: 1.8, foyer: 1.05, court: .55, hall: 1.4, tw0: 1.9, tw1: 2.1, tw2: 2.6, br_bridger: 1.8, br_jess: 1.8, glounge: 2, game: 1.5, gsim: 1.4, gym: 1.4, tun: 1.8, thr: 1.5, bar: .9 };
  for (const k in EXPO) if (zinfo[k]) zinfo[k] = { ...zinfo[k], exp: EXPO[k] };
  return { ...L, rooms, secrets, roomAt, stairY, sliders: LL.sliders, golfsim: LL.golfsim, zinfo, hoop: GR.hoop, ball: GR.ball, court: GR.court, garage: GR.garage, kart: BY.kart, golf: BY.golf, range: BY.range, slide: BY.slide, holes: HOLES, wing: W, levels: null, groups: [...K.groups.values()], charts: K.charts, lights: K.lights, colliders: K.colliders, floors: K.floors };
}
