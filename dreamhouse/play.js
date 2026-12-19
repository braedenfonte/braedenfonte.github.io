import { GLTFLoader } from "/vendor/tiles3d.module.min.js?v=20261218x7";

/* A closed track sampled at short intervals. The car moves in world space.
   The closest track segment supplies the road height, curbs and lap progress. */
export function circuit(track){
  const N=560, points=Array.from({length:N},(_,i)=>track.f(i/N));
  const road=points.map(([x,y,z],i)=>{
    const [a,b,c]=points[(i+1)%N], len=Math.hypot(a-x,c-z);
    return {x,y,z,dx:(a-x)/len,dz:(c-z)/len,len};
  });
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  const state={};
  function reset(){
    const p=road[0];
    Object.assign(state,{x:p.x,z:p.z,y:p.y,heading:Math.atan2(p.dz,p.dx),v:0,turn:0,time:0,index:0,lap:0,last:0,offset:0});
  }
  reset();
  function move(dt,gas,steer,brake,assist,rc){
    const s=state, top=rc?13:18;
    if(!s.time && !gas)return;
    s.time+=dt;
    const accel=brake?0:gas*(gas*s.v<0?16:rc?9:10);
    s.v=clamp(s.v+accel*dt,-5,top);
    if(!gas||brake)s.v=Math.sign(s.v)*Math.max(0,Math.abs(s.v)-(brake?23:3)*dt);
    const a=road[(s.index%N+N+Math.round(8+Math.abs(s.v)*.9))%N];
    const desired=Math.atan2(a.z-s.z,a.x-s.x), delta=desired-s.heading;
    const correction=assist&&s.v>0?clamp(Math.atan2(Math.sin(delta),Math.cos(delta))*3.4,-2,2):0;
    s.turn+=(steer-s.turn)*(1-Math.exp(-dt*10));
    s.heading+=(s.turn*(2.95-1.05*Math.abs(s.v)/top)+correction*(1-.8*Math.abs(s.turn)))*clamp(s.v/3,-1,1)*dt;
    s.x+=Math.cos(s.heading)*dt*s.v; s.z+=Math.sin(s.heading)*dt*s.v;
    let best=Infinity, next=s.index, line;
    for(let i=s.index-9;i<=s.index+9;i++){
      const p=road[(i%N+N)%N], x=s.x-p.x,z=s.z-p.z;
      const t=clamp(x*p.dx+z*p.dz,0,p.len);
      const dist=(x-p.dx*t)**2+(z-p.dz*t)**2;
      if(dist<best){best=dist;next=i;line=p;}
    }
    s.index=next; s.y=line.y;
    const lateral=(s.z-line.z)*line.dx-(s.x-line.x)*line.dz;
    const limit=rc?3:2.72;
    s.offset=clamp(lateral,-limit,limit);
    if(Math.abs(lateral)>limit){
      s.x+=(lateral-s.offset)*line.dz; s.z-=(lateral-s.offset)*line.dx;
      s.v*=Math.exp(-dt*3.3);
    }
    if(next>=(s.lap+1)*N){s.lap++;s.last=s.time;s.time=0.00001;return true;}
    return false;
  }
  return {state,move,reset,length:N};
}

