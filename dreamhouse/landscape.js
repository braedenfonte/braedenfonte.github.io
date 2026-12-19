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
