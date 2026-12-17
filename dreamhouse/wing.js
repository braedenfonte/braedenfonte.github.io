/* The bedroom wing of The Compound: two floors west of the living room, three bedrooms on each, joined by an elevator.
   Every room gets the same tech (battlestation, wall TV with surround sound, floating bed with under-glow, motorized blinds,
   a walk-in closet behind a wall that rises into the ceiling, light scenes, one master remote).
   Called by buildHouse() in house.js. The moving parts (TV picture, blinds, closet wall, name plates) are made in app.js from H.wing.
   After any change run: node dreamhouse/src/bake.mjs 160 */
import { addBoyProps } from "./boys.js?v=20261217u2";
export const WING = { ceil: 3 };
// who lives where in the tower: floor 0 = ground, 1, 2; slot 0 = west room, 1 = east room. c = room color
export const BOYS = [
  { id: "josh",    name: "Josh",    floor: 0, slot: 0, c: [1, .42, .1] },
  { id: "braeden", name: "Braeden", floor: 0, slot: 1, c: [.16, .34, .95] },
  { id: "ethan",   name: "Ethan",   floor: 1, slot: 0, c: [.9, .72, .28] },
  { id: "owen",    name: "Owen",    floor: 1, slot: 1, c: [.1, .72, .78] },
  { id: "bridger", name: "Bridger", floor: 2, slot: 0, c: [.95, .45, .12] },
  { id: "jess",    name: "Jess",    floor: 2, slot: 1, c: [.32, .72, .36] }
];
// T = the tower: { xs: [west, party wall, east], z0: lake glass, zd: door wall (room side), zh: door wall (stair side) }; its walls, floors and glass are made in lodge.js
export function addWing(K, H, TW){
  const { at, zone, quad, box, soft, cyl, tube, sheet, block, blockAt, light } = K, { UP, can, trimLine, LAMP, tableLamp } = H, PI = Math.PI;
  const CH = WING.ceil, mix = (c, k) => c.map(v => v*(1 - k) + k), out = [];
  /* ---------- bedrooms (each built facing north: the door is on the hallway side) ---------- */
  for (const B of BOYS){ const xa = TW.xs[B.slot] + (B.slot ? .1 : .15), xb = TW.xs[B.slot + 1] - (B.slot ? .15 : .1), xc = (xa + xb)/2, hw = (xb - xa)/2, y = B.floor*UP;
    const zd = TW.zd, Z0 = TW.z0 - .15, D = zd - TW.z0, cx0 = hw - 1.9, bx = -.95, zn = "br_" + B.id, ac = mix(B.c, .45).map(v => v*.85), pale = mix(B.c, .2), hall = "tw" + B.floor;
    const W = (lx, ly, lz) => [xc + lx, y + ly, zd + lz], wx = xc + bx;
    const door = [xc + cx0 - 1.25, xc + cx0 - .2];
    for (const [zz, s] of [[TW.zh, 1], [zd, -1]]) zone(s > 0 ? hall : zn, () => { const a = Math.min(zz, zz + s*.03), b = Math.max(zz, zz + s*.03); box("paint", door[0] - .08, y, a, door[0], y + 2.38, b); box("paint", door[1], y, a, door[1] + .08, y + 2.38, b); box("paint", door[0] - .08, y + 2.3, a, door[1] + .08, y + 2.38, b); });
    zone(zn, () => {
      // accent wall behind the bed, glow strip round the ceiling, baseboards, ceiling lights
      for (const [p, q, r0, r1] of [[-1.6, -1.1, 0, CH], [1.1, 1.6, 0, CH], [-1.1, 1.1, 0, 1.35], [-1.1, 1.1, 2.75, CH]]) quad("wall", W(bx + p, r0, -D + .005), [q - p, 0, 0], [0, r1 - r0, 0], { t: ac, step: .5 });
      for (const [a, b] of [[[-hw, -D], [cx0, -D]], [[cx0, -D], [cx0, 0]], [[cx0, 0], [-hw, 0]], [[-hw, 0], [-hw, -D]]]) quad("led", W(a[0], CH - .055, a[1]), [b[0] - a[0], 0, b[1] - a[1]], [0, .025, 0], { step: 9 });
      trimLine("x", zd, -1, xa, xb, y, y + CH, [[door[0] - .1, door[1] + .1]], false);
      for (const lx of [bx - 1.3, bx + 1.3]) for (const lz of [-1.3, -D + 1.6]){ const p = W(lx, 0, lz); can(p[0], y + CH, p[2], 2.4); }
      for (const lz of [-1.2, -D + 1.3]){ const p = W(hw - 1, 0, lz); can(p[0], y + CH, p[2], 1.8); }
      at(xc, y, zd, 0, () => {
        // floating bed: dark platform on a glowing pedestal, upholstered headboard
        at(bx, 0, -D, 0, () => { box("darkwood", -.95, .16, .05, .95, .36, 2.25); box("black", -.5, 0, .4, .5, .16, 1.9);
          quad("led", [-.5, .02, 1.901], [1, 0, 0], [0, .12, 0]); quad("led", [.5, .02, .399], [-1, 0, 0], [0, .12, 0]); quad("led", [.501, .02, 1.9], [0, 0, -1.5], [0, .12, 0]); quad("led", [-.501, .02, .4], [0, 0, 1.5], [0, .12, 0]);
          /* mattress, a duvet that drapes over the sides and foot with its top folded back, a channel-tufted headboard, layered pillows and a knit throw */
          soft("white", 0, .36, 1.16, 1.72, .24, 2.12, .06, { seg: 7 });
          soft("white", 0, .58, 1.52, 1.86, .1, 1.5, .045, { t: pale, seg: 9, puff: .012 }); for (const s of [-1, 1]) soft("white", s*.915, .3, 1.52, .045, .34, 1.5, .02, { t: pale }); soft("white", 0, .3, 2.255, 1.86, .34, .045, .02, { t: pale });
          soft("white", 0, .6, .84, 1.84, .07, .26, .03, { seg: 6 });
          for (let k = 0; k < 8; k++) soft("plush", -.95 + .119 + k*.2375, .3, .1, .225, 1.02, .14, .06, { t: ac, seg: 6, puff: .015 }); box("darkwood", -1.0, .28, .02, 1.0, .31, .19);
          for (const s of [-.45, .45]) at(s, .64, .22, 0, () => soft("plush", 0, 0, 0, .62, .6, .15, .08, { t: mix(ac, .25), puff: .04, seg: 6 }), -.18);
          for (const s of [-.42, .42]) at(s, .66, .4, 0, () => soft("white", 0, 0, 0, .66, .42, .15, .08, { puff: .06, seg: 6 }), -.45);
          at(0, .66, .56, 0, () => soft("linen", 0, 0, 0, .56, .26, .13, .06, { t: B.c.map(v => .35 + v*.6), puff: .04, seg: 6 }), -.35);
          soft("linen", 0, .66, 1.98, 1.9, .035, .42, .015, { t: ac.map(v => v*.9), seg: 6 }); soft("linen", 0, .36, 2.27, 1.9, .3, .035, .015, { t: ac.map(v => v*.9) });
          /* reading lamps on the nightstands */
          for (const s of [-1, 1]) tableLamp(s*1.4, .58, .2, .8, 1.2);
          /* floor-length linen drapes on a black rod, either side of the lake window (the rear speakers sit behind them) */
          tube("black", [[-2.05, CH - .1, .24], [2.05, CH - .1, .24]], .014, 6); for (const s of [-1, 1]) cyl("black", s*2.07, CH - .12, .24, .025, .04, 10);
          for (const s of [-1, 1]) sheet("linen", 28, 2, (u, q) => [s*(1.58 + u*.42), .03 + q*(CH - .17), .22 + Math.sin(u*PI*6)*.035], { both: true, t: [.93, .9, .85], uv: (u, q) => [u*2, q*6] });
          // floating nightstands; the master remote sits on the right one
          for (const s of [-1, 1]){ box("darkwood", s*1.3 - .25, .5, .05, s*1.3 + .25, .58, .45); quad("led", [s*1.3 - .22, .495, .08], [.44, 0, 0], [0, 0, .34], { step: 9 }); }
          soft("black", 1.25, .58, .3, .06, .022, .18, .01); quad("led", [1.235, .603, .3], [.03, 0, 0], [0, 0, -.05]);
          at(0, 0, 1.15, 0, () => blockAt(3.1, 2.3, .7));
          if (B.id === "owen") sheet("stain", 6, 6, (s, q) => [.02 + s*.46, .63 + Math.sin(s*PI)*Math.sin(q*PI)*.006, .46 + q*.34], { uv: (s, q) => [s, q], flip: true }); });
        // rear speakers either side of the window, towers either side of the TV
        for (const s of [-1, 1]){ box("black", bx + s*1.75 - .1, 1.75, -D, bx + s*1.75 + .1, 2.15, -D + .14); cyl("steel", bx + s*1.75, 1.85, -D + .141, .06, .005, 12);
          at(bx + s*1.15, 0, -.3, 0, () => { box("black", -.13, 0, -.15, .13, 1.12, .15); for (const h of [.35, .7, .95]) quad("steel", [.06, h - .06, -.152], [-.12, 0, 0], [0, .12, 0]); blockAt(.3, .3, 1.1); }); }
        // wall TV (its picture is in app.js), soundbar, floating console
        box("black", bx - .78, 1.0, -.06, bx + .78, 1.9, -.005); quad("screen", [bx + .75, 1.03, -.062], [-1.5, 0, 0], [0, .84, 0]); box("black", bx - .55, .82, -.13, bx + .55, .9, -.005); box("darkwood", bx - .95, .25, -.42, bx + .95, .5, -.005); quad("led", [bx - .92, .245, -.4], [1.84, 0, 0], [0, 0, .38], { step: 9 });
        // battlestation against the west wall: desk, three monitors, keyboard, tower, gaming chair
        at(-hw + .4, 0, -1.7, -PI/2, () => { box("black", -.95, .72, -.4, .95, .76, .4); for (const s of [-1, 1]) box("black", s*.9 - .04, 0, -.35, s*.9 + .04, .72, .35); quad("led", [-.92, .715, -.38], [1.84, 0, 0], [0, 0, .02]);
          for (const [x, ry] of [[-.62, -.45], [0, 0], [.62, .45]]) at(x, .76, .15, ry, () => { box("black", -.3, .22, 0, .3, .58, .03); quad("glow", [.28, .24, -.002], [-.56, 0, 0], [0, .32, 0], { t: [.08, .12, .2] }); box("black", -.02, 0, .03, .02, .25, .07); box("black", -.12, 0, -.02, .12, .01, .12); });
          box("black", -.22, .76, -.22, .22, .78, -.06); box("black", .42, .76, -.24, .62, .77, -.08); box("black", .62, 0, -.25, .84, .5, .25); quad("led", [.841, .05, .2], [0, 0, -.4], [0, .4, 0]);
          at(0, 0, -.75, 0, () => { soft("black", 0, .45, 0, .55, .12, .55, .05); soft("black", 0, .55, -.28, .52, .75, .1, .05); quad("led", [.2, 1.18, -.335], [-.4, 0, 0], [0, .025, 0]); cyl("chrome", 0, .08, 0, .03, .37, 8); for (let k = 0; k < 5; k++){ const a = k/5*2*PI; tube("black", [[0, .1, 0], [Math.cos(a)*.3, .06, Math.sin(a)*.3]], .02, 5); } });
          blockAt(1.9, .8, 1); });
        soft("plush", bx, 0, -D/2 - .4, 2.6, .018, 3, .008, { t: mix(B.c, .62).map(v => v*.95) }); for (const [x0, z0, x1, z1] of [[-1.3, -1.5, 1.3, -1.42], [-1.3, 1.42, 1.3, 1.5], [-1.3, -1.42, -1.22, 1.42], [1.22, -1.42, 1.3, 1.42]]) box("linen", bx + x0, 0, -D/2 - .4 + z0, bx + x1, .02, -D/2 - .4 + z1, { t: ac.map(v => v*.7) });   /* wool rug with a bound edge */
        // closet: the fixed frame around the wall that rises (app.js); inside: hanging rail, shelves, drawers, mirror
        box("paint", cx0 - .06, 0, -D, cx0 + .06, CH, -D + .3); box("paint", cx0 - .06, 0, -.3, cx0 + .06, CH, 0); box("paint", cx0 - .06, 2.75, -D + .3, cx0 + .06, CH, -.3);
        const cX = hw - .35; tube("chrome", [[cX, 1.85, -D + .35], [cX, 1.85, -.55]], .015, 6); box("oak", hw - .55, 2.1, -D, hw, 2.14, -.05); box("oak", hw - .55, 0, -D, hw, .45, -.05); quad("led", [hw - .56, 2.09, -.1], [0, 0, -D + .2], [.5, 0, 0], { step: 9 });
        for (let lz = -D + .45, k = 0; lz < -.65; lz += .075, k++){ const c = [[.9, .9, .9], [.12, .12, .14], pale, [.5, .55, .62], [.6, .5, .4], [.25, .3, .45]][(k*7 + B.slot*3 + B.floor*2) % 6]; at(cX, 1.83, lz, 0, () => { box("white", -.24, -.75, -.012, .24, -.04, .012, { t: c }); tube("chrome", [[0, 0, 0], [0, .05, 0]], .004, 4); }); }
        for (let lz = -D + .25; lz < -.3; lz += .4) for (let k = 0; k < 3; k++) box("white", hw - .5, 2.14 + k*.07, lz - .15, hw - .1, 2.2 + k*.07, lz + .15, { t: mix(B.c, .3 + k*.2) });
        quad("mirror", [cx0 + .25, .1, -D + .02], [hw - cx0 - .9, 0, 0], [0, 2.4, 0], { step: 2 });
        // a little light so the room never goes fully dark
        light(bx, 1.2, -D + 1.2, .6, LAMP, { r: .3 });
        addBoyProps(K, B, { hw, D, bx, plant: H.plant, LAMP });
      });
    });
    // things app.js needs: where the moving parts and buttons go
    const tv = W(bx, 1.45, -.068), cl0 = W(cx0, 0, -D/2);
    out.push({ ...B, zone: zn, y, x0: xa, x1: xb, z0: Z0 + .15, z1: zd, door: [(door[0] + door[1])/2, y, TW.zh + .02], doorX: door,
      tv, blind: { x: wx, y: y + 1.35, z: Z0 + .17, w: 2.3, h: 1.45 }, closet: { x: cl0[0], z: cl0[2], y, len: D - .6, h: 2.75 },
      frame: { x: xc, z: zd, hw, D, bx, cx0 }, remote: W(bx + 1.25, .6, -D + .3), look: W(bx, 1, -D + 1.2), stand: W(bx + .6, 0, -1.2), stain: W(bx + .25, .64, -D + .63) });
  }
  // closet walls start closed; app.js switches these colliders off when they open
  for (const r of out){ r.closet.block = K.colliders.length; block(r.closet.x - .06, r.closet.z - r.closet.len/2, r.closet.x + .06, r.closet.z + r.closet.len/2, r.y, r.y + 2.7); }
  return out;
}
