/* Meters, y up. Trees share the trunk colliders recorded by buildHouse. */
export function landscape(H,add){
  const plant=(name,x,y,z,size,yaw=0,solid=false,shadow=true)=>add([name,"out",[x,y,z],size,yaw,solid,shadow]);
  const species=["norway-spruce-tree","blue-spruce-tree","ponderosa-pine-tree","sugar-maple-tree"];
  H.trees.forEach(([x,y,z,h],i)=>{
    const kind=i%4, width=h*[.47,.46,.44,.71][kind];
    const flat=Math.abs(y+.15)<.01;
    /* Leave the lake horizon open from seated eye height on the terrace. */
    const shore=z< -36 && Math.abs(x+12)<76;
    const height=shore?Math.min(h*.76,Math.max(4.2,-y+.6+1.4*Math.sin(i))):h;
    const evergreen=shore || (kind===0 && Math.abs(x+12)<95);
    const spread=evergreen?height*(.4+.05*Math.sin(i)):width;
    plant(evergreen?"fir-tree":species[kind],x,flat?y:y-.45,z,[spread,height,spread],i*2.4,false,flat);
    /* Small stands on the hillsides break up the bare edge of the plateau. */
    if(z < -53 || Math.abs(x+14)>92 || z>92){
      const a=i*2.4, px=x+5*Math.cos(a), pz=z+5*Math.sin(a);
      plant("fir-tree",px,H.land(px,pz)-.45,pz,[height*.32,height*.78,height*.32],a,false,false);
    }
  });
  /* Foundation plantings and natural boulders, clear of the forecourt. */
  for(const [x,z,sign] of [[-26.8,12,-1],[-26.8,21,-1],[.8,12,1],[.8,21,1],[-37,8,-1],[8,8,1]]){
    const h=3.45+.66*Math.cos(x+z);
    plant("japanese-maple-tree",x+sign*2,-.15,z,[h*1.16,h,h*1.1],x);
    const tx=x+sign*2;
    H.colliders.push([tx-.15,z-.15,tx+.15,z+.15,-.15,2.6]);
    plant("mossy-boulder",x+sign*.45,-.32,z+.45,[1.32,.88,1],z);
    for(let i=0;i<6;i++){
      const a=i*1.04,w=1.05+.24*Math.sin(z+i);
      plant(["pink-azalea-bush","sword-fern-plant","round-green-bush","flowering-hydrangea-shrub"][i%4],x+sign*(1.75+Math.cos(a)*1.54),-.15,z+Math.sin(a)*1.45,[w,w*.8,w],a+x);
    }
  }
  /* A staggered border along the outer approach, beyond the loop drive. */
  for(const [x,z] of [[-31,25],[-34,33],[12,27],[9,17],[-42,14],[-45,27]]){
    const h=6.5+2*Math.sin(x);
    plant("fir-tree",x,-.15,z,[h*.42,h,h*.42],z);
    H.colliders.push([x-.22,z-.22,x+.22,z+.22,-.15,3]);
    for(let j=0;j<3;j++){
      const a=x+j*2.1,w=1.1+.32*Math.cos(a);
      plant("shrub_02",x+1.48*Math.sin(a),-.15,z+1.48*Math.cos(a),[w,w*.86,w],a);
    }
  }
  for(let i=0;i<12;i++){
    const a=(i+.5)*Math.PI/6, x=-13+5.2*Math.cos(a), z=27+5.2*Math.sin(a);
    plant(i%3?"shrub_02":"flowering-hydrangea-shrub",x,-.05,z,[1.48,.93,1.48],a);
    plant("sword-fern-plant",x+.7*Math.sin(a),-.05,z-.7*Math.cos(a),[.69,.65,.69],-a);
  }
  /* Pairs of loungers share a parasol and a low side table. */
  for(const x of [-15.2,-8,-.8]){
    plant("patio-umbrella",x,-.018,-23.68,[3.22,2.83,3.22],.2);
    H.colliders.push([x-.09,-23.77,x+.09,-23.59,-.02,2.6]);
    plant("round-metal-patio-table",x,-.018,-24.92,[.68,.51,.68],0,true);
  }
  for(const [x,z] of [[-42.8,-34.8],[-42.8,-21.5],[-21,-34.7],[14.8,-34.7],[14.8,-21.6]]){
    plant("mossy-boulder",x,-.28,z,[1.55,.98,1.24],z,true,false);
    for(let i=0;i<5;i++){
      const a=i*1.257, w=.85+.21*Math.sin(x+i);
      plant(i%2?"sword-fern-plant":"flowering-hydrangea-shrub",x+.84*Math.cos(a),-.02,z+.76*Math.sin(a),[w,w*.82,w],a);
    }
  }
}