export function playControls({THREE,scene,H,el,cam,me,S,keys,keep,letGo,closeRooms,say,help,ACT,setMode,mode,quality,lookSpeed,lis}){
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem("compound-"+key))??fallback;}catch{return fallback;}};
  const save=(key,value)=>{try{localStorage.setItem("compound-"+key,JSON.stringify(value));}catch{}};
  const prefs={brightness:120,graphics:"auto",fps:false,assist:true,ghost:true,pink:true,...read("preferences",{})};
  const $=q=>el.querySelector(q);
  el.insertAdjacentHTML("beforeend",`
    <button class="dh-b dh-play">Play &amp; settings</button>
    <output class="dh-rate" hidden></output>
    <section class="dh-panel" hidden aria-label="Play and settings">
      <header>Play &amp; settings<button data-back>Done</button></header>
      <div class="dh-actions"><button data-race="rc">RC car</button><button data-race="kart">Go-kart</button><button data-shot="sim">Golf challenge</button><button data-shot="range">Target practice</button></div>
      <h3>House controls</h3>
      <div class="dh-actions"><button data-switch="hearth">Fireplace</button><button data-switch="tv">Great room TV</button><button data-switch="bubbles">Spa jets</button><button data-pink>Rose sunset</button><button data-switch="court">Open court roof</button><button data-reset-prefs>Reset settings</button></div>
      <h3>Display &amp; controls</h3>
      <label>Brightness <input type="range" min="80" max="165" step="5" data-setting="brightness"><output></output></label>
      <label>Look speed <input type="range" min=".4" max="3.2" step=".1" data-setting="look"><output></output></label>
      <label>Graphics<select data-setting="graphics"><option value="auto">Adaptive</option><option value="fast">Performance</option><option value="high">Quality</option></select></label>
      <label>Personal best ghost<input type="checkbox" data-setting="ghost"></label>
      <label>Show FPS<input type="checkbox" data-setting="fps"></label>
      <label>Steering assist<input type="checkbox" data-setting="assist"></label>
    </section>
    <section class="dh-gamepad" hidden>
      <div class="dh-toolbar"><button data-leave>Exit</button><button data-reset>Restart</button><button data-view>Camera</button><button data-assist>Assist</button></div>
      <output class="dh-timing"></output>
      <svg class="dh-track" viewBox="33 -33 39 74" aria-label="Track position"><path/><circle r="1.6" fill="#68e7ff"/><circle r="1.9" fill="#ffbf86"/></svg>
      <div class="dh-wheel"><button data-drive="l" aria-label="Left">◀</button><button data-drive="r" aria-label="Right">▶</button><button data-drive="b">Reverse</button><button data-drive="f">Gas</button></div>
      <div class="dh-bull" hidden></div><div class="dh-cross" hidden>+</div><div class="dh-flightball" hidden></div>
      <div class="dh-skill"><p></p><div><i></i><b></b></div><button data-hit></button></div>
    </section>`);
  const panel=$(".dh-panel"),pad=$(".dh-gamepad"),label=$(".dh-timing"),rate=$(".dh-rate"),touch=new Set();
  const race=circuit(H.kart), pos=race.state;
  const map=$(".dh-track"),line=map.firstElementChild,dot=map.lastElementChild,pace=dot.previousElementSibling;
  line.setAttribute("d",Array.from({length:160},(_,i)=>{const [x,,z]=H.kart.f(i/160);return (i?"L":"M")+x+" "+z;}).join("")+"Z");
  const marker=(node,x,z)=>{node.setAttribute("cx",x);node.setAttribute("cy",z);};
  let current="",car=null,camMode=0,acc=0,viewAngle=0,report=0,lastSound=0,life=0,shot=null,notice="",dead=false;
  const rc=new THREE.Group(); scene.add(rc);
  let ready=false,loading=false;
  const ghost=new THREE.Group(),ghostPaint=keep(new THREE.MeshBasicMaterial({color:0x7cf1fa,transparent:true,opacity:.37,depthWrite:false}));
  ghost.visible=false; scene.add(ghost);
  let replay=[],record=[],lastSample=-1;
  const ghostKey=()=>"ghost-"+current+(prefs.assist?"-easy":"-manual");
  function resetReplay(){
    replay=read(ghostKey(),[]);record=[];lastSample=-1;ghost.visible=false;
    ghost.clear();
    const template=current==="rc"?rc:car;
    if(!template||!replay.length||!prefs.ghost)return;
    const copy=template.clone();copy.visible=true;copy.position.set(0,0,0);copy.rotation.set(0,0,0);
    copy.traverse(m=>{if(m.isMesh)m.material=ghostPaint;});
    ghost.add(copy);
  }
  function trace(){
    const frame=pos.time*20,i=Math.floor(frame),p=replay[i],q=replay[i+1];
    if(i!==lastSample&&i<3600){lastSample=i;record.push([pos.x,pos.y,pos.z,pos.heading].map(v=>+v.toFixed(4)));}
    ghost.visible=!!(prefs.ghost&&p&&q&&pos.time>0);
    if(!ghost.visible)return;
    const blend=k=>p[k]+(q[k]-p[k])*(frame-i);
    ghost.position.set(blend(0),blend(1)+.055,blend(2));
    ghost.rotation.y=Math.PI/2-blend(3);
  }
  function loadKart(){
    loader.load("/dreamhouse/models/collection/red-go-kart.glb?v=20261217w5",g=>{
      const obj=g.scene, box=new THREE.Box3().setFromObject(obj), center=box.getCenter(new THREE.Vector3());
      obj.traverse(m=>{if(!m.isMesh)return;for(const item of [m.geometry,m.material,...Object.values(m.material).filter(t=>t?.isTexture)])dead?item.dispose():keep(item);});
      if(dead)return;
      obj.position.sub(center);obj.position.y=-box.min.y;car.clear();car.add(obj);
      car.scale.setScalar(1.76/box.getSize(center).z);
      if(current==="kart"&&!pos.time)resetReplay();
    },undefined,()=>{});
  }
  const loader=new GLTFLoader();
  function loadCar(){
    if(loading)return;loading=true;
    loader.load("/dreamhouse/models/collection/remote-control-car.glb?v=20261218x7",g=>{
      const obj=g.scene, box=new THREE.Box3().setFromObject(obj), center=box.getCenter(new THREE.Vector3());
      obj.traverse(m=>{if(!m.isMesh)return;for(const item of [m.geometry,m.material,...Object.values(m.material).filter(t=>t?.isTexture)])dead?item.dispose():keep(item);});
      if(dead)return;
      obj.position.sub(center);obj.position.y=-box.min.y;rc.add(obj);
      rc.scale.setScalar(.9/box.getSize(center).z);ready=true;if(current==="rc"&&!pos.time)resetReplay();
    },undefined,()=>{loading=false;if(!dead)say("RC model unavailable. Using the kart body.");});
  }
  rc.visible=false;
  const held=k=>keys.has(k)||touch.has(k);
  function apply(){
    for(const input of panel.querySelectorAll("[data-setting]")){
      const k=input.dataset.setting, value=k==="look"?lookSpeed():prefs[k];
      if(input.type==="checkbox")input.checked=value;
      else {input.value=value;if(input.nextElementSibling)input.nextElementSibling.textContent=k==="look"?value.toFixed(1)+"×":value+"%";}
    }
    rate.hidden=!prefs.fps;
    $("[data-pink]").setAttribute("aria-pressed",prefs.pink);
    $("[data-assist]").textContent=prefs.assist?"Assist on":"Assist off";
    save("preferences",prefs);
  }
  panel.oninput=e=>{
    const i=e.target,k=i.dataset.setting;if(!k)return;
    if(k==="look")lookSpeed(+i.value);
    else prefs[k]=i.type==="checkbox"?i.checked:k==="graphics"?i.value:+i.value;
    if(k==="graphics")quality(prefs.graphics);
    apply();
  };
  apply();quality(prefs.graphics);
  $("[data-reset-prefs]").onclick=()=>{
    Object.assign(prefs,{brightness:120,graphics:"auto",fps:false,assist:true,pink:true,ghost:true});
    lookSpeed(1.4);apply();quality(prefs.graphics);
  };
  function pauseLook(){letGo();keys.clear();touch.clear();closeRooms();help("");say("");me.vx=me.vz=0;}
  function toggle(){
    if(mode()!=="walk"||current)return;
    panel.hidden=!panel.hidden;pauseLook();apply();for(const b of panel.querySelectorAll("[data-switch]"))b.setAttribute("aria-pressed",String(ACT.status(b.dataset.switch)));
    el.classList.toggle("configuring",!panel.hidden);
  }
  $(".dh-play").onclick=toggle;$("[data-back]").onclick=toggle;
  $("[data-pink]").onclick=()=>{prefs.pink=!prefs.pink;apply();};
  for(const b of panel.querySelectorAll("[data-switch]"))b.onclick=()=>{const k=b.dataset.switch;ACT[k]();b.setAttribute("aria-pressed",String(ACT.status(k)));};
  function exit(){
    if(!current)return;
    ghost.visible=false; current="";shot=null;pad.hidden=true;rc.visible=false;car.visible=false;
    el.classList.remove("playing-game");touch.clear();keys.clear();setMode("walk");el.focus({preventScroll:true});
  }
  const driving=()=>current==="rc"||current==="kart";
  function start(key){
    if(!current&&mode()!=="walk")return;
    pauseLook();S.start();panel.hidden=true;el.classList.remove("configuring");el.classList.add("playing-game");
    current=key;pad.hidden=false;setMode("game");el.focus({preventScroll:true});life=0;report=0;notice="";label.textContent="";
    pad.classList.toggle("skill",!driving());car.visible=rc.visible=false;
    if(driving()){
      bull.hidden=cross.hidden=flightBall.hidden=true;
      if(key==="rc"&&!ready)loadCar();
      race.reset();resetReplay();viewAngle=pos.heading;acc=0;lastSound=0;
    }else{
      if(key==="sim"){cam.position.set(4,-1.96,-11);cam.lookAt(4,-2,-19.8);}
      else {const [x,z]=H.range.line;cam.position.set(x+1.2,1.56,z+.9);cam.lookAt(x,1,z+23);}
      shot={round:0,phase:0,total:0,best:read("best-"+key,0)};prepare();
    }
  }
  const bar=$(".dh-skill div"),hit=$("[data-hit]");
  const bull=$(".dh-bull"),cross=$(".dh-cross"),flightBall=$(".dh-flightball"),point=new THREE.Vector3();
  let lineX=0,lineWidth=0;
  function projectTarget(){
    if(current!=="range")return;
    if(!shot || shot.phase===2)return;
    point.fromArray(H.range.plates[[1,3,4,2,6][shot.round]]);
    cam.lookAt(point.x*.74+cam.position.x*.26,point.y,point.z);
    cam.updateMatrixWorld();point.project(cam);
    const x=(1+point.x)*.5,y=(1-point.y)*.5;
    lineWidth=Math.min(.55,340/el.clientWidth,(x-.03)/shot.target,(.97-x)/(1-shot.target));lineX=x-shot.target*lineWidth;
    bull.style.left=(100*x)+"%";bull.style.top=cross.style.top=(100*y)+"%";
    bull.style.width=bull.style.height=2*(.075-shot.round*.009)*lineWidth*el.clientWidth+"px";
  }
  lis(window,"resize",()=>{if(current==="range"&&shot.phase!==2)requestAnimationFrame(projectTarget);});
  function prepare(){
    flightBall.hidden=true;bull.hidden=cross.hidden=current!=="range";
    shot.t=0;shot.phase=0;shot.cursor=0;
    shot.target=current==="range"?.15+((shot.round*7+3)%11)*.07:.83;
    projectTarget();
    const width=current==="range"?.15-shot.round*.018:.12;
    bar.style.setProperty("--goal",shot.target*100+"%");bar.style.setProperty("--width",width*100+"%");
    bar.hidden=false;hit.textContent=current==="range"?"Hit target":"Set power";
    $(".dh-skill p").textContent="Stop the marker in the green zone · Space or tap";
  }
  function strike(){
    if(!shot)return;
    if(shot.phase===2){if(shot.round===5)return start(current);prepare();return;}
    const error=shot.cursor-shot.target;
    if(!Number.isFinite(error))return;
    if(current!=="range"&&!shot.phase){
      shot.power=shot.cursor;shot.phase=1;shot.t=0;shot.target=.5;shot.cursor=0;
      bar.style.setProperty("--goal","50%");hit.textContent="Set direction";return;
    }
    S.hit();shot.phase=2;shot.round++;bar.hidden=true;
    shot.land=0;shot.side=error;flightBall.hidden=current==="range";
    const score=current==="range"?Math.max(0,100-Math.round(Math.abs(error)*100/(.075-(shot.round-1)*.009))):Math.round(325*Math.max(0,1-Math.abs(shot.power-.83)*1.2)*Math.max(0,1-Math.abs(error)*2));
    shot.total+=score;if(current==="range"&&score)S.tone(1400,950,.32,.06,"triangle");
    $(".dh-skill p").textContent=current==="range"?(score?score+" points":"Miss"):(score+" yd carry · "+(Math.abs(error)<.06?"Fairway":error<0?"Left":"Right"));
    hit.textContent=shot.round===5?"Play again":"Next shot";
    if(shot.round===5){const id="best-"+current;shot.best=Math.max(shot.best,shot.total);save(id,shot.best);}
  }
  hit.onclick=strike;
  for(const b of panel.querySelectorAll("[data-race],[data-shot]"))b.onclick=()=>start(b.dataset.race||b.dataset.shot);
  $("[data-leave]").onclick=exit;$("[data-reset]").onclick=()=>start(current);
  $("[data-view]").onclick=()=>camMode=1-camMode;
  $("[data-assist]").onclick=()=>{prefs.assist=!prefs.assist;apply();if(driving())start(current);};
  for(const b of pad.querySelectorAll("[data-drive]")){
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch.add(b.dataset.drive);};
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>touch.delete(b.dataset.drive);
  }
  lis(window,"blur",()=>{keys.clear();touch.clear();});
  lis(document,"visibilitychange",()=>{keys.clear();touch.clear();});
  function key(k){
    if(!panel.hidden){if(k==="escape")toggle();return true;}
    if(!current){if(k==="p"&&mode()==="walk"){toggle();return true;}return false;}
    if(k==="escape")exit();
    else if(k===" "&&shot)strike();
    else if(k==="r")start(current);
    else if(k==="v")camMode=1-camMode;
    else return false;
    return true;
  }
  function step(dt){
    if(!current)return;
    life+=dt;report-=dt;
    if(shot){
      if(shot.phase===2&&current==="sim"&&shot.land<1){
        const t=shot.land=Math.min(1,shot.land+dt*.9);
        flightBall.style.left=(50+shot.side*t*t*47)+"%";
        flightBall.style.top=(61-13*t-12*Math.sin(Math.PI*t)*shot.power)+"%";
        flightBall.style.transform="scale("+(1-.63*t)+")";
      }
      if(shot.phase!==2){
        shot.t+=dt;shot.cursor=1-Math.abs(1-shot.t*(1.05+shot.round*.13+shot.phase*.38)%2);
        if(current==="range")cross.style.left=(100*(lineX+lineWidth*shot.cursor))+"%";
        bar.lastElementChild.style.left=100*shot.cursor+"%";
      }
      const title=current==="range"?"Targets":"Simulator";
      if(report<=0){report=.15;label.textContent=title+" · "+Math.min(5,shot.round+(shot.phase===2?0:1))+"/5 · "+shot.total+(current==="range"?" pts":" yd")+" · Best "+shot.best;}
      return;
    }
    const throttle=Number(held("f"))-Number(held("b")),steer=Number(held("r")||held("tr"))-Number(held("l")||held("tl"));
    acc+=Math.min(dt,.08);
    while(acc>=1/120){
      if(race.move(1/120,throttle,steer,held("brake"),prefs.assist,current==="rc")){
        const id="lap-"+current+(prefs.assist?"-assisted":"");
        if(pos.last<read(id,Infinity)){save(id,pos.last);save(ghostKey(),record);}resetReplay();
        lastSound=0;notice="Lap "+pos.lap+" · "+pos.last.toFixed(2)+"s · Best "+read(id,0).toFixed(2)+"s";life=0;
        S.tone(450,1000,.3,.06,"triangle");
      }
      trace();acc-=1/120;
    }
    const mini=current==="rc"&&ready,body=mini?rc:car;
    car.visible=!mini;rc.visible=mini;
    body.position.set(pos.x,pos.y+.055,pos.z);
    body.rotation.y=Math.PI/2-pos.heading;
    const diff=pos.heading-viewAngle;
    viewAngle+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-8*dt));
    const x=Math.cos(viewAngle),z=Math.sin(viewAngle),back=camMode?4:mini?2.65:4.2;
    cam.position.set(pos.x-x*back,pos.y+(camMode?11:mini?1.57:2.27),pos.z-z*back);
    cam.lookAt(pos.x+x*(camMode?1:2.3),pos.y+.32,pos.z+z*(camMode?1:2.3));
    if(life-lastSound>.11&&Math.abs(pos.v)>1){const f=60+Math.abs(pos.v)*10;S.tone(f,f,.12,.009,"triangle");lastSound=life;}
    if(report<=0){
      report=.08;
      marker(dot,pos.x,pos.z);
      pace.style.visibility=ghost.visible?"visible":"hidden";
      if(ghost.visible)marker(pace,ghost.position.x,ghost.position.z);
      label.textContent=life<3&&notice?notice:!pos.time?"WASD or arrows · Space brakes · V changes view":(current==="rc"?"RC":"Kart")+" · "+Math.round(pos.v*3.6)+" km/h · "+pos.time.toFixed(1)+"s · "+Math.max(0,Math.floor((pos.index/race.length-pos.lap)*100))+"%";
    }
  }
  return {prefs,driving,start,step,key,exit,active:()=>!!current,bind:m=>{car=m;loadKart();},dispose(){dead=true;},fps(v){if(prefs.fps)rate.textContent=Math.round(v)+" FPS";}};
}
