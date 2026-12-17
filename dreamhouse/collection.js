/* Downloaded CC0 models. Dimensions are width, height and depth in metres before rotation.
   All copies use the same mesh and textures. The garage loads only below ground. */
import { GLTFLoader } from "/vendor/tiles3d.module.min.js?v=20261217u2";
const half = Math.PI/2, GB = -3.6;
const furniture = [
  ["metal_tool_chest","garage",[28.5,GB,10.2],[1.3,1.17,.65],-half],
  ["metal_tool_chest","garage",[-4.35,GB,16],[1.3,1.17,.65],half],
  ["flower-bouquet-in-vase","din",[4,.802,-14.6],[.4,.54,.4],0,false],
  ["stack-of-books","great",[-16.35,.498,-12.14],[.35,.16,.26],.16,false],
  ["ceramic-flower-vase","great",[-16.35,.498,-12.91],[.16,.29,.16],0,false],
  ["modern-floor-lamp","great",[-13.64,.026,-15.33],[.48,1.68,.48],0],
  ["beige-three-seat-sofa","great",[-13.6,.026,-12.5],[3.25,1.07,1.15],-half],
  ...[-1,1].map(s=>["beige-three-seat-sofa","great",[-16.1,.026,-12.5+s*2.66],[3.5,1.07,1.14],s>0?Math.PI:0]),
  ["wooden-coffee-table","great",[-16.35,.026,-12.5],[2.05,.47,1.12],half],
  ...[-18.5,-15.5].map(x=>["leather-armchair","great",[x,0,-18.2],[1.18,.95,1.04],Math.PI]),
  ["tufted-leather-sofa","glounge",[33.4,GB+.032,21],[3.65,1.07,1.15],-half,false],
  ["tufted-leather-sofa","game",[7.45,GB,-3.2],[3.85,1.08,1.1],half,false],
  ["squat-rack","gym",[33.6,0,1],[1.82,2.26,1.55],-half],
  ["dumbbell-rack","gym",[35.35,0,4.4],[2.24,1.16,.73],-half],
  ["adjustable-weight-bench","gym",[29.5,.025,1.5],[.66,1.05,1.43],0],
  ...[-1,1.3].map(z=>["gym-treadmill","gym",[23.4,0,z],[.88,1.45,1.93],half]),
  ["rowing-machine","gym",[26.5,0,4.5],[.66,.93,2.48],half],
  ...Array.from({length:6},(_,i)=>["wooden-sun-lounger","out",[-17+i*3.6,0,-24.3],[.81,.89,1.94],Math.PI]),
  ["wicker-patio-sofa","out",[10.2,0,-27.3],[3.17,1,1.05],Math.PI],
  ...Array.from({length:6},(_,i)=>[-1,1].map(s=>["upholstered-dining-chair","din",[-.1+i*1.65,0,-14.6+s*1.08],[.58,.97,.63],s>0?Math.PI:0])).flat(),
];
const fleet = [
  ["blue-sports-car",4.42,1.3],["black-luxury-car",4.78,1.48],["white-luxury-suv",4.7,1.86],
  ["red-sports-car",4.5,1.25],["yellow-sports-car",4.48,1.21],["lifted-pickup-truck",4.98,2.29],
  ["1960s-fastback-coupe",4.72,1.36],["silver-sports-car",4.54,1.25],["orange-muscle-car",4.38,1.72],
  ["green-vintage-roadster",4.12,1.36],["1990s-supercar",4.54,1.28],["purple-sports-car",4.52,1.28]
];
[0,1,3,4,5,6,0,1,2,4,5,6].forEach((bay,i)=>{
  const [name,length,height]=fleet[i], lift=i===11;
  furniture.push([name,"garage",[-5+4.5*(bay+.5),GB+(lift?1.5:0),i<6?25.6:12.6],[i===5?2.25:2.02,height,length],i<6?Math.PI:0,false,!lift]);
});

