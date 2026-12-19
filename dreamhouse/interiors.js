/* Used by the imported monitor and its personalized display in decor.js. */
export function monitorMount(slot){
  return { x:.614*slot, z:.17-.084*Math.abs(slot), yaw:.31*slot };
}
/* The furniture is aligned to the same room frames as the switches, doors and remote controls.
   Each entry gives a downloaded asset, zone, floor point, dimensions, yaw, collision and contact shadow. */
export function interiors(H, add){
  const Q = Math.PI/2, B = -3.6;
  const beds = { josh:"wooden-platform-bed", braeden:"king-size-bed", ethan:"upholstered-queen-bed", owen:"king-size-bed", bridger:"wooden-platform-bed", jess:"upholstered-queen-bed" };
  for(const room of H.wing){
    const { x,z,hw,D,bx } = room.frame, bed=x+bx, lake=z-D, west=x-hw, desk=z-1.7;
    const put=(name,px,h,pz,size,yaw=0,solid=false,shadow=true)=>add([name,room.zone,[px,room.y+h,pz],size,yaw,solid,shadow]);
    if(room.id==="owen")put("shortboard-surfboard",x+1.55,.035,z-5.4,[.58,.18,2.08],-1.16,false,false);
    put(beds[room.id],bed,.155,lake+1.15,[1.97,1.17,2.21],0,false,false);
    for(const s of [-1,1]){
      put("wooden-nightstand",bed+s*1.31,0,lake+.27,[.53,.58,.44]);
      if(!(room.id==="jess" && s===1)) put("bedside-table-lamp",bed+s*1.43,.581,lake+.17,[.242,.455,.242]);
      put("bookshelf-speaker",bed+s*1.74,1.75,lake+.092,[.19,.34,.17],0,false,false);
      put("bookshelf-speaker",bed+s*1.17,0,z-.24,[.285,.54,.31],Math.PI,true);
    }
    put("soundbar-speaker",bed,.505,z-.18,[1.18,.14,.15],Math.PI);
    put("gaming-chair",west+1.21,0,desk,[.69,1.29,.72],-Q+.12,true);
    for(const s of [-1,0,1]){
      const mount=monitorMount(s);
      put("curved-gaming-monitor",west+.4-mount.z,.761,desk+mount.x,[.598,.414,.192],-Q+mount.yaw);
    }
    put("mechanical-keyboard",west+.585,.762,desk,[.442,.036,.152],Q);
    put("rgb-gaming-mouse",west+.58,.762,desk-.35,[.079,.044,.18],Q);
    put("gaming-pc-tower",west+.39,0,desk+.69,[.245,.547,.472],0);
    put("gaming-headset",west+.59,.765,desk+.48,[.175,.204,.101],Q+.25);
  }

  const kitchen=(name,x,y,z,size,yaw=0)=>add([name,"kitchen",[x,y,z],size,yaw,false]);
  kitchen("flower-bouquet-in-vase",1.72,.941,-6.59,[.38,.52,.38]);
  kitchen("wooden-knife-block",5.62,.923,-5.62,[.155,.34,.198],-Q-.35);
  kitchen("stand-mixer",3.89,.923,-8.51,[.29,.374,.39],-.41);
  kitchen("electric-toaster",-1.43,.923,-8.53,[.33,.219,.267],.12);
  kitchen("drip-coffee-maker",5.59,.923,-7.89,[.29,.411,.345],-Q+.35);
  kitchen("stovetop-tea-kettle",5.44,.942,-6.34,[.217,.237,.219],-Q);
  kitchen("tea-cup-and-saucer",-.67,.941,-5.72,[.181,.108,.18],.7);
  kitchen("wooden-cutting-board",-.48,.941,-6.46,[.377,.026,.43],-.23);
  kitchen("crusty-bread-loaf",-.47,.969,-6.47,[.225,.14,.285],-.2);
  kitchen("wicker-fruit-basket",2.63,.941,-5.98,[.36,.304,.274],.12);
  for(const x of [1,1.11]) kitchen("stemmed-wine-glass",x,.95,-5.85,[.073,.19,.073]);

  const lower=(zone,name,x,y,z,size,angle=0,solid=true,shadow=true)=>add([name,zone,[x,B+y,z],size,angle,solid,shadow]);
  /* Seat pairs leave the center aisle and both side exits clear. */
  for(let row=0;row<3;row++){
    for(const z of [-5.43,-3.99,-2.55,-.24,1.28]) lower("thr","fabric-recliner-chair",-17+row*2.3,row*.4,z,[1.032,1.18,1.23],-Q);
  }
  lower("thr","striped-popcorn-bucket",-10,1.6,4.3,[.23,.27,.23],0,false);
  for(const [i,name] of ["arcade-claw-machine","pinball-machine","retro-jukebox","pinball-machine"].entries()){
    const pin=name==="pinball-machine";
    lower("game",name,-3.8+i*1.2,0,pin?4.08:4.32,[.825,pin?1.7:1.91,pin?1.43:.91],Math.PI);
  }
  lower("game","round-dartboard",-8.78,1.73,-5.5,[.527,.527,.072],Q,false,false);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    lower("game","upholstered-dining-chair",3.5+Math.cos(a)*1.65,0,-1.5+Math.sin(a)*1.65,[.55,1,.568],-Q-a);
  }
  for(const x of [-2.5,-1,7,8.5,10]) lower("gsim","wooden-bar-stool",x,0,-8.7,[.4,.769,.4]);
  lower("gsim","golf-bag",9.44,0,-14.16,[.57,1.27,.395],-.7);
  for(let i=0;i<7;i++) lower("bar","wooden-bar-stool",-19.2+i*1.6,0,-16.9,[.438,.805,.438]);
  for(const z of [-12.5,-9.8]) lower("bar","tufted-leather-sofa",-20.9,0,z,[2.015,.99,.813],Q);
  for(const x of [-19.35,-15.6,-10.1]){
    lower("bar","glass-whiskey-bottle",x,1.122,-18,[.127,.305,.09],.32,false);
    lower("bar","stemmed-wine-glass",x+.26,1.122,-17.85,[.087,.22,.087],0,false);
  }
  lower("bar","wooden-wine-rack",-19.74,0,-19.33,[1.46,1.17,.55]);
  for(let shelf=0;shelf<3;shelf++)for(let i=0;i<16;i++){
    const wine=(i+shelf)%3===0, x=-20.1+Math.floor(i/4)*3.16+(i%4)*.34+.19*Math.sin(i*.5+shelf*2);
    lower("bar",wine?"green-wine-bottle":"glass-whiskey-bottle",x,1.233+shelf*.5,-19.478,wine?[.093,.335,.093]:[.144,.273,.098],.73*Math.sin(i*8+shelf),false,false);
  }
}
