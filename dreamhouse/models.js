/* Furniture from free CC0 model libraries (Poly Haven), placed around the house.
   The house shell and the light in it are baked; these models are lit by the fill light and the room lights,
   sit on a soft contact shadow, and each one adds its own collider once it has loaded. */
import { GLTFLoader } from "/vendor/tiles3d.module.min.js?v=20261216a";

const V = "?v=20261216a";

// m: model, p: [x, y, z] of the model's floor center, ry: turn, s: scale, z: zone name (for the reflections), col: false for things you can walk through
export const PLACES = [
  /* ---------- library, west end: a reading lounge by the shelves ---------- */
  { m: "sofa_02", p: [-4.6, 0, 2.6], ry: Math.PI, z: "lib" },
  { m: "ArmChair_01", p: [-6.6, 0, .4], ry: Math.PI*.7, z: "lib" },
  { m: "ArmChair_01", p: [-2.6, 0, .4], ry: -Math.PI*.7, z: "lib" },
  { m: "coffee_table_round_01", p: [-4.6, 0, 1], z: "lib" },
  { m: "Ottoman_01", p: [-4.6, 0, -.6], z: "lib" },
  { m: "side_table_01", p: [-6.4, 0, 2.7], z: "lib" },
  { m: "potted_plant_04", p: [-7.4, 0, -2.65], z: "lib" },
  /* ---------- library, middle: the existing leather sofa gets a table and chairs ---------- */
  { m: "round_wooden_table_01", p: [3, 0, -1.3], z: "lib" },
  { m: "ArmChair_01", p: [1.4, 0, -1.6], ry: Math.PI*.5, z: "lib" },
  { m: "ArmChair_01", p: [4.6, 0, -1.6], ry: -Math.PI*.5, z: "lib" },
  /* ---------- library, east end: a card table under the window ---------- */
  { m: "round_wooden_table_01", p: [9.4, 0, 1.6], z: "lib" },
  { m: "dining_chair_02", p: [9.4, 0, 2.6], ry: Math.PI, z: "lib" },
  { m: "dining_chair_02", p: [9.4, 0, .6], z: "lib" },
  { m: "dining_chair_02", p: [10.4, 0, 1.6], ry: -Math.PI/2, z: "lib" },
  { m: "dining_chair_02", p: [8.4, 0, 1.6], ry: Math.PI/2, z: "lib" },
  { m: "potted_plant_02", p: [11.5, 0, -2.6], z: "lib" },
  { m: "Chandelier_03", p: [9.4, 2.4, 1.6], z: "lib", col: false, hang: true },
  /* ---------- back hall: a bench, a plant and a picture ---------- */
  { m: "sofa_03", p: [11.3, 0, -6], ry: -Math.PI/2, z: "hall" },
  { m: "side_table_01", p: [11.4, 0, -8], z: "hall" },
  { m: "potted_plant_04", p: [6.6, 0, -8.3], z: "hall" },
  { m: "standing_picture_frame_01", p: [11.4, .62, -8], ry: -Math.PI/2, z: "hall", col: false },
  /* ---------- upstairs bar lounge ---------- */
  { m: "coffee_table_round_01", p: [4, 3.3, -17.5], z: "lounge" },
  { m: "ArmChair_01", p: [2.4, 3.3, -18.8], ry: Math.PI*.15, z: "lounge" },
  { m: "ArmChair_01", p: [5.6, 3.3, -18.8], ry: -Math.PI*.15, z: "lounge" },
  { m: "ArmChair_01", p: [10.5, 3.3, -14.5], ry: -Math.PI*.6, z: "lounge" },
  { m: "ArmChair_01", p: [10.5, 3.3, -17.5], ry: -Math.PI*.4, z: "lounge" },
  { m: "side_table_01", p: [10.9, 3.3, -16], z: "lounge" },
  { m: "potted_plant_02", p: [11.4, 3.3, -19.3], z: "lounge" },
];

export function placeModels({ THREE, scene, H, envFor, places = PLACES }) {
  const loader = new GLTFLoader(), cache = new Map(), shadowTex = blob(THREE), out = { loaded: 0, total: places.length, items: [] };
  const load = m => { if (!cache.has(m)) cache.set(m, new Promise((ok, no) => loader.load(`/dreamhouse/models/${m}/${m}.gltf${V}`, g => ok(g.scene), undefined, no))); return cache.get(m); };
  for (const P of places) load(P.m).then(src => {
    const g = src.clone(true); g.rotation.y = P.ry || 0; if (P.s) g.scale.setScalar(P.s); g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g), cx = (b.min.x + b.max.x)/2, cz = (b.min.z + b.max.z)/2;
    g.position.set(P.p[0] - cx, P.p[1] - (P.hang ? b.max.y - b.min.y : 0) - b.min.y, P.p[2] - cz);
    const env = envFor && envFor(P.z);
    g.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = false; const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const mt of ms){ if (env && !mt.envMap){ mt.envMap = env; mt.envMapIntensity = .35; } mt.needsUpdate = true; } });
    scene.add(g); g.updateMatrixWorld(true); const w = new THREE.Box3().setFromObject(g); out.items.push({ m: P.m, box: [w.min.x, w.min.y, w.min.z, w.max.x, w.max.y, w.max.z].map(v => +v.toFixed(2)) });
    if (!P.hang && P.col !== false){ const sx = (w.max.x - w.min.x)/2, sz = (w.max.z - w.min.z)/2;
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(sx*2 + .5, sz*2 + .5), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: .55 }));
      sh.rotation.x = -Math.PI/2; sh.position.set((w.min.x + w.max.x)/2, w.min.y + .012, (w.min.z + w.max.z)/2); sh.renderOrder = 1; scene.add(sh); }
    if (P.col !== false && !P.hang) H.colliders.push([w.min.x + .05, w.min.z + .05, w.max.x - .05, w.max.z - .05, w.min.y, w.max.y]);
    out.loaded++;
  }).catch(e => { out.err = String(e); });
  return out;
}

// a round, soft-edged dark spot for under each piece
function blob(THREE) {
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 4, 32, 32, 32);
  gr.addColorStop(0, "rgba(0,0,0,.7)"); gr.addColorStop(.6, "rgba(0,0,0,.35)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); return t;
}
