// local see-through finder: await import("/dreamhouse/src/leak.js"); __leaks([x, y, z]) -> [["x,y,z", pixels], ...]
// Renders the view from a point in all 6 directions with every one-sided surface painted by its world position when seen from behind.
// Seeing the back of a one-sided surface is exactly what "seeing through a wall" is, so every hit is a spot to fix.
import * as T from "/vendor/three.module.min.js";
const S2 = 96, rt = new T.WebGLRenderTarget(S2, S2, { type: T.FloatType });
const mk = lk => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { lk: { value: lk } },
  vertexShader: "varying vec3 wp; void main(){ vec4 w = modelMatrix*vec4(position, 1.); wp = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }",
  fragmentShader: "uniform float lk; varying vec3 wp; void main(){ gl_FragColor = vec4(wp, gl_FrontFacing ? 0. : lk); }" });
const mLeak = mk(1), mOk = mk(0), buf = new Float32Array(S2*S2*4), cam = new T.PerspectiveCamera(90, 1, .05, 60);
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
window.__leaks = (p, min = 4) => {
  const { renderer: R, scene: S } = window.__dh, saved = [];
  S.traverse(o => { if (!(o.isMesh && o.material)) return; saved.push([o, o.material, o.visible]); const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m.transparent || m.opacity < 1 || m.transmission > 0) o.visible = false; else o.material = (m.side === T.FrontSide && !o.isInstancedMesh && !o.isSkinnedMesh) ? mLeak : mOk; });
  const bg = S.background, fog = S.fog, prev = R.getRenderTarget(), out = {}; S.background = null; S.fog = null;
  try { cam.position.set(...p);
    for (const d of DIRS){ cam.up.set(0, d[1] ? 0 : 1, d[1] ? 1 : 0); cam.lookAt(p[0] + d[0], p[1] + d[1], p[2] + d[2]); cam.updateMatrixWorld();
      R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(S, cam); R.readRenderTargetPixels(rt, 0, 0, S2, S2, buf);
      for (let i = 0; i < S2*S2; i++) if (buf[i*4 + 3] > .5){ const k = [buf[i*4], buf[i*4 + 1], buf[i*4 + 2]].map(v => Math.round(v*2)/2).join(","); out[k] = (out[k] || 0) + 1; } } }
  finally { R.setRenderTarget(prev); S.background = bg; S.fog = fog; for (const [o, m, v] of saved){ o.material = m; o.visible = v; } }
  return Object.entries(out).filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1]); };
// what is at each spot: __what([x, y, z], [[x, y, z], ...]) -> material/zone of the surface the view line hits there (both sides counted)
window.__what = (p, qs) => { const { scene: S } = window.__dh, ms = [], saved = [], rc = new T.Raycaster(), o = new T.Vector3(...p);
  S.traverse(m => { if (m.isMesh && m.material && !m.isInstancedMesh && !m.isSkinnedMesh && m.visible){ const mm = Array.isArray(m.material) ? m.material[0] : m.material; if (mm.transparent) return; ms.push(m); saved.push([m, mm.side]); mm.side = T.DoubleSide; } });
  try { return qs.map(q => { const t = new T.Vector3(...q), d = t.clone().sub(o), L = d.length(); rc.set(o, d.normalize()); rc.far = L + .6; const h = rc.intersectObjects(ms, false)[0];
    return h ? [q.join(","), (h.object.userData.mat || "?") + "/" + (h.object.userData.zone || "?"), h.point.toArray().map(v => +v.toFixed(2)).join(","), (h.face.normal.clone().transformDirection(h.object.matrixWorld)).toArray().map(v => +v.toFixed(2)).join(",")] : [q.join(","), "none"]; }); }
  finally { for (const [m, s] of saved) (Array.isArray(m.material) ? m.material[0] : m.material).side = s; } };
// cluster the hits into spots about 1.5 m apart
window.__spots = (hits, gap = 1.5) => { const sp = []; for (const [k, n] of hits){ const p = k.split(",").map(Number), s = sp.find(s => Math.hypot(s.p[0] - p[0], s.p[1] - p[1], s.p[2] - p[2]) < gap); if (s){ s.n += n; } else sp.push({ p, n }); } return sp.sort((a, b) => b.n - a.n); };
// same scan, but says which mesh: __leaksBy([x, y, z]) -> [{ what: "mat/zone (mesh name)", n, at: [x, y, z] }, ...]
window.__leaksBy = (p, min = 4) => {
  const { renderer: R, scene: S } = window.__dh, saved = [], list = [], idb = new Float32Array(S2*S2*4);
  S.traverse(o => { if (!(o.isMesh && o.material)) return; saved.push([o, o.material, o.visible]); const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m.transparent || m.opacity < 1 || m.transmission > 0){ o.visible = false; return; } const leak = m.side === T.FrontSide && !o.isInstancedMesh && !o.isSkinnedMesh; list.push(o);
    o.material = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { id: { value: leak ? list.length : 0 } }, vertexShader: "void main(){ gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position, 1.); }", fragmentShader: "uniform float id; void main(){ gl_FragColor = vec4(gl_FrontFacing ? 0. : id, 0., 0., 1.); }" }); });
  const bg = S.background, fog = S.fog, prev = R.getRenderTarget(), out = new Map(); S.background = null; S.fog = null;
  try { cam.position.set(...p);
    for (const d of DIRS){ cam.up.set(0, d[1] ? 0 : 1, d[1] ? 1 : 0); cam.lookAt(p[0] + d[0], p[1] + d[1], p[2] + d[2]); cam.updateMatrixWorld();
      R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(S, cam); R.readRenderTargetPixels(rt, 0, 0, S2, S2, idb);
      for (let i = 0; i < S2*S2; i++){ const id = Math.round(idb[i*4]); if (id > 0) out.set(id, (out.get(id) || 0) + 1); } } }
  finally { R.setRenderTarget(prev); S.background = bg; S.fog = fog; for (const [o, m, v] of saved){ if (o.material !== m) o.material.dispose(); o.material = m; o.visible = v; } }
  return [...out].filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1]).map(([id, n]) => { const o = list[id - 1], b = new T.Box3().setFromObject(o); let par = o; while (par.parent && par.parent !== S) par = par.parent;
    return { what: (o.userData.mat || "?") + "/" + (o.userData.zone || par.userData.zone || "?") + " " + (o.name || par.name || o.geometry.type), n, box: [b.min, b.max].map(v => v.toArray().map(x => +x.toFixed(1)).join(",")).join(" .. ") }; }); };
