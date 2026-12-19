import { landscape } from "./landscape.js?v=20261217x6";
import { interiors } from "./interiors.js?v=20261217x6";
/* Downloaded CC0 models. Dimensions are width, height and depth in metres before rotation.
   All copies use the same mesh and textures. The garage loads only below ground. */
import { GLTFLoader } from "/vendor/tiles3d.module.min.js?v=20261217x6";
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

export function furnish({THREE,scene,cam,H,envFor,tint,stain,shadowTex,out,televisions}){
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
    if(!cache.has(name)) cache.set(name,loader.loadAsync(name==="metal_tool_chest" ? "/dreamhouse/models/metal_tool_chest/metal_tool_chest.gltf?v=20261217x6" : "/dreamhouse/models/collection/"+name+".glb?v=20261217x6").then(g=>g.scene).catch(e=>{cache.delete(name); throw e;}));
    return cache.get(name);
  };
  const add=([name,zone,p,size,angle,solid=true,shadow=true],interior=false)=>{
    const [w,h,d]=size, side=Math.abs(Math.sin(angle))>.9, sx=(side?d:w)/2, sz=(side?w:d)/2;
    if(solid) H.colliders.push([p[0]-sx+.04,p[2]-sz+.04,p[0]+sx-.04,p[2]+sz-.04,p[1],p[1]+h]);
    queue.push({name,zone,p,size,angle,shadow,interior,at:new THREE.Vector3(...p),attempts:0});
  };
  furniture.forEach(entry=>add(entry));
  landscape(H,add);
  interiors(H,entry=>add(entry,true));
  const owen=H.wing.find(r=>r.id==="owen");
  const basement = new Set(["game","garage","glounge","bar","thr","gsim"]);
  const photo=new THREE.TextureLoader().load("/dreamhouse/media/Golf2.jpg?v=20261217x6");
  photo.colorSpace=THREE.SRGBColorSpace;
  photo.repeat.set(1,.3); photo.offset.set(0,.422);
  const projection=new THREE.Mesh(new THREE.PlaneGeometry(12.01,2.71),new THREE.MeshBasicMaterial({map:photo,toneMapped:false}));
  projection.position.set(4,-2.15,-19.797); scene.add(projection);
  resources.add(photo); resources.add(projection.geometry); resources.add(projection.material);
  const bedroomMaterials=[];
  function lightBedroom(m,job){
    const {zone,name}=job, lamp=name==="bedside-table-lamp", mark=zone==="br_owen"&&name.endsWith("-bed");
    const base=m.color.clone();
    bedroomMaterials.push({m,base,light:tint[zone]});
    if(!lamp&&!mark)return;
    /* Follow the imported duvet surface with the existing hidden mark. */
    m.customProgramCacheKey=()=>lamp?"dhLamp":"dhDuvet";
    m.onBeforeCompile=s=>{
      s.vertexShader="varying vec3 roomPoint;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nroomPoint=(modelMatrix*vec4(position,1.)).xyz;");
      s.fragmentShader="varying vec3 roomPoint;\n"+s.fragmentShader;
      if(lamp){
        s.uniforms.lampY={value:job.p[1]}; s.uniforms.lightScene=tint[zone];
        s.fragmentShader="uniform float lampY; uniform vec3 lightScene;\n"+s.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.2,.76,.39)*lightScene*smoothstep(.204,.228,roomPoint.y-lampY);");
      } else {
        s.uniforms.markCenter={value:new THREE.Vector3(...owen.stain)};s.uniforms.bedMark={value:stain};
        s.fragmentShader="uniform vec3 markCenter; uniform sampler2D bedMark;\n"+s.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\nvec2 stainUV=(roomPoint.xz-markCenter.xz)/vec2(.46,.34)+.5; vec4 decal=texture2D(bedMark,clamp(stainUV,0.,1.)); if(abs(roomPoint.y-markCenter.y)<.32 && all(lessThan(abs(stainUV-.5),vec2(.5)))) diffuseColor.rgb=mix(diffuseColor.rgb,decal.rgb,decal.a);");
      }
    };
  }
  for(const [x,y,z,ry,w,h] of televisions){
    const offset=.12*w;
    add(["flat-screen-tv","game",[x+Math.sin(ry)*offset,y-h*.72,z+Math.cos(ry)*offset],[w*1.06,h*1.27,w*.21],ry+Math.PI,false,false]);
  }
  /* One draw per shared mesh for repeated seats and shelf bottles, including their contact shadows. */
  function batch(group,job){
    const jobs=[job,...job.copies], parent=new THREE.Group();
    const inv=group.matrixWorld.clone().invert();
    const transforms=jobs.map(({p,angle,size})=>new THREE.Matrix4().makeRotationY(angle).scale(new THREE.Vector3(...size.map((v,i)=>v/job.size[i]))).setPosition(...p));
    group.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const relative=inv.clone().multiply(mesh.matrixWorld);
      const row=new THREE.InstancedMesh(mesh.geometry,mesh.material,jobs.length);
      transforms.forEach((t,i)=>row.setMatrixAt(i,t.clone().multiply(relative)));
      row.renderOrder=mesh.renderOrder; resources.add(row); parent.add(row);
    });
    parent.name=group.name;
    return parent;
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
      m.color.multiplyScalar(zone==="out"?.53:zone==="garage"?.87:zone==="thr"?.46:zone==="bar"?.58:.81);
      if(name==="japanese-maple-tree")m.color.multiply(new THREE.Color(.54,.9,.66));
      if(name==="blue-spruce-tree")m.color.multiply(new THREE.Color(.47,.68,.5));
      if(name==="sugar-maple-tree")m.color.multiply(new THREE.Color(.42,.54,.52));
      if(zone.startsWith("br_"))lightBedroom(m,job);
      if(name==="stemmed-wine-glass"){ m.transparent=true; m.opacity=.43; m.depthWrite=false; }
      if(name==="pinball-machine"||name==="retro-jukebox"||name==="arcade-claw-machine"){ m.emissiveMap=m.map; m.emissive.setScalar(.28); }
    });
    g.add(model); g.position.set(...p);
    if(name==="shortboard-surfboard"){g.rotation.order="YXZ";model.position.y-=.09;g.rotation.x=1.38;g.position.y+=1.02;} g.rotation.y=angle; g.name=name;
    if(shadow){
      const [w,,d]=size, broad=zone==="garage"||name.includes("sofa")||name.includes("armchair"), geo=new THREE.PlaneGeometry(w*1.45,d*1.4), mat=new THREE.MeshBasicMaterial({map:broad?footprint:shadowTex,transparent:true,depthWrite:false,opacity:zone==="garage"?1:name.endsWith("-tree")?.54:.92});
      const shade=new THREE.Mesh(geo,mat); shade.rotation.x=-half; shade.position.y=.009; shade.renderOrder=1; g.add(shade); resources.add(geo); resources.add(mat);
    }
    g.updateMatrixWorld(true); const b=new THREE.Box3().setFromObject(model);
    const placed=job.copies?batch(g,job):g;
    const box=job.copies?new THREE.Box3().setFromObject(placed):b;
    placed.userData.box=box; placed.userData.garden=zone==="out";
    if(job.interior)placed.userData.interior=zone;
    groups.push(placed); out.groups.push(placed); out.loaded+=1+(job.copies?.length||0);
    out.items.push({m:name,box:[...box.min.toArray(),...box.max.toArray()]}); scene.add(placed);
  };
  out.total+=queue.length;
  const batches=new Map();
  for(let i=queue.length-1;i>=0;i--){
    const j=queue[i];
    if(j.zone!=="out" && (!j.interior||!basement.has(j.zone)||!["glass-whiskey-bottle","green-wine-bottle","wooden-bar-stool","fabric-recliner-chair","upholstered-dining-chair"].includes(j.name)))continue;
    const key=[j.zone,j.name,j.shadow,...(j.zone==="out"?[Math.floor(j.p[0]/48),Math.floor(j.p[2]/48)]:j.size)].join("/");
    const first=batches.get(key);
    if(first){ (first.copies ||= []).push(j); queue.splice(i,1); }
    else batches.set(key,j);
  }
  const garden=queue.filter(j=>j.zone==="out");
  for(const job of garden)queue.splice(queue.indexOf(job),1);
  out.garden=Promise.all(garden.map(job=>place(job).catch(e=>{console.warn("Garden load failed",job.name,e);if(!stopped)queue.push(job);})));
  out.update=now=>{
    if(stopped)return;
    for(const {m,base,light} of bedroomMaterials){
      const t=light.value; m.color.setRGB(base.r*t.x,base.g*t.y,base.b*t.z); m.envMapIntensity=.62*Math.max(t.x,t.y,t.z);
    }
    if(!queue.length||now-last<.065)return; last=now;
    const c=cam.position;
    const distance=j=>j.at.distanceToSquared(c);
    /* Prefer the current room and the furniture that fills the view. */
    for (const j of queue){
      const dy=Math.abs(c.y-j.at.y);
      j.priority=distance(j)+(dy>2.8?160:0)-Math.min(4,j.size[0]*j.size[2])*12;
    }
    queue.sort((a,b)=>a.priority-b.priority);
    for(let i=0;i<queue.length&&active<3;){
      const j=queue[i], below=basement.has(j.zone);
      const radius=j.interior?(below?(j.copies?20:15):j.zone==="kitchen"?16:12):(below?24:32);
      if((c.y<-.5)!==below||distance(j)>radius**2||(j.zone.startsWith("br_")&&Math.abs(c.y-j.at.y)>3.1)){i++;continue}
      queue.splice(i,1); active++;
      place(j).catch(e=>{if(++j.attempts<3)queue.push(j);else {out.err=String(e);console.warn(j.name,e);}}).finally(()=>active--);
    }
  };
  out.dispose=()=>{stopped=true; scene.remove(projection); for(const g of groups)scene.remove(g); for(const r of resources)r.dispose(); cache.clear();};
}