export function furnish({THREE,scene,cam,H,envFor,shadowTex,out,televisions}){
  const loader=new GLTFLoader(), cache=new Map(), queue=[], groups=[], resources=new Set();
  /* Broad contact shadows for the cars and sofas. A round shadow leaves the wheels and legs looking suspended. */
  const alpha=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
    const x=((i%64)-31.5)/32, z=((i>>6)-31.5)/32, r=(x**6+z**6)**(1/6);
    alpha[4*i+3]=Math.round(224*(1-THREE.MathUtils.smoothstep(r,.48,.96)));
  }
  const footprint=new THREE.DataTexture(alpha,64,64);
  footprint.magFilter=footprint.minFilter=THREE.LinearFilter; footprint.needsUpdate=true; resources.add(footprint);
  let stopped=false, active=0, last=-1;
  const load=name=>{
    if(!cache.has(name)) cache.set(name,loader.loadAsync(name==="metal_tool_chest" ? "/dreamhouse/models/metal_tool_chest/metal_tool_chest.gltf?v=20261217u2" : "/dreamhouse/models/collection/"+name+".glb?v=20261217u2").then(g=>g.scene).catch(e=>{cache.delete(name); throw e;}));
    return cache.get(name);
  };
  const add=([name,zone,p,size,angle,solid=true,shadow=true])=>{
    const [w,h,d]=size, side=Math.abs(Math.sin(angle))>.9, sx=(side?d:w)/2, sz=(side?w:d)/2;
    if(solid) H.colliders.push([p[0]-sx+.04,p[2]-sz+.04,p[0]+sx-.04,p[2]+sz-.04,p[1],p[1]+h]);
    queue.push({name,zone,p,size,angle,shadow,at:new THREE.Vector3(...p),attempts:0});
  };
  furniture.forEach(add);
  for(const [x,y,z,ry,w,h] of televisions){
    const offset=.12*w;
    add(["flat-screen-tv","game",[x+Math.sin(ry)*offset,y-h*.72,z+Math.cos(ry)*offset],[w*1.06,h*1.27,w*.21],ry+Math.PI,false,false]);
  }
  const place=async job=>{
    const {name,zone,p,size,angle,shadow}=job, src=await load(name);
    if(stopped)return;
    const g=new THREE.Group(), model=src.clone(true), bounds=new THREE.Box3().setFromObject(model), extent=bounds.getSize(new THREE.Vector3()), center=bounds.getCenter(new THREE.Vector3());
    const scale=new THREE.Vector3(...size).divide(extent);
    model.scale.multiply(scale); model.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z).multiply(scale));
    model.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material=o.material.clone(); resources.add(m); resources.add(o.geometry);
      for(const t of Object.values(m))if(t?.isTexture)resources.add(t);
      m.envMap=envFor(zone); m.envMapIntensity=zone==="garage"?1.45:.62;
      m.color.multiplyScalar(zone==="out"?.53:zone==="garage"?.87:.81);
    });
    g.add(model); g.position.set(...p); g.rotation.y=angle; g.name=name;
    if(shadow){
      const [w,,d]=size, broad=zone==="garage"||name.includes("sofa")||name.includes("armchair"), geo=new THREE.PlaneGeometry(w*1.45,d*1.4), mat=new THREE.MeshBasicMaterial({map:broad?footprint:shadowTex,transparent:true,depthWrite:false,opacity:zone==="garage"?1:.92});
      const shade=new THREE.Mesh(geo,mat); shade.rotation.x=-half; shade.position.y=.009; shade.renderOrder=1; g.add(shade); resources.add(geo); resources.add(mat);
    }
    g.updateMatrixWorld(true); const b=new THREE.Box3().setFromObject(model);
    g.userData.box=b; groups.push(g); out.groups.push(g); out.loaded++; out.items.push({m:name,box:[...b.min.toArray(),...b.max.toArray()]}); scene.add(g);
  };
  out.total+=queue.length;
  out.update=now=>{
    if(stopped||now-last<.12)return; last=now;
    const c=cam.position;
    const distance=j=>j.at.distanceToSquared(c);
    queue.sort((a,b)=>distance(a)-distance(b));
    for(let i=0;i<queue.length&&active<3;){
      const j=queue[i], below=j.zone==="game"||j.zone==="garage"||j.zone==="glounge";
      if((c.y<-.5)!==below||distance(j)>(below?24:32)**2){i++;continue}
      queue.splice(i,1); active++;
      place(j).catch(e=>{if(++j.attempts<3)queue.push(j);else {out.err=String(e);console.warn(j.name,e);}}).finally(()=>active--);
    }
  };
  out.dispose=()=>{stopped=true; for(const g of groups)scene.remove(g); for(const r of resources)r.dispose(); cache.clear();};
}
