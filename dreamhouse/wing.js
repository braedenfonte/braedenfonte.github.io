/* The bedroom wing of The Compound: two floors west of the living room, three bedrooms on each, joined by an elevator.
   Every room gets the same tech (battlestation, wall TV with surround sound, floating bed with under-glow, motorized blinds,
   a walk-in closet behind a wall that rises into the ceiling, light scenes, one master remote).
   Called by buildHouse() in house.js. The moving parts (TV picture, blinds, closet wall, name plates) are made in app.js from H.wing.
   After any change run: node dreamhouse/src/bake.mjs 160 */
import { addBoyProps } from "./boys.js?v=20261216c";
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
  const { at, zone, quad, box, soft, cyl, tube, sheet, block, blockAt, light } = K, { UP, can, trimLine, LAMP } = H, PI = Math.PI;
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
          soft("white", 0, .36, 1.16, 1.7, .26, 2.1, .07, { seg: 7 }); soft("plush", 0, .5, 1.5, 1.78, .13, 1.4, .05, { t: pale, seg: 9, puff: .02 }); soft("plush", 0, .3, .08, 2.1, 1.05, .14, .05, { t: ac, seg: 6, puff: .02 });
          for (const s of [-.42, .42]) at(s, .72, .34, 0, () => soft("white", 0, 0, 0, .66, .4, .14, .07, { puff: .06, seg: 6 }), -.45);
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
        soft("rug", bx, 0, -D/2 - .4, 2.6, .02, 3, .01, { t: mix(B.c, .75) });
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
