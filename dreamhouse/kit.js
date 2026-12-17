/* Small geometry kit for the dream house. No three.js and no page access, so the same code runs in the browser (to draw the house)
   and in node (src/bake.mjs, which works out the light). Order and counts must be identical in both, so: only seeded randomness here. */
// props = small scanned models (props.bin); LMZ = the zone that also gets a light picture, so its flat pieces are listed as charts
export function makeKit(MATS, props, LMZ){
  const groups = new Map(), colliders = [], capsTodo = [], lights = [], floors = []; let Z = "out", sd = 7;
  const rnd = () => (sd = (sd*16807) % 2147483647)/2147483647, seed = n => { sd = n; };
  let M = [1,0,0, 0,1,0, 0,0,1, 0,0,0];   // current frame: 3x3 (rows) + offset
  const G = mat => { const k = Z + "|" + mat; let g = groups.get(k); if (!g){ if (!MATS[mat]) throw new Error("no material " + mat); groups.set(k, g = { zone: Z, mat, p: [], n: [], u: [], c: [], i: [] }); } return g; };
  const P = (x, y, z) => [M[0]*x + M[1]*y + M[2]*z + M[9], M[3]*x + M[4]*y + M[5]*z + M[10], M[6]*x + M[7]*y + M[8]*z + M[11]];
  const D = (x, y, z) => [M[0]*x + M[1]*y + M[2]*z, M[3]*x + M[4]*y + M[5]*z, M[6]*x + M[7]*y + M[8]*z];
  const mul = (A, B) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(A[i*3]*B[j] + A[i*3 + 1]*B[3 + j] + A[i*3 + 2]*B[6 + j]); for (let i = 0; i < 3; i++) r.push(A[i*3]*B[9] + A[i*3 + 1]*B[10] + A[i*3 + 2]*B[11] + A[9 + i]); return r; };
  // run fn in a moved/turned frame. ry = turn about the vertical, rx/rz = tilt
  function at(x, y, z, ry, fn, rx = 0, rz = 0){ const s = M, cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
    const Y = [cy,0,sy, 0,1,0, -sy,0,cy, x,y,z], X = [1,0,0, 0,cx,-sx, 0,sx,cx, 0,0,0], R = [cz,-sz,0, sz,cz,0, 0,0,1, 0,0,0]; M = mul(M, mul(Y, mul(X, R))); fn(); M = s; }
  const zone = (z, fn) => { const s = Z; Z = z; fn(); Z = s; };
  const W = [1,1,1];
  function vtx(g, x, y, z, nx, ny, nz, u, v, t){ const p = P(x, y, z), n = D(nx, ny, nz), l = Math.hypot(n[0], n[1], n[2]) || 1; g.p.push(p[0], p[1], p[2]); g.n.push(n[0]/l, n[1]/l, n[2]/l); g.u.push(u, v); g.c.push(t[0], t[1], t[2]); return g.p.length/3 - 1; }
  // charts: a grid of points (m wide, k high, first point b) that can be painted as a rectangle in the light picture; us/vs = how far along each column/row is
  const charts = [], chart = (g, b, m, k) => { if (g.zone !== LMZ || /glow|clear|glass|flower|leaf/.test(g.mat)) return; const d = (i, j) => Math.hypot(g.p[i*3] - g.p[j*3], g.p[i*3 + 1] - g.p[j*3 + 1], g.p[i*3 + 2] - g.p[j*3 + 2]), run = (n, at) => { const o = [0]; for (let i = 1; i < n; i++) o.push(o[i - 1] + at(i)); return o; }, r = k >> 1, c = m >> 1, us = run(m, i => d(b + r*m + i, b + r*m + i - 1)), vs = run(k, j => d(b + j*m + c, b + (j - 1)*m + c)), w = us[m - 1], h = vs[k - 1]; if (!(w > 1e-5 && h > 1e-5)) return; charts.push({ g, b, m, k, w, h, us: us.map(v => v/w), vs: vs.map(v => v/h) }); };
  // a scanned model standing at x, y, z
  function model(name, mat, x, y, z, ry = 0, s = 1){ const o = props[name], g = G(mat), b = g.p.length/3, n = o.p.length/3; at(x, y, z, ry, () => { for (let i = 0; i < n; i++) vtx(g, o.p[i*3]*s, o.p[i*3 + 1]*s, o.p[i*3 + 2]*s, o.n[i*3], o.n[i*3 + 1], o.n[i*3 + 2], o.u[i*2], o.u[i*2 + 1], W); }); for (const i of o.i) g.i.push(b + i); }
  // flat rectangle from corner o along u and v (normal = u x v), split into a grid so the baked light has enough points
  function quad(mat, o, u, v, { step = 0.45, t = W, uv = null, swap = false } = {}){ const g = G(mat), lu = Math.hypot(...u), lv = Math.hypot(...v), nu = Math.max(1, Math.ceil(lu/step - 1e-6)), nv = Math.max(1, Math.ceil(lv/step - 1e-6));
    const n = [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]], a = n.map(Math.abs), b = g.p.length/3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++){ const s = i/nu, q = j/nv, x = o[0] + u[0]*s + v[0]*q, y = o[1] + u[1]*s + v[1]*q, z = o[2] + u[2]*s + v[2]*q; let U, V;
      if (uv){ U = uv[0] + (uv[2] - uv[0])*s; V = uv[1] + (uv[3] - uv[1])*q; } else if (a[1] >= a[0] && a[1] >= a[2]){ U = x; V = -z; } else if (a[0] >= a[2]){ U = z; V = y; } else { U = x; V = y; }
      vtx(g, x, y, z, n[0], n[1], n[2], swap ? V : U, swap ? U : V, t); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++){ const q = b + j*(nu + 1) + i, r = q + nu + 1; g.i.push(q, q + 1, r + 1, q, r + 1, r); } chart(g, b, nu + 1, nv + 1); }
  function box(mat, x0, y0, z0, x1, y1, z1, o = {}){ const no = o.no || "", w = x1 - x0, h = y1 - y0, d = z1 - z0;
    if (!no.includes("X")) quad(mat, [x1, y0, z1], [0, 0, -d], [0, h, 0], o); if (!no.includes("x")) quad(mat, [x0, y0, z0], [0, 0, d], [0, h, 0], o);
    if (!no.includes("Z")) quad(mat, [x0, y0, z1], [w, 0, 0], [0, h, 0], o); if (!no.includes("z")) quad(mat, [x1, y0, z0], [-w, 0, 0], [0, h, 0], o);
    if (!no.includes("Y")) quad(mat, [x0, y1, z1], [w, 0, 0], [0, 0, -d], o); if (!no.includes("y")) quad(mat, [x0, y0, z0], [w, 0, 0], [0, 0, d], o); }
  const cbox = (mat, cx, y, cz, w, h, d, o) => box(mat, cx - w/2, y, cz - d/2, cx + w/2, y + h, cz + d/2, o);   // centered, standing on y
  // soft box: rounded edges, optional puff (cushions, mattresses, stones)
  function soft(mat, cx, y, cz, w, h, d, r, { t = W, seg = 4, puff = 0, swap = false } = {}){ const g = G(mat), hw = w/2, hh = h/2, hd = d/2; r = Math.min(r, hw, hh, hd);
    const F = [[[1,0,0],[0,0,-1],[0,1,0]], [[-1,0,0],[0,0,1],[0,1,0]], [[0,0,1],[1,0,0],[0,1,0]], [[0,0,-1],[-1,0,0],[0,1,0]], [[0,1,0],[1,0,0],[0,0,-1]], [[0,-1,0],[1,0,0],[0,0,1]]], H = [hw, hh, hd];
    const S = []; for (let i = 0; i <= seg; i++) S.push(-1 + 2*i/seg); if (seg >= 3){ S.length = 0; const inner = seg - 3; S.push(-1, "a"); for (let i = 1; i <= inner; i++) S.push(-1 + 2*i/(inner + 1)); S.push("b", 1); }
    F.forEach(([n, u, v]) => { const b = g.p.length/3, hu = Math.abs(u[0])*hw + Math.abs(u[1])*hh + Math.abs(u[2])*hd, hv = Math.abs(v[0])*hw + Math.abs(v[1])*hh + Math.abs(v[2])*hd, f = (s, H0) => s === "a" ? -1 + r/H0 : s === "b" ? 1 - r/H0 : s;
      S.forEach(q => S.forEach(s => { const a = f(s, hu), c = f(q, hv); const p = [0, 1, 2].map(k => (n[k] + u[k]*a + v[k]*c)*H[k]), core = p.map((e, k) => Math.max(-(H[k] - r), Math.min(H[k] - r, e))), dv = p.map((e, k) => e - core[k]); let l = Math.hypot(...dv); const nn = l > 1e-6 ? dv.map(e => e/l) : n;
          const bulge = puff*(1 - a*a)*(1 - c*c), q3 = core.map((e, k) => e + nn[k]*r + n[k]*bulge); const nb = [nn[0] + u[0]*a*puff*3 + v[0]*c*puff*3, nn[1] + u[1]*a*puff*3 + v[1]*c*puff*3, nn[2] + u[2]*a*puff*3 + v[2]*c*puff*3];
          const U = a*hu + cx, V = c*hv + (Math.abs(n[1]) > 0.5 ? cz : y); vtx(g, cx + q3[0], y + hh + q3[1], cz + q3[2], nb[0], nb[1], nb[2], swap ? V : U, swap ? U : V, t); }));
      const m = S.length; for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++){ const q = b + j*m + i; g.i.push(q, q + 1, q + m + 1, q, q + m + 1, q + m); } if (w*h + h*d + w*d > .12) chart(g, b, m, m); }); }
  // turned shape: profile = [[radius, y], ...] from bottom to top
  function lathe(mat, cx, y, cz, prof, seg = 16, { t = W, sx = 1, sz = 1 } = {}){ const g = G(mat), b = g.p.length/3, m = seg + 1; let len = 0;
    prof.forEach((q, j) => { const a = prof[Math.max(0, j - 1)], c = prof[Math.min(prof.length - 1, j + 1)]; let dr = c[0] - a[0], dy = c[1] - a[1]; const l = Math.hypot(dr, dy) || 1; dr /= l; dy /= l; if (j) len += Math.hypot(q[0] - prof[j - 1][0], q[1] - prof[j - 1][1]);
      for (let i = 0; i <= seg; i++){ const an = i/seg*Math.PI*2, co = Math.cos(an), si = Math.sin(an); vtx(g, cx + co*q[0]*sx, y + q[1], cz + si*q[0]*sz, co*dy, -dr, si*dy, i/seg*Math.max(0.2, q[0])*6.28, len, t); } });
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++){ const q = b + j*m + i; g.i.push(q, q + m + 1, q + 1, q, q + m, q + m + 1); } }
  const cyl = (mat, cx, y, cz, r, h, seg = 14, o = {}) => { const r1 = o.r1 == null ? r : o.r1, hs = Math.max(1, Math.ceil(h/(o.step || 0.6))), side = []; for (let i = 0; i <= hs; i++) side.push([r + (r1 - r)*i/hs, h*i/hs]); lathe(mat, cx, y, cz, side, seg, o); if (o.cap !== 0){ lathe(mat, cx, y + h, cz, [[r1, 0], [1e-4, 0]], seg, o); lathe(mat, cx, y, cz, [[1e-4, 0], [r, 0]], seg, o); } };
  const ball = (mat, cx, cy, cz, r, seg = 12, o = {}) => { const pr = [], n = Math.max(4, seg >> 1); for (let i = 0; i <= n; i++){ const a = -Math.PI/2 + Math.PI*i/n; pr.push([Math.max(1e-4, Math.cos(a)*r), Math.sin(a)*r*(o.sy || 1)]); } lathe(mat, cx, cy, cz, pr, seg, o); };
  // round bar along a path of points
  function tube(mat, pts, r, seg = 8, { t = W, flat = 1 } = {}){ const g = G(mat), b = g.p.length/3, m = seg + 1; let len = 0;
    pts.forEach((q, j) => { const a = pts[Math.max(0, j - 1)], c = pts[Math.min(pts.length - 1, j + 1)], d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d) || 1; d[0] /= l; d[1] /= l; d[2] /= l; if (j) len += Math.hypot(q[0] - pts[j-1][0], q[1] - pts[j-1][1], q[2] - pts[j-1][2]);
      const up = Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]; let s = [d[1]*up[2] - d[2]*up[1], d[2]*up[0] - d[0]*up[2], d[0]*up[1] - d[1]*up[0]]; const sl = Math.hypot(...s); s = s.map(e => e/sl); const w = [s[1]*d[2] - s[2]*d[1], s[2]*d[0] - s[0]*d[2], s[0]*d[1] - s[1]*d[0]];
      for (let i = 0; i <= seg; i++){ const an = i/seg*Math.PI*2, co = Math.cos(an), si = Math.sin(an)*flat, n = [0, 1, 2].map(k => s[k]*co + w[k]*si); vtx(g, q[0] + n[0]*r, q[1] + n[1]*r, q[2] + n[2]*r, n[0], n[1], n[2], i/seg*r*6.28, len, t); } });
    for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < seg; i++){ const q = b + j*m + i; g.i.push(q, q + m + 1, q + 1, q, q + m, q + m + 1); } }
  // any surface from a function (s, q in 0..1) -> [x, y, z]; both = draw the back too
  function sheet(mat, nu, nv, fn, { t = W, uv = null, both = false, flip = false, lm = false, n: fixed = null } = {}){ for (const side of both ? [1, -1] : [flip ? -1 : 1]){ const g = G(mat), b = g.p.length/3, m = nu + 1;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++){ const s = i/nu, q = j/nv, p = fn(s, q), e = 1e-3, a = fn(Math.min(1, s + e), q), a0 = fn(Math.max(0, s - e), q), c = fn(s, Math.min(1, q + e)), c0 = fn(s, Math.max(0, q - e)), du = [0, 1, 2].map(k => a[k] - a0[k]), dv = [0, 1, 2].map(k => c[k] - c0[k]);
        const n = [du[1]*dv[2] - du[2]*dv[1], du[2]*dv[0] - du[0]*dv[2], du[0]*dv[1] - du[1]*dv[0]].map(k => k*side), w = uv ? uv(s, q, p) : [p[0], Math.abs(n[1]) > Math.abs(n[2]) ? -p[2] : p[1]]; if (fixed) for (let k = 0; k < 3; k++) n[k] = fixed[k]; vtx(g, p[0], p[1], p[2], n[0], n[1], n[2], w[0], w[1], t); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++){ const q = b + j*m + i; side > 0 ? g.i.push(q, q + 1, q + m + 1, q, q + m + 1, q + m) : g.i.push(q, q + m + 1, q + 1, q, q + m, q + m + 1); } if (lm) chart(g, b, m, nv + 1); } }
  function tri(mat, a, b, c, t = W){ const g = G(mat), u = [0, 1, 2].map(k => b[k] - a[k]), v = [0, 1, 2].map(k => c[k] - a[k]), n = [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]], ax = Math.abs(n[0]) > Math.abs(n[2]);
    const i = [a, b, c].map(p => vtx(g, p[0], p[1], p[2], n[0], n[1], n[2], ax ? p[2] : p[0], p[1], t)); g.i.push(...i); }
  // things you can't walk through: boxes and posts, each with a height range (world meters)
  const block = (x0, z0, x1, z1, y0 = 0, y1 = 2) => colliders.push([x0, z0, x1, z1, y0, y1]), post = (x, z, r, y0, y1) => colliders.push([x, z, r, y0, y1]);
  const blockAt = (w, d, h = 1, y0 = 0) => { const c = [[-w/2, -d/2], [w/2, -d/2], [w/2, d/2], [-w/2, d/2]].map(([a, b]) => P(a, 0, b)), b = P(0, y0, 0)[1]; block(Math.min(...c.map(q => q[0])), Math.min(...c.map(q => q[2])), Math.max(...c.map(q => q[0])), Math.max(...c.map(q => q[2])), b, b + h); };
  const floor = (x0, z0, x1, z1, y) => floors.push([x0, z0, x1, z1, y]);
  // a light for the bake: I = strength, c = color, r = size (soft shadows), down = shines mostly down, fire = flickers in the browser
  const light = (x, y, z, I, c, o = {}) => { const p = P(x, y, z); lights.push({ p, I, c, r: o.r || 0.08, down: !!o.down, fire: !!o.fire, dir: o.dir ? D(...o.dir) : null }); };
  // wall along x (axis "x", at z = c) or along z (axis "z", at x = c), with holes [a0, a1, y0, y1]. pos/neg = [zone, material, tint] of the face toward + and -
  function wall(axis, c, t, a0, a1, y0, y1, holes, pos, neg, { rev = "paint", step = 0.45, solid = true, tall = false } = {}){ const A = [a0, a1], Y = [y0, y1]; holes.forEach(h => { A.push(Math.max(a0, h[0]), Math.min(a1, h[1])); Y.push(Math.max(y0, h[2]), Math.min(y1, h[3])); });
    const uq = a => [...new Set(a.map(v => Math.round(v*1e4)/1e4))].sort((p, q) => p - q), as = uq(A), ys = uq(Y), hole = (a, y) => holes.some(h => a > h[0] && a < h[1] && y > h[2] && y < h[3]);
    for (let i = 0; i < as.length - 1; i++){ const p = as[i], q = as[i + 1]; for (let j = 0; j < ys.length - 1; j++){ const r = ys[j], s = ys[j + 1]; if (hole((p + q)/2, (r + s)/2)) continue; const w = q - p, h = s - r;
        if (axis === "x"){ if (pos) zone(pos[0], () => quad(pos[1], [p, r, c + t/2], [w, 0, 0], [0, h, 0], { step, t: pos[2] || W })); if (neg) zone(neg[0], () => quad(neg[1], [q, r, c - t/2], [-w, 0, 0], [0, h, 0], { step, t: neg[2] || W })); if (solid) block(p, c - t/2, q, c + t/2, r, s); }
        else { if (pos) zone(pos[0], () => quad(pos[1], [c + t/2, r, q], [0, 0, -w], [0, h, 0], { step, t: pos[2] || W })); if (neg) zone(neg[0], () => quad(neg[1], [c - t/2, r, p], [0, 0, w], [0, h, 0], { step, t: neg[2] || W })); if (solid) block(c - t/2, p, c + t/2, q, r, s); } } }
    /* remember both ends; finishCaps closes the ones that stand free in a room so a wall never shows a hollow gap */
    if ((pos || neg) && t > .02) capsTodo.push([axis, c, t, a0, a1, y0, y1, (pos || neg)[0], rev]);
    holes.forEach(([h0, h1, b, e]) => { const z = (neg || pos || ["hall"])[0], w = h1 - h0, h = e - b, f = c - t/2, k = c + t/2, sb = Math.abs(b) < 0.01 ? b + 0.008 : b; zone(z, () => { if (axis === "x"){ quad(rev, [h0, b, k], [0, 0, -t], [0, h, 0]); quad(rev, [h1, b, f], [0, 0, t], [0, h, 0]); quad(rev, [h0, e, f], [w, 0, 0], [0, 0, t]); if (b > y0 + 0.01) quad(rev, [h0, sb, k], [w, 0, 0], [0, 0, -t]); }
        else { quad(rev, [f, b, h0], [t, 0, 0], [0, h, 0]); quad(rev, [k, b, h1], [-t, 0, 0], [0, h, 0]); quad(rev, [f, e, h0], [t, 0, 0], [0, 0, w]); if (b > y0 + 0.01) quad(rev, [f, sb, h1], [t, 0, 0], [0, 0, -w]); } }); }); }
  function finishCaps(){ const inside = (x, z, y) => colliders.some(q => q.length === 6 && x > q[0] && x < q[2] && z > q[1] && z < q[3] && y > q[4] && y < q[5]);
    for (const [axis, c, t, a0, a1, y0, y1, zc, rev] of capsTodo){ const f = c - t/2, k = c + t/2, h = y1 - y0, ym = (y0 + y1)/2;
      for (const [e, d] of [[a0, -1], [a1, 1]]){ const o = e + d*.04; if (axis === "x" ? inside(o, c, ym) : inside(c, o, ym)) continue;
        zone(zc, () => { if (axis === "x"){ if (d < 0) quad(rev, [e, y0, f], [0, 0, t], [0, h, 0]); else quad(rev, [e, y0, k], [0, 0, -t], [0, h, 0]); }
          else { if (d < 0) quad(rev, [k, y0, e], [-t, 0, 0], [0, h, 0]); else quad(rev, [f, y0, e], [t, 0, 0], [0, h, 0]); } }); } }
    capsTodo.length = 0; }
  return { finishCaps, groups, charts, model, colliders, lights, floors, rnd, seed, at, zone, quad, box, cbox, soft, lathe, cyl, ball, tube, sheet, tri, wall, block, blockAt, post, floor, light, P };
}
// unpack props.bin
export function readProps(buf){ const v = new DataView(buf), l = v.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, l))), o = {}; for (const h of H){ const s = 4 + l + h.off, n = h.n, p = [], N = [], u = [], i = []; for (let a = 0; a < n; a++){ for (let k = 0; k < 3; k++){ p.push(h.lo[k] + v.getUint16(s + a*6 + k*2, true)/65535*(h.hi[k] - h.lo[k])); N.push(v.getInt8(s + n*10 + a*3 + k)/127); } u.push(v.getUint16(s + n*6 + a*4, true)/65535, v.getUint16(s + n*6 + a*4 + 2, true)/65535); } const e = s + n*13 + (n*13)%2; for (let a = 0; a < h.t; a++) i.push(v.getUint16(e + a*2, true)); o[h.name] = { p, n: N, u, i }; } return o; }
