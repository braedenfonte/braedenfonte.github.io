import { furnish } from "./collection.js?v=20261218x7";
/* Furniture from free CC0 model libraries (Poly Haven), placed around the house.
   The house shell and the light in it are baked; these models are lit by the fill light and the room lights,
   sit on a soft contact shadow, and each one adds its own collider once it has loaded. */
import { GLTFLoader } from "/vendor/tiles3d.module.min.js?v=20261218x7";

const V = "?v=20261218x7";

// m: model, p: [x, y, z] of the model's floor center, ry: turn, s: scale, z: zone name (for the reflections), col: false for things you can walk through
export const PLACES = [
  /* ---------- library, west end: a reading lounge by the shelves ---------- */
  { m: "sofa_02", p: [-2.35, 0, 2.6], ry: Math.PI, z: "lib" },
  { m: "ArmChair_01", p: [-3.68, 0, .4], ry: Math.PI*.7, z: "lib" },
  { m: "ArmChair_01", p: [-.8, 0, .4], ry: -Math.PI*.7, z: "lib" },
  { m: "coffee_table_round_01", p: [-2.35, 0, 1], z: "lib" },
  { m: "Ottoman_01", p: [-2.35, 0, -.6], z: "lib" },
  { m: "side_table_01", p: [-4.1, 0, 2.9], z: "lib" },
  { m: "potted_plant_04", p: [-7.4, 0, -2.65], z: "lib" },
  /* ---------- library, middle: the existing leather sofa gets a table and chairs ---------- */
  { m: "round_wooden_table_01", p: [3, 0, -.9], z: "lib" },
  { m: "ArmChair_01", p: [.9, 0, -.9], ry: Math.PI*.5, z: "lib" },
  { m: "ArmChair_01", p: [5.1, 0, -.9], ry: -Math.PI*.5, z: "lib" },
  /* ---------- library, east end: a card table under the window ---------- */
  { m: "round_wooden_table_01", p: [9.4, 0, 1.6], z: "lib" },
  { m: "dining_chair_02", p: [9.4, 0, 2.6], ry: Math.PI, z: "lib" },
  { m: "dining_chair_02", p: [9.4, 0, .6], z: "lib" },
  { m: "dining_chair_02", p: [10.4, 0, 1.6], ry: -Math.PI/2, z: "lib" },
  { m: "dining_chair_02", p: [8.4, 0, 1.6], ry: Math.PI/2, z: "lib" },
  { m: "potted_plant_02", p: [11.5, 0, -2.6], z: "lib" },
  { m: "Chandelier_03", p: [9.4, 2.4, 1.6], z: "lib", col: false, hang: true },
  /* ---------- back hall: a sofa on the kitchen side (the east door to the pavilion walkway stays clear), a plant and a picture ---------- */
  { m: "sofa_03", p: [6.6, 0, -6.6], ry: Math.PI/2, z: "hall" },
  { m: "side_table_01", p: [6.55, 0, -8.35], z: "hall" },
  { m: "potted_plant_04", p: [11.45, 0, -8.35], z: "hall" },
  { m: "standing_picture_frame_01", p: [6.55, .62, -8.35], ry: Math.PI/2, z: "hall", col: false },
  /* ---------- upstairs bar lounge ---------- */
  { m: "coffee_table_round_01", p: [4, 3.3, -17.5], z: "lounge" },
  { m: "ArmChair_01", p: [2.4, 3.3, -18.8], ry: Math.PI*.15, z: "lounge" },
  { m: "ArmChair_01", p: [5.6, 3.3, -18.8], ry: -Math.PI*.15, z: "lounge" },
  { m: "ArmChair_01", p: [10.5, 3.3, -14.5], ry: -Math.PI*.6, z: "lounge" },
  { m: "ArmChair_01", p: [10.5, 3.3, -17.5], ry: -Math.PI*.4, z: "lounge" },
  { m: "side_table_01", p: [10.9, 3.3, -16], z: "lounge" },
  { m: "potted_plant_02", p: [11.4, 3.3, -19.3], z: "lounge" },
  /* ---------- game room ---------- */
  { m: "coffee_table_round_01", p: [9.3, -3.6, -3.2], z: "game" },
  { m: "potted_plant_04", p: [-8.4, -3.6, -7.4], z: "game" },
  /* ---------- the speakeasy: cafe tables, barrel tables, a lounge corner ---------- */
  ...[[-16.2, -14.2], [-12.6, -14.2], [-16.2, -10.6], [-12.6, -10.6]].flatMap(([x, z]) => [
    { m: "round_wooden_table_01", p: [x, -3.6, z], z: "bar" },
    { m: "dining_chair_02", p: [x, -3.6, z + .85], ry: Math.PI, z: "bar" }, { m: "dining_chair_02", p: [x, -3.6, z - .85], z: "bar" },
    { m: "dining_chair_02", p: [x + .85, -3.6, z], ry: -Math.PI/2, z: "bar" }, { m: "dining_chair_02", p: [x - .85, -3.6, z], ry: Math.PI/2, z: "bar" }]),
  { m: "wine_barrel_01", p: [-4.75, -3.6, -11.2], z: "bar" }, { m: "wine_barrel_01", p: [-4.75, -3.6, -13.6], z: "bar" },
  { m: "bar_chair_round_01", p: [-5.7, -3.6, -11.2], ry: Math.PI/2, z: "bar" }, { m: "bar_chair_round_01", p: [-5.7, -3.6, -13.6], ry: Math.PI/2, z: "bar" },
  { m: "sofa_03", p: [-6.4, -3.6, -19.25], z: "bar" }, { m: "coffee_table_round_01", p: [-6.4, -3.6, -17.9], z: "bar" },
  { m: "ArmChair_01", p: [-7.9, -3.6, -17.2], ry: Math.PI*.65, z: "bar" }, { m: "ArmChair_01", p: [-4.9, -3.6, -17.2], ry: -Math.PI*.65, z: "bar" },
  { m: "potted_plant_02", p: [-21.3, -3.6, -8.7], z: "bar" }, { m: "Chandelier_03", p: [-14.4, -.6, -12.4], z: "bar", col: false, hang: true },
  /* ---------- bedrooms: a big plant in the window corner of each room ---------- */
  { m: "potted_plant_02", p: [-40.4, 0.0, -16.3], z: "br_josh" },
  { m: "potted_plant_02", p: [-32.45, 0.0, -16.3], z: "br_braeden" },
  { m: "potted_plant_02", p: [-40.4, 3.3, -16.3], z: "br_ethan" },
  { m: "potted_plant_02", p: [-32.45, 3.3, -16.3], z: "br_owen" },
  { m: "potted_plant_02", p: [-40.4, 6.6, -16.3], z: "br_bridger" },
  { m: "potted_plant_02", p: [-32.45, 6.6, -16.3], z: "br_jess" },
];

