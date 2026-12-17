/* The Compound's back yard toys: the go-kart track east of the court, the par-3 hole on the west lawn, the outdoor range to the north-west,
   and the tower-top slide (a trap-door drop, a swoop out over the cliff and a helix back into the pool). Rides run in sportsapp.js. */
export function addBackyard(K, h){
  const { at, zone, quad, box, cbox, soft, lathe, cyl, ball, tube, sheet, block, blockAt, post, floor, light, rnd, seed } = K, PI = Math.PI;
  const { lantern, pine, land, TT } = h, GY = -.15, COOL = [.85, .93, 1];
  const crs = (P, closed) => { const n = P.length, g = i => P[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]; return u => { const f = u*(closed ? n : n - 1), i = Math.min(Math.floor(f), closed ? n - 1 : n - 2), t = f - i, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    return [0, 1, 2].map(k => .5*((2*b[k]) + (-a[k] + c[k])*t + (2*a[k] - 5*b[k] + 4*c[k] - d[k])*t*t + (-a[k] + 3*b[k] - 3*c[k] + d[k])*t*t*t)); }; };
  const along = (f, u, e = 1e-3) => { const a = f(Math.max(0, u - e)), b = f(Math.min(1, u + e)), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return d.map(v => v/l); };

  /* ---------- go-kart track: a closed loop with a hairpin and an S, curbs, tyre walls and a start gantry ---------- */
  const KP = [[46, -24], [60, -26], [64, -16], [58, -8], [50, -4], [50, 6], [62, 10], [64, 24], [58, 34], [46, 34], [42, 24], [47, 16], [42, 8], [42, -14]].map(([x, z]) => [x, land(x, z) + .06, z]), kf = crs(KP, true), KW = 3.4;
  const side = (u, o) => { const p = kf(u), t = along(kf, u), x = p[0] - t[2]*o, z = p[2] + t[0]*o; return [x, Math.max(land(x, z), p[1] - .08) + .06, z]; };
  zone("out", () => { sheet("asphalt", 260, 2, (s, q) => side(s, (q - .5)*KW*2), { flip: true, uv: (s, q, p) => [p[0]*.5, -p[2]*.5] });
    for (const sg of [-1, 1]) sheet("led", 260, 1, (s, q) => { const p = side(s, sg*(KW + q*.5)); p[1] += .03; return p; }, { both: true, uv: (s, q) => [s*120, q], t: [1, .15, .1] });
    for (let i = 0; i < 260; i += 2) for (const sg of [-1, 1]) sheet("white", 1, 1, (s, q) => { const p = side((i + s)/260, sg*(KW + q*.5)); p[1] += .045; return p; }, { both: true });
    // tyre stacks on the outside of the fast corners
    for (const u of [.09, .14, .5, .57, .64, .76, .82]) for (let j = -3; j <= 3; j++){ const p = side(u + j*.004, (along(kf, u)[0] > 0 ? 1 : -1)*(KW + 1.4)); for (let k = 0; k < 3; k++) lathe("black", p[0], p[1] - .06 + k*.24, p[2], [[.3, 0], [.32, .12], [.3, .24], [.15, .24], [.15, 0]], 14); }
    // start gantry with lights, and the start/finish checkers
    const s0 = side(0, 0), tn = along(kf, 0); for (const sg of [-1, 1]) cbox("metal", s0[0] - tn[2]*sg*(KW + .5), GY, s0[2] + tn[0]*sg*(KW + .5), .2, 3.6, .2);
    at(s0[0], GY + 3.5, s0[2], Math.atan2(-tn[2], tn[0]) , () => { box("metal", -.15, 0, -KW - .6, .15, .45, KW + .6); for (let i = 0; i < 5; i++) { cyl("black", .16, .22, -1.6 + i*.8, .16, .02, 14); } });
    for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) sheet("white", 1, 1, (s, q) => { const p = side((j + s)*.6/260, -KW + (i + q)*KW*2/14); p[1] += .02; return p; }, { both: true });
    // the pit: a timber shed with two karts parked and a lantern
    at(37.5, GY, 0, PI/2, () => { box("timber", -4, 2.6, -1.8, 4, 2.8, 1.8); for (const x of [-3.8, 3.8]) for (const z of [-1.6, 1.6]) cbox("metal", x, 0, z, .12, 2.6, .12); });
    for (const z of [-2, 2]) kart(39, z, PI/2, z > 0 ? [1, .25, .05] : [.1, .35, 1]); lantern(37.5, GY, 4.5, 1, 4); });
  function kart(x, z, ry, c){ at(x, GY + .02, z, ry, () => { soft("white", 0, .14, 0, 1.6, .16, .95, .06, { t: c, seg: 5 }); soft("black", -.15, .3, 0, .5, .35, .45, .1, { seg: 5 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) at(sx*.62, .14, sz*.52, 0, () => cyl("black", 0, -.08, 0, .14, .16, 14), PI/2); tube("black", [[.35, .42, 0], [.25, .6, 0]], .02, 6); lathe("black", .25, .6, 0, [[.13, 0], [.13, .03]], 16); blockAt(1.7, 1.1, .7); }); }

  /* ---------- par-3: tee box on the north lawn, a long carry to a green by the cliff on the west, bunkers and a flag ---------- */
  const TEE = [-58, GY + .12, 62], PIN = [-70, GY + .05, -14];
  zone("out", () => { soft("grass", TEE[0], GY, TEE[2], 6, .26, 4, .1, { seg: 6, t: [.75, 1.05, .7] }); floor(TEE[0] - 3, TEE[2] - 2, TEE[0] + 3, TEE[2] + 2, GY + .26);
    for (const x of [-1.2, 1.2]) ball("white", TEE[0] + x, GY + .3, TEE[2] - 1.5, .08, 10, { t: [1, .3, .2] });
    lathe("white", TEE[0] + .4, GY + .26, TEE[2], [[.006, 0], [.006, .05], [.02, .06], [.001, .06]], 8); ball("white", TEE[0] + .4, GY + .345, TEE[2], .021, 12);
    // a golf bag stand with a driver and a sign with the yardage
    at(TEE[0] - 2.2, GY + .26, TEE[2] + 1, 0, () => { cyl("padblue", 0, 0, 0, .14, .9, 14); for (let i = 0; i < 4; i++) tube("chrome", [[-.05 + i*.03, .8, 0], [-.07 + i*.05, 1.15, .02]], .008, 5); blockAt(.4, .4, 1); });
    at(TEE[0] + 2.6, GY + .26, TEE[2] + 1.5, PI, () => { box("timber", -.04, 0, -.04, .04, 1, .04); box("timber", -.4, .8, -.03, .4, 1.25, .03); quad("white", [-.35, .85, .031], [.7, 0, 0], [0, .35, 0]); });
    // the green with a fringe, two bunkers and the pin
    sheet("grass", 40, 2, (s, q) => { const a = s*2*PI, r = (q*7.5)*(1 + .18*Math.sin(a*3)); return [PIN[0] + Math.cos(a)*r*1.3, GY + .05, PIN[2] + Math.sin(a)*r]; }, { uv: (s, q, p) => [p[0]*.25, -p[2]*.25], t: [.55, 1.6, .5] });
    for (const [bx, bz, r] of [[-61, -10, 3], [-79, -20, 2.6]]) sheet("sand", 30, 2, (s, q) => { const a = s*2*PI, rr = q*r*(1 + .2*Math.sin(a*2)); return [bx + Math.cos(a)*rr*1.4, GY + .055 - Math.sin(q*PI/2)*.0, bz + Math.sin(a)*rr]; }, { uv: (s, q, p) => [p[0]*.4, -p[2]*.4] });
    lathe("black", PIN[0], GY + .02, PIN[2], [[.054, .03], [.054, -.08], [.001, -.08]], 14); tube("white", [[PIN[0], GY - .05, PIN[2]], [PIN[0], GY + 2.3, PIN[2]]], .012, 6); quad("padorange", [PIN[0], GY + 1.9, PIN[2]], [.6, 0, 0], [0, .4, 0], { t: [1.3, .2, .1] }); quad("padorange", [PIN[0] + .6, GY + 1.9, PIN[2]], [-.6, 0, 0], [0, .4, 0], { t: [1.3, .2, .1] });
    // a fairway strip mown down the middle
    sheet("grass", 2, 20, (s, q) => { const z = TEE[2] - 6 - q*(TEE[2] - PIN[2] - 16), x = TEE[0] + (PIN[0] - TEE[0])*(1 - (z - PIN[2])/(TEE[2] - PIN[2])) + (s - .5)*14; return [x, GY + .035, z]; }, { uv: (s, q, p) => [p[0]*.25, -p[2]*.25], t: [.75, 1.25, .65] }); });

  /* ---------- outdoor range: a covered firing line facing a berm, steel plates at 15, 25 and 50 m ---------- */
  const RG = { x0: -40, x1: -24, z: 66 }, plates = [];
  zone("out", () => { box("timber", RG.x0, 2.8, RG.z - 2.4, RG.x1, 3, RG.z + .6); box("metal", RG.x0 - .2, 3, RG.z - 2.6, RG.x1 + .2, 3.12, RG.z + .8); for (const x of [RG.x0 + .2, (RG.x0 + RG.x1)/2, RG.x1 - .2]) for (const z of [RG.z - 2.2, RG.z + .4]) cbox("metal", x, GY, z, .14, 2.95, .14);
    quad("stone", [RG.x0, GY + .02, RG.z + .6], [RG.x1 - RG.x0, 0, 0], [0, 0, -3], { step: 1 });
    for (let i = 0; i < 4; i++){ const x = RG.x0 + 2 + i*4; box("timber", x - 1.1, .9, RG.z + .1, x + 1.1, .96, RG.z + .7); box("timber", x - 1.1, 0, RG.z + .1, x - 1, .9, RG.z + .2); box("timber", x + 1, 0, RG.z + .1, x + 1.1, .9, RG.z + .2); box("timber", x - .06, 1.2, RG.z + .3, x + .06, 2.8, RG.z + .42); block(x - 1.1, RG.z + .1, x + 1.1, RG.z + .7, -1, 1); }
    block(RG.x0, RG.z + .65, RG.x1, RG.z + .75, -1, 1.1);
    // the berm: a long earth bank with a timber backstop, and the steel plates on stands
    sheet("dirt", 30, 6, (s, q) => { const x = RG.x0 - 8 + s*(RG.x1 - RG.x0 + 16), z = RG.z + 52 + q*8; return [x, land(x, z) + Math.sin(q*PI)*6, z]; }, { flip: true, uv: (s, q, p) => [p[0]*.3, p[1]*.3] });
    for (const [d, n, r] of [[15, 4, .12], [25, 3, .18], [50, 4, .25]]) for (let i = 0; i < n; i++){ const x = RG.x0 + 2 + (i + .5)*(RG.x1 - RG.x0 - 4)/n, z = RG.z + d, y = land(x, z); for (const s of [-1, 1]) tube("metal", [[x + s*.25, y, z], [x + s*.1, y + 1.1, z]], .02, 5); box("metal", x - .03, y + 1.05, z - .03, x + .03, y + 1.15, z + .03);
      const p = [x, y + 1.15, z]; cyl("padorange", x, y + 1.1, z, r, .02, 18); plates.push(p); }
    for (const x of [RG.x0 - 1, RG.x1 + 1]) lantern(x, GY, RG.z - 1, 1, 4); });

  /* ---------- the slide: launch capsule on the tower top, a trap-door drop, a swoop over the cliff, a helix, a splash into the pool ---------- */
  const SL = [[-26.3, TT + 1.2, -15.8], [-25.8, TT - 1.5, -16.6], [-26.6, 7.9, -19.0], [-29.6, 7.35, -21.5], [-33.0, 7.0, -22.0], [-35.5, 6.69, -22.67], [-37.33, 6.38, -24.5], [-38.0, 6.08, -27.0], [-37.33, 5.77, -29.5], [-35.5, 5.46, -31.33], [-33.0, 5.15, -32.0], [-30.5, 4.84, -31.33], [-28.67, 4.53, -29.5], [-28.0, 4.22, -27.0], [-28.67, 3.92, -24.5], [-30.5, 3.61, -22.67], [-33.0, 3.3, -22.0], [-35.5, 2.99, -22.67], [-37.33, 2.68, -24.5], [-38.0, 2.38, -27.0], [-37.33, 2.07, -29.5], [-35.5, 1.76, -31.33], [-33.0, 1.45, -32.0], [-29, 1.25, -32.1], [-24.5, 1.0, -31.7], [-20, 0.72, -31], [-16.5, 0.4, -30.2]].map(([x, y, z]) => [x, y === null ? land(x, z) + .85 : y, z]);
  const sf = crs(SL, false), N = 900, R = .62, CUT = .085, HC = [-33, -27];
  zone("out", () => { const frame = u => { const t = along(sf, u), up = [0, 1, 0], sd = [t[2], 0, -t[0]], l = Math.hypot(sd[0], sd[2]) || 1; return [t, [sd[0]/l, 0, sd[2]/l]]; };
    /* the trough banks into the turns: the outside wall rises, like a real helix slide */
    const nt = u => { const t = along(sf, Math.max(0, Math.min(1, u))), l = Math.hypot(t[0], t[1], t[2]) || 1; return [t[0]/l, t[1]/l, t[2]/l]; };
    const bank = u => { if (u < CUT) return 0; const t0 = nt(u - .004), t1 = nt(u + .004), [, s] = frame(u); return Math.max(-.6, Math.min(.6, ((t1[0] - t0[0])*s[0] + (t1[2] - t0[2])*s[2])*6.5)); };
    const pt = (u, a, r) => { const p = sf(u), [, s] = frame(u), b = a + bank(u); return [p[0] + s[0]*Math.cos(b)*r, p[1] - Math.sin(b)*r + .2, p[2] + s[2]*Math.cos(b)*r]; };
    // the drop is an enclosed clear tube; after it the slide is an open trough
    const cut = CUT; sheet("clear", 40, 16, (s, q) => pt(s*cut, q*2*PI, R + .02), { both: true, uv: (s, q) => [s*4, q*4] });
    sheet("slide", N, 10, (s, q) => pt(cut + s*(1 - cut), q*PI, R), { both: true, uv: (s, q) => [s*130, q*2] });
    sheet("slide", 40, 10, (s, q) => pt(s*cut, PI*.1 + q*PI*.8, R - .01), { both: true, uv: (s, q) => [s*6, q*2] });
    for (const sg of [0, 1]) tube("white", Array.from({ length: N + 1 }, (_, i) => pt(cut + i/N*(1 - cut), sg*PI, R + .03)), .045, 6);
    // steel columns from the trough down to the ground (the cliff ones are tall), and LED rings around the drop tube
    for (let i = 10; i < 40; i++){ const u = cut + i/40*(1 - cut), p = sf(u); if (Math.hypot(p[0] + 33, p[2] + 8) < 9.5) continue; if (Math.hypot(p[0] - HC[0], p[2] - HC[1]) < 7) continue; const g = land(p[0], p[2]), y0 = (p[2] > -36 && p[0] > -44 && p[0] < 16) ? -.02 : g; if (p[1] - .5 - y0 < .4) continue; cyl("metal", p[0], y0 - .3, p[2], .09, p[1] - .52 - y0 + .3, 10); }
    /* the helix hangs off one steel mast in its middle, a spoke out to the trough every 30 degrees */
    { const top = 7.6; cyl("metal", HC[0], -.3, HC[1], .32, top + .3, 20); cyl("metal", HC[0], top, HC[1], .45, .12, 20); cyl("lstone", HC[0], -.3, HC[1], .8, .55, 20);
      for (let i = 0; i <= 54; i++){ const u = CUT + i/54*(1 - CUT), p = sf(u), d = Math.hypot(p[0] - HC[0], p[2] - HC[1]); if (d < 4 || d > 6.2) continue; const y = p[1] - R + .1; tube("metal", [[HC[0], y - .35, HC[1]], [p[0], y, p[2]]], .06, 6); } }
    for (let i = 1; i < 8; i++) tube("led", Array.from({ length: 17 }, (_, k) => pt(i/8*cut, k/16*2*PI, R + .05)), .02, 5);
    for (let i = 0; i < 18; i++){ const u = .62 + i*.019; tube("led", Array.from({ length: 9 }, (_, k) => pt(u, k/8*PI, R + .05)), .025, 5, { t: [.2, .7, 1] }); }   // blue LED rings near the bottom
    // the launch pod on the tower top: a glass tube open toward the deck, a stone plinth with two steps, a lit ring that counts you down
    const s0 = SL[0], cx = s0[0], cz = s0[2], da = Math.atan2(3.8, -4.7), dw = .62, ring = (r, y0, y1, m, o) => sheet(m, 30, 1, (u, q) => { const a = da + dw + (2*PI - 2*dw)*u; return [cx + Math.cos(a)*r, y0 + (y1 - y0)*q, cz + Math.sin(a)*r]; }, o);
    lathe("lstone", cx, TT, cz, [[1.25, 0], [1.25, .2], [1.05, .2], [1.05, .4], [.001, .4]], 32); for (const k of [0, 1]) at(cx + Math.cos(da)*(1.25 + .3 + k*.3), TT, cz + Math.sin(da)*(1.25 + .3 + k*.3), -da, () => box("lstone", -.15, 0, -.9, .15, .2*(2 - k) - .001, .9));
    ring(.9, TT + .4, TT + 2.7, "clear", { both: true }); for (const s of [-1, 1]) { const a = da + s*dw; cbox("metal", cx + Math.cos(a)*.92, TT + .4, cz + Math.sin(a)*.92, .1, 2.3, .1); }
    lathe("metal", cx, TT + 2.7, cz, [[1.05, 0], [1.05, .12], [.3, .32], [.001, .34]], 32); lathe("metal", cx, TT + 2.695, cz, [[.001, 0], [1.05, 0]], 32);   /* the pod roof's underside, so it is a roof from inside too */ lathe("metal", cx, TT + .38, cz, [[.85, 0], [.85, .03], [.001, .03]], 32);
    lathe("led", cx, TT + .42, cz, [[.84, 0], [.8, 0]], 32, { t: [1, .25, .1] }); tube("led", Array.from({ length: 31 }, (_, i) => { const a = da + dw + (2*PI - 2*dw)*i/30; return [cx + Math.cos(a)*.88, TT + 2.6, cz + Math.sin(a)*.88]; }), .025, 5);
    at(cx + Math.cos(da)*.95, TT + 2.75, cz + Math.sin(da)*.95, -da + PI/2, () => { box("black", -.7, 0, -.04, .7, .32, .04); quad("led", [-.62, .06, .041], [1.24, 0, 0], [0, .2, 0], { t: [1, .35, .1] }); });
    light(cx, TT + 2.3, cz, 2.5, [1, .4, .2], { r: .2 }); light(cx + Math.cos(da)*1.6, TT + .5, cz + Math.sin(da)*1.6, 1.5, [1, .5, .2], { r: .1 }); });
  const rooms = [{ name: "Go-kart track", at: [44, GY, -19], look: [60, .5, -24] }, { name: "Par-3 tee", at: [-58, GY + .26, 64.5], look: PIN }, { name: "Shooting range", at: [-32, GY, 64], look: [-32, 1, 100] }, { name: "Slide (tower top)", at: [-27.5, TT, -13.6], look: [-20, 2, -40] }];
  const len = (f, n) => { let L = 0, a = f(0); for (let i = 1; i <= n; i++){ const b = f(i/n); L += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); a = b; } return L; };
  return { rooms, kart: { f: kf, len: len(kf, 400), start: [39, GY, 0] }, golf: { tee: [TEE[0] + .4, GY + .345, TEE[2]], pin: PIN }, range: { line: [(RG.x0 + RG.x1)/2, RG.z], plates }, slide: { f: sf, len: len(sf, 900), top: SL[0], cut: CUT } };
}
