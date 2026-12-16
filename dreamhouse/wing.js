/* The bedroom wing of The Compound: two floors west of the living room, three bedrooms on each, joined by an elevator.
   Every room gets the same tech (battlestation, wall TV with surround sound, floating bed with under-glow, motorized blinds,
   a walk-in closet behind a wall that rises into the ceiling, light scenes, one master remote).
   Called by buildHouse() in house.js. The moving parts (TV picture, blinds, closet wall, name plates) are made in app.js from H.wing.
   After any change run: node dreamhouse/src/bake.mjs 160 */
import { addBoyProps } from "./boys.js?v=20261215d";
export const WING = { x0: -36, x1: -12.15, z0: -14.4, cz0: -8.4, cz1: -6.3, ceil: 3, lift: -34.2 };
// who lives where: floor 0 = ground, 1 = up; slot 0 = west end, 2 = next to the house. c = room color
export const BOYS = [
  { id: "josh",    name: "Josh",    floor: 0, slot: 2, c: [1, .42, .1] },
  { id: "braeden", name: "Braeden", floor: 0, slot: 1, c: [.16, .34, .95] },
  { id: "ethan",   name: "Ethan",   floor: 0, slot: 0, c: [.9, .72, .28] },
  { id: "owen",    name: "Owen",    floor: 1, slot: 2, c: [.1, .72, .78] },
  { id: "bridger", name: "Bridger", floor: 1, slot: 1, c: [.95, .45, .12] },
  { id: "jess",    name: "Jess",    floor: 1, slot: 0, c: [.32, .72, .36] }
];
export function addWing(K, H){
  const { at, zone, quad, box, soft, cyl, tube, wall, block, blockAt, light } = K, { UP, fl, cl, can, win, trimLine, room, BR, LAMP } = H, PI = Math.PI;
  const { x0: X0, x1: X1, z0: Z0, cz0: C0, cz1: C1, ceil: CH, lift: LIFT } = WING, XS = [X0, -28.05, -20.1, X1], T = .3, t = .14;
  const mix = (c, k) => c.map(v => v*(1 - k) + k), out = [];

  /* ---------- hallways, elevator, outside walls without bedrooms ---------- */
  for (const f of [0, 1]){ const y = f*UP, y0 = f ? 3.15 : -.3, y1 = f ? 6.3 : 3.15, cz = "wc" + f, zA = C0 + .07, zB = C1 - .15, zc = (C0 + C1)/2;
    // south wall = the hallway's outside wall, windows along it
    const sw = [-31, -26, -21, -16].map(x => [x - .6, x + .6, y + .8, y + 2.6]);
    wall("x", C1, T, X0 - .15, X1, y0, y1, sw, BR, room(cz, "wall"));
    sw.forEach(h => win((h[0] + h[1])/2, y + .8, C1, 0, 1.2, 1.8, { zi: cz }));
    // west end (behind the elevator) and east end past the house
    wall("z", X0, T, Z0 - .15, C1 + .15, y0, y1, [], null, BR);
    wall("z", X1 - .15, T, Z0 - .15, C0 + .07, y0, y1, [], null, BR);
    // hallway floor, ceiling, lights, trim, glow along the ceiling edges
    fl(cz, "oak", LIFT, zA, X1, zB, y); cl(cz, "ceil", X0 + .15, zA, X1, zB, y + CH);
    zone(cz, () => { for (let x = -32.6; x < -12.5; x += 2.6) can(x, y + CH, zc, 2.2); trimLine("x", zB, -1, LIFT, X1, y, y + CH);
      quad("led", [LIFT, y + CH - .02, zA + .03], [X1 - LIFT, 0, 0], [0, 0, .04], { step: 9 }); quad("led", [X1, y + CH - .02, zB - .03], [LIFT - X1, 0, 0], [0, 0, -.04], { step: 9 });
      // elevator: steel cab at the west end with its doors open; the button panel is used from app.js
      fl(cz, "black", X0 + .15, zA, LIFT, zB, y); box("steel", X0 + .15, y, zA, LIFT, y + CH, zA + .04); box("steel", X0 + .15, y, zB - .04, LIFT, y + CH, zB); box("steel", X0 + .15, y, zA, X0 + .19, y + CH, zB);
      box("chrome", LIFT - .05, y, zA, LIFT + .05, y + 2.4, zA + .25); box("chrome", LIFT - .05, y, zB - .25, LIFT + .05, y + 2.4, zB); box("chrome", LIFT - .05, y + 2.4, zA, LIFT + .05, y + CH, zB);
      quad("glow", [X0 + .2, y + 2.38, zA + .1], [LIFT - X0 - .3, 0, 0], [0, 0, zB - zA - .2]); light(-35.1, y + 2.3, zc, 1.6, [.9, .95, 1], { down: true, r: .3 });
      box("black", X0 + .19, y + 1.05, zc - .14, X0 + .23, y + 1.55, zc + .14); quad("led", [X0 + .235, y + 1.1, zc + .1], [0, 0, -.2], [0, .4, 0]);
      tube("chrome", [[X0 + .3, y + .95, zA + .3], [X0 + .3, y + .95, zB - .3]], .02, 6); });
  }
  // floor between the stories, the living-room doorway (its hole is in house.js), flat roof with a low wall around it
  zone("wc0", () => { box("ceil", X0 + .15, CH, Z0 + .15, X1, UP - .002, C1 - .15, { no: "yY", step: 2 }); box("paint", -12.2, 0, -8.05, -12.15, 2.48, -7.95); box("paint", -12.2, 0, -6.75, -12.15, 2.48, -6.65); box("paint", -12.2, 2.35, -8.05, -12.15, 2.48, -6.65); });
  zone("out", () => { box("slate", X0 - .3, 6.3, Z0 - .3, X1 - .3, 6.5, C1 + .3, { step: 2 }); for (const [a, b, c, d] of [[X0 - .3, Z0 - .3, X1 - .3, Z0], [X0 - .3, C1, X1 - .3, C1 + .3], [X0 - .3, Z0, X0, C1]]) box("cap", a, 6.5, b, c, 6.85, d, { step: 2 }); });

  /* ---------- bedrooms (each built facing north: the door is on the hallway side) ---------- */
  for (const B of BOYS){ const xa = XS[B.slot] + (B.slot ? t/2 : .15), xb = XS[B.slot + 1] - (B.slot === 2 ? .3 : t/2), xc = (xa + xb)/2, hw = (xb - xa)/2, y = B.floor*UP, y0 = B.floor ? 3.15 : -.3, y1 = B.floor ? 6.3 : 3.15;
    const zd = C0 - .07, D = zd - (Z0 + .15), cx0 = hw - 1.9, bx = -.95, zn = "br_" + B.id, ac = mix(B.c, .45).map(v => v*.85), pale = mix(B.c, .2);
    const W = (lx, ly, lz) => [xc + lx, y + ly, zd + lz], wx = xc + bx;
    // outside wall with the big window over the bed
    wall("x", Z0, T, B.slot ? XS[B.slot] : X0 - .15, B.slot === 2 ? X1 - .3 : XS[B.slot + 1], y0, y1, [[wx - 1.1, wx + 1.1, y + 1.35, y + 2.75]], room(zn, "wall"), BR);
    win(wx, y + 1.35, Z0, PI, 2.2, 1.4, { nx: 3, ny: 2, zi: zn });
    // wall to the next room, the hallway wall with the door, the bare ends
    const next = BOYS.find(o => o.floor === B.floor && o.slot === B.slot + 1);
    if (next) wall("z", XS[B.slot + 1], t, Z0 + .15, C0 + .07, y, y + CH + .15, [], room("br_" + next.id, "wall"), room(zn, "wall"));
    if (B.slot === 0) zone(zn, () => quad("wall", [X0 + .15, y, zd], [0, 0, Z0 + .15 - zd], [0, CH, 0]));
    if (B.slot === 2) zone(zn, () => quad("brick", [X1 - .3, y, Z0 + .15], [0, 0, D], [0, CH, 0], { step: .6 }));
    const door = [xc + cx0 - 1.25, xc + cx0 - .2];
    wall("x", C0, t, xa - t/2, xb + (B.slot === 2 ? .3 : t/2), y, y + CH + .15, [[door[0], door[1], y, y + 2.3]], room("wc" + B.floor, "wall"), room(zn, "wall"));
    for (const [zz, s] of [[C0 + .07, 1], [zd, -1]]) zone(s > 0 ? "wc" + B.floor : zn, () => { const a = Math.min(zz, zz + s*.03), b = Math.max(zz, zz + s*.03); box("paint", door[0] - .08, y, a, door[0], y + 2.38, b); box("paint", door[1], y, a, door[1] + .08, y + 2.38, b); box("paint", door[0] - .08, y + 2.3, a, door[1] + .08, y + 2.38, b); });
    fl(zn, "oak", xa, Z0 + .15, xb, zd, y); cl(zn, "ceil", xa, Z0 + .15, xb, zd, y + CH);
    zone(zn, () => {
      // accent wall behind the bed, glow strip round the ceiling, baseboards, ceiling lights
      for (const [p, q, r0, r1] of [[-1.6, -1.1, 0, CH], [1.1, 1.6, 0, CH], [-1.1, 1.1, 0, 1.35], [-1.1, 1.1, 2.75, CH]]) quad("wall", W(bx + p, r0, -D + .005), [q - p, 0, 0], [0, r1 - r0, 0], { t: ac, step: .5 });
      for (const [a, b] of [[[-hw, -D], [cx0, -D]], [[cx0, -D], [cx0, 0]], [[cx0, 0], [-hw, 0]], [[-hw, 0], [-hw, -D]]]) quad("led", W(a[0], CH - .055, a[1]), [b[0] - a[0], 0, b[1] - a[1]], [0, .025, 0], { step: 9 });
      trimLine("x", zd, -1, xa, xb, y, y + CH, [[door[0] - .1, door[1] + .1]], false); trimLine("x", Z0 + .15, 1, xa, xb, y, y + CH, [], false);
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
          at(0, 0, 1.15, 0, () => blockAt(3.1, 2.3, .7)); });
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
        for (let lz = -D + .45, k = 0; lz < -.65; lz += .075, k++){ const c = [[.9, .9, .9], [.12, .12, .14], pale, [.5, .55, .62], [.6, .5, .4], [.25, .3, .45]][(k*7 + B.slot*3 + B.floor) % 6]; at(cX, 1.83, lz, 0, () => { box("white", -.24, -.75, -.012, .24, -.04, .012, { t: c }); tube("chrome", [[0, 0, 0], [0, .05, 0]], .004, 4); }); }
        for (let lz = -D + .25; lz < -.3; lz += .4) for (let k = 0; k < 3; k++) box("white", hw - .5, 2.14 + k*.07, lz - .15, hw - .1, 2.2 + k*.07, lz + .15, { t: mix(B.c, .3 + k*.2) });
        quad("mirror", [cx0 + .25, .1, -D + .02], [hw - cx0 - .9, 0, 0], [0, 2.4, 0], { step: 2 });
        // a little light so the room never goes fully dark
        light(bx, 1.2, -D + 1.2, .6, LAMP, { r: .3 });
        addBoyProps(K, B, { hw, D, bx, plant: H.plant, LAMP });
      });
    });
    // things app.js needs: where the moving parts and buttons go
    const tv = W(bx, 1.45, -.068), cl0 = W(cx0, 0, -D/2);
    out.push({ ...B, zone: zn, y, x0: xa, x1: xb, z0: Z0 + .15, z1: zd, door: [(door[0] + door[1])/2, y, C0 + .09],
      tv, blind: { x: wx, y: y + 1.35, z: Z0 + .17, w: 2.3, h: 1.45 }, closet: { x: cl0[0], z: cl0[2], y, len: D - .6, h: 2.75 },
      frame: { x: xc, z: zd, hw, D, bx, cx0 }, remote: W(bx + 1.25, .6, -D + .3), look: W(bx, 1, -D + 1.2), stand: W(bx + .6, 0, -1.2) });
  }
  // closet walls start closed; app.js switches these colliders off when they open
  for (const r of out){ r.closet.block = K.colliders.length; block(r.closet.x - .06, r.closet.z - r.closet.len/2, r.closet.x + .06, r.closet.z + r.closet.len/2, r.y, r.y + 2.7); }
  return out;
}