export function placeModels({ THREE, scene, H, envFor, renderer, cam, tint, stain, places = PLACES }) {
  const loader = new GLTFLoader(), cache = new Map(), shadowTex = blob(THREE), out = { loaded: 0, total: places.length, items: [], groups: [] }, stage = new THREE.Scene(); let left = places.length;
  /* every model waits off stage until all have loaded, then their shaders are compiled and their pictures sent to the graphics card a few per frame, and only then do they appear: no hitches while walking */
  const finish = async () => { if (renderer && cam){ try { await renderer.compileAsync(stage, cam, scene); } catch (e) {} const ts = new Set(); stage.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => { for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap", "alphaMap"]) if (m[k]) ts.add(m[k]); }); }); const list = [...ts]; while (list.length){ for (const t of list.splice(0, 3)) renderer.initTexture(t); await new Promise(r => requestAnimationFrame(r)); } } for (const g of [...stage.children]) scene.add(g); out.ready = true; };
  const done = () => { if (--left === 0) finish(); };
  const load = m => { if (!cache.has(m)) cache.set(m, new Promise((ok, no) => loader.load(`/dreamhouse/models/${m}/${m}.gltf${V}`, g => ok(g.scene), undefined, no))); return cache.get(m); };
  out.inside=()=>{ out.inside=null; for (const P of places) load(P.m).then(src => {
    const g = src.clone(true); g.rotation.y = P.ry || 0; if (P.s) g.scale.setScalar(P.s); g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g), cx = (b.min.x + b.max.x)/2, cz = (b.min.z + b.max.z)/2;
    g.position.set(P.p[0] - cx, P.p[1] - (P.hang ? b.max.y - b.min.y : 0) - b.min.y, P.p[2] - cz);
    const env = envFor && envFor(P.z);
    g.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = false; o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone(); const ms = [].concat(o.material); for (const mt of ms){ if (mt.transmission > 0){ mt.transmission = 0; mt.transparent = true; mt.opacity = .3; mt.depthWrite = false; mt.needsUpdate = true; } if (env && !mt.envMap){ mt.envMap = env; mt.envMapIntensity = .35; mt.needsUpdate = true; } } });
    stage.add(g); g.updateMatrixWorld(true); const w = new THREE.Box3().setFromObject(g); g.userData.box = w; out.groups.push(g); out.items.push({ m: P.m, box: [w.min.x, w.min.y, w.min.z, w.max.x, w.max.y, w.max.z].map(v => +v.toFixed(2)) });
    if (!P.hang && P.col !== false){ const sx = (w.max.x - w.min.x)/2, sz = (w.max.z - w.min.z)/2;
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(sx*2 + .5, sz*2 + .5), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: .55 }));
      sh.rotation.x = -Math.PI/2; sh.position.set((w.min.x + w.max.x)/2, w.min.y + .012, (w.min.z + w.max.z)/2); sh.renderOrder = 1; scene.add(sh); }
    if (P.col !== false && !P.hang) H.colliders.push([w.min.x + .05, w.min.z + .05, w.max.x - .05, w.max.z - .05, w.min.y, w.max.y]);
    out.loaded++; done();
  }).catch(e => { out.err = String(e); done(); });
  };
  furnish({THREE,scene,cam,H,envFor,tint,stain,shadowTex,out,televisions:TVS});
  return out;
}

// a round, soft-edged dark spot for under each piece
function blob(THREE) {
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 4, 32, 32, 32);
  gr.addColorStop(0, "rgba(0,0,0,.7)"); gr.addColorStop(.6, "rgba(0,0,0,.35)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); return t;
}

/* Game room TV mounts. */
const BY = -3.6;
// [x, y, z, ry, width, height, channel]: ry turns the screen to face +x (PI/2), -x (-PI/2), +z (0) or -z (PI)
export const TVS = [
  [11.83, BY + 1.75, -3.2, -Math.PI/2, 2.9, 1.63, 0],                                   // the big one, in front of the couch
  [-8.83, BY + 2.05, -3.5, Math.PI/2, 1.1, .62, 2], [-5.8, BY + 2.4, 4.83, Math.PI, 1.6, .9, 1],   // beside the dartboard, and over the arcade row (clear of the tunnel panel and the stair)
  [-8.4, BY + 2.4, -7.4, Math.PI/4, 1.25, .7, 3], [11.4, BY + 2.4, -7.4, -Math.PI/4, 1.25, .7, 4], [-8.4, BY + 2.4, 4.4, Math.PI*.75, 1.25, .7, 2],   // up in the corners
  [-8.83, BY + 2.05, 1.6, Math.PI/2, 1.6, .9, 1], [-8.83, BY + 2.05, 3.6, Math.PI/2, 1.1, .62, 4],                        // west wall
  [-2.6, BY + 2.1, -7.83, 0, 1.5, .85, 3], [.2, BY + 2.1, -7.83, 0, 1.5, .85, 0], [2.9, BY + 2.1, -7.83, 0, 1.5, .85, 2], [8.6, BY + 2.1, -7.83, 0, 1.5, .85, 1],   // south wall
  [5.5, BY + 2.35, 4.83, Math.PI, 1.3, .73, 4], [8.6, BY + 2.35, 4.83, Math.PI, 1.3, .73, 3],                             // north wall, past the neon
];
/* Muted local footage is shared across screens. Pause decoding when nobody is watching. */
export function addTVs({ THREE, scene, cam, list = TVS }){
  const loader = new THREE.TextureLoader(), screens = [], channels = [], base = "/dreamhouse/media/";
  for(const [photo, clip] of [["football","lunar"],["basketball"],["football"],["basketball","globe"]]){
    const still = loader.load(base + photo + ".webp");
    still.colorSpace = THREE.SRGBColorSpace;
    still.repeat.y = .85; still.offset.y = .075;
    channels.push({still,clip});
  }
  function connect(mesh,index){
    const channel=channels[index%channels.length];
    mesh.material.map=channel.still;
    screens.push({mesh,channel}); return mesh;
  }
  function panel(x,y,z,ry,w,h,index,offset=0){
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({toneMapped:false,color:0xf0f0f0}));
    mesh.position.set(x+Math.sin(ry)*offset,y,z+Math.cos(ry)*offset); mesh.rotation.y=ry;
    scene.add(connect(mesh,index)); return mesh;
  }
  for(const [x,y,z,ry,w,h,ch] of list)panel(x,y,z,ry,w,h,ch===4?3:ch,w*.224);

  const matte = new THREE.Mesh(new THREE.PlaneGeometry(10.21,2.12),new THREE.MeshBasicMaterial({color:0x09090d})); matte.rotation.y=Math.PI/2; matte.position.set(-21.82,-1.946,-1.5); scene.add(matte);
  panel(-21.81,-1.946,-1.5,Math.PI/2,3.74,2.1,0);
  function start(c){
    const v=document.createElement("video");
    v.loop=true; v.muted=true; v.playsInline=true; v.preload="none";
    v.src=base+c.clip+".mp4"; c.video=v;
    c.tex=new THREE.VideoTexture(v); c.tex.colorSpace=THREE.SRGBColorSpace;
  }
  let acc=1;
  return {connect,step(dt){
    acc+=dt; if(acc<.25)return; acc=0;
    const eye=cam.position;
    for(const c of channels)c.wanted=false;
    for(const {mesh,channel:c} of screens){
      const p=mesh.position;
      if(mesh.visible && Math.abs(p.y-eye.y)<2.45 && eye.distanceToSquared(p)<260 && (eye.x-p.x)*Math.sin(mesh.rotation.y)+(eye.z-p.z)*Math.cos(mesh.rotation.y)>0)c.wanted=true;
      mesh.material.map=c.video?.readyState>=2?c.tex:c.still;
    }
    for(const c of channels){
      if(!c.clip)continue;
      if(c.wanted&&!document.hidden){
        if(!c.video)start(c);
        if(c.video.paused&&!c.failed)c.video.play().catch(e=>{if(e.name!=="AbortError") c.failed=true;});
      }else if(c.video&&!c.video.paused)c.video.pause();
    }
  },dispose(){
    matte.geometry.dispose();matte.material.dispose();
    for(const c of channels){
      if(c.video){c.video.pause();c.video.removeAttribute("src");c.video.load();c.tex.dispose();}
      c.still.dispose();
    }
    for(const {mesh} of screens){mesh.geometry.dispose();mesh.material.dispose();}
  }};
}

export function addPlates({ THREE, scene }) {
  const B = [["JOSH", "#fb4f14", "#111"], ["BRAEDEN", "#00338d", "#fff"], ["ETHAN", "#111", "#d4af37"], ["OWEN", "#0d9488", "#fde68a"], ["BRIDGER", "#7a1f2b", "#fff"], ["JESS", "#2563eb", "#fff"]];
  B.forEach(([n, bg, fg], i) => { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const x = c.getContext("2d"); x.fillStyle = bg; x.fillRect(0, 0, 256, 64); x.fillStyle = fg; x.font = "bold 34px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(n, 128, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(.78, .19), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.material.color.setScalar(.8);
    m.position.set(-24.425, 2.5, -5.15 + i*.96 + .48); m.rotation.y = Math.PI/2; scene.add(m); });
}
