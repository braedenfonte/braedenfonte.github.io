/* Daily brief engine (shared by every page in /present/).
   A page sets window.DECK = {title, sub, date, voice} before loading this file, and has
     <section class="slide" id="..." data-name="..." data-say="narration with [[cue]] markers">
   Narration audio: audio/<slide id>.mp3 next to the page (made by the overnight task with ElevenLabs).
   If a file is missing, the phone's own voice reads that slide instead.
   Page code hooks in with Deck.on(id, {enter, cue:{name:fn}}); see the helpers at the bottom. */
(function(){
"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const C=window.DECK||{};
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const slides=$$(".slide");
const hooks={};
let mode=null,cur=0,playing=false,speed=1,capsOn=true,run=0,nextT=null,ttsOn=false;
const store={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
speed=store.get("dk-speed",1);capsOn=store.get("dk-caps",true);

/* ---------- narration text: words, caption lines, cue positions ---------- */
function parse(raw){
  const words=[],cues=[];let chars=0;
  String(raw||"").split(/(\[\[[\w-]+\]\])/).forEach(part=>{
    const m=part.match(/^\[\[([\w-]+)\]\]$/);
    if(m){cues.push({name:m[1],at:chars});return}
    part.split(/\s+/).filter(Boolean).forEach(w=>{
      // weight = letters + a pause after punctuation, so captions keep pace with natural speech
      const wt=w.length+1+(/[.!?]$/.test(w)?7:/[,;:—–]$/.test(w)?3:0);
      words.push({w,c0:chars,wt});chars+=wt});
  });
  const total=Math.max(1,chars);
  words.forEach(x=>x.f=x.c0/total);cues.forEach(x=>x.f=x.at/total);
  // caption lines: break at sentence ends, or about every 9 words
  const lines=[];let line=[];
  words.forEach((x,i)=>{line.push(i);if(/[.!?]$/.test(x.w)||line.length>=9&&/[,;:]$/.test(x.w)||line.length>=11){lines.push(line);line=[]}});
  if(line.length)lines.push(line);
  words.forEach((x,i)=>x.line=lines.findIndex(l=>l.includes(i)));
  return {words,lines,cues,text:words.map(x=>x.w).join(" ")};
}
const N=slides.map(s=>parse(s.dataset.say));
/* real sentence timing from the audio (audio/timing.json, made by tools/brief_timing.py) */
function applyTiming(n,T){if(!T||!T.segs||!T.dur)return;
  const sents=[];let cur=[];n.words.forEach((x,i)=>{cur.push(i);if(/[.!?]$/.test(x.w)){sents.push(cur);cur=[]}});if(cur.length)sents.push(cur);
  if(sents.length!==T.segs.length)return;
  sents.forEach((idx,j)=>{const [a,b]=T.segs[j],tot=idx.reduce((s,k)=>s+n.words[k].wt,0);let acc=0;idx.forEach(k=>{n.words[k].f=(a+(b-a)*acc/tot)/T.dur;acc+=n.words[k].wt})});
  n.cues.forEach(c=>{const w=n.words.find(x=>x.c0>=c.at);c.f=w?w.f:1});n.timed=true}
fetch((C.audio||"audio/")+"timing.json",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(T=>{if(T)slides.forEach((s,i)=>applyTiming(N[i],T[s.id]))}).catch(()=>{});

/* ---------- chrome: top bar, progress, dock, notes ---------- */
document.body.insertAdjacentHTML("beforeend",`
<div id="dkBar"></div>
<div id="dkTop"><a href="/present/">Daily brief</a><span id="dkCount"></span></div>
<div id="dkDock"><div id="dkCap"></div><div id="dkCtl">
 <button id="dkPrev" aria-label="Previous slide"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg></button>
 <button id="dkPlay" aria-label="Pause"></button>
 <button id="dkNext" aria-label="Next slide"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg></button>
 <span class="sep"></span>
 <button id="dkSpd" class="txt" aria-label="Speed"></button>
 <button id="dkCC" class="txt" aria-label="Captions">CC</button>
 <button id="dkMode" class="txt" aria-label="Switch mode"></button>
</div></div>`);
const ICON={play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',pause:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>'};
slides.forEach((s,i)=>{if(!N[i].text)return;s.insertAdjacentHTML("beforeend",`<div class="dkNote"><button type="button"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h10"/></svg>What I'd say</button><p></p></div>`);
  const n=s.querySelector(".dkNote");n.querySelector("p").textContent=N[i].text;n.querySelector("button").onclick=()=>n.classList.toggle("open")});

/* ---------- opening screen ---------- */
const gate=document.createElement("div");gate.id="dkGate";
gate.innerHTML=`<p class="who">${esc(C.who||"Prepared for CDT Braeden Fonte")} · ${esc(C.date||"")}</p><h1>${esc(C.title||document.title)}</h1><p class="sub">${esc(C.sub||"")}</p>
<div class="acts"><button class="go" id="dkGo" type="button"><i><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg></i>Brief me</button><button class="read" id="dkRead" type="button">Read it myself</button></div>
<div class="wave">${Array.from({length:22},(_,i)=>`<span style="--i:${i}"></span>`).join("")}</div>
<div class="meta"><span>Briefer · ${esc(C.voice||"Alana")}</span><span>${slides.length} slides</span><span>~${C.minutes||Math.max(3,Math.round(N.reduce((a,n)=>a+n.words.length,0)/150))} min</span></div>`;
document.body.appendChild(gate);
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

/* ---------- audio ---------- */
const audio=new Audio();audio.preload="auto";audio.setAttribute("playsinline","");
const audioOk={};
function srcFor(i){return (C.audio||"audio/")+slides[i].id+".mp3"}

/* ---------- slide tracking ---------- */
let lockUntil=0;
/* the active slide is the one under the middle of the screen (works for any slide height) */
function whichSlide(){const mid=innerHeight*.5;for(let i=0;i<slides.length;i++){const r=slides[i].getBoundingClientRect();if(r.top<=mid&&r.bottom>mid)return i}return cur}
let spy=false;
function onScroll(){if(spy)return;spy=true;requestAnimationFrame(()=>{spy=false;const i=whichSlide();if(i!==cur||!slides[i].classList.contains("in"))activate(i,performance.now()<lockUntil)})}
addEventListener("scroll",onScroll,{passive:true});addEventListener("resize",onScroll);
function activate(i,byDeck){
  const prev=cur;cur=i;const s=slides[i];
  $("#dkBar").style.width=((i+1)/slides.length*100)+"%";
  $("#dkCount").textContent=String(i+1).padStart(2,"0")+" / "+String(slides.length).padStart(2,"0")+(s.dataset.name?" · "+s.dataset.name:"");
  s.classList.add("in");
  const h=hooks[s.id];
  if(h&&h.enter&&(s._entered!==true||h.replay!==false)){try{h.enter(s)}catch(e){console.error(e)}}
  s._entered=true;
  if(mode==="silent")silentCues(i);
  else if(mode==="brief"&&!byDeck&&i!==prev&&playing)playSlide(i,false);
}
function go(i,smooth=true){i=Math.max(0,Math.min(slides.length-1,i));lockUntil=performance.now()+1200;slides[i].scrollIntoView({behavior:smooth&&!reduce?"smooth":"auto",block:"start"});if(i===cur)activate(i,true)}

/* ---------- cues ---------- */
function fireCue(i,name){
  slides[i].querySelectorAll(`[data-cue="${name}"]`).forEach(el=>el.classList.add("shown"));
  const h=hooks[slides[i].id];if(h&&h.cue&&h.cue[name]){try{h.cue[name](slides[i])}catch(e){console.error(e)}}
}
function resetCues(i){slides[i].querySelectorAll("[data-cue]").forEach(el=>el.classList.remove("shown"))}
let silentTimers=[];
function silentCues(i){silentTimers.forEach(clearTimeout);silentTimers=[];
  const done=slides[i]._cuesDone||(slides[i]._cuesDone=new Set());
  N[i].cues.forEach((c,k)=>{if(done.has(c.name))return;silentTimers.push(setTimeout(()=>{done.add(c.name);fireCue(i,c.name)},reduce?0:500+k*1300))})}

/* ---------- brief mode playback ---------- */
let P=null; // what is playing now: {i, n, my, fired, tts, ttsF}
function tick(my){
  if(!P||P.my!==my||!playing)return;
  const f=P.tts?P.ttsF:(audio.duration?audio.currentTime/audio.duration:0);
  P.n.cues.forEach(c=>{if(!P.fired.has(c.name)&&f>=c.f-.004){P.fired.add(c.name);fireCue(P.i,c.name)}});
  caption(P.n,f);
  requestAnimationFrame(()=>tick(my));
}
function slideDone(my){if(!P||P.my!==my)return;P.n.cues.forEach(c=>{if(!P.fired.has(c.name)){P.fired.add(c.name);fireCue(P.i,c.name)}});caption(P.n,1.01);
  const i=P.i;nextT=setTimeout(()=>{if(P&&P.my===my&&playing)advance(i)},900)}
function playSlide(i,scroll=true){
  run++;const my=run;clearTimeout(nextT);stopTts();audio.pause();
  if(scroll)go(i);
  resetCues(i);
  P={i,n:N[i],my,fired:new Set(),tts:false,ttsF:0};
  if(!P.n.words.length){nextT=setTimeout(()=>{if(P.my===my&&playing)advance(i)},2500);return}
  const useTts=()=>{if(P.my!==my)return;P.tts=true;audioOk[i]=false;tts(P.n,my,f=>{P.ttsF=f},()=>slideDone(my));requestAnimationFrame(()=>tick(my))};
  if(audioOk[i]===false){useTts();return}
  audio.onended=()=>slideDone(my);audio.onerror=useTts;
  audio.src=srcFor(i);audio.playbackRate=speed;
  const p=audio.play();if(p&&p.catch)p.catch(err=>{if(P.my!==my)return;if(err&&err.name==="NotAllowedError"){setPlaying(false);return}useTts()});
  requestAnimationFrame(()=>tick(my));
}
function advance(i){if(i<slides.length-1)playSlide(i+1);else{setPlaying(false);P=null;$("#dkCap").classList.remove("on")}}
function setPlaying(p){playing=p;$("#dkPlay").innerHTML=p?ICON.pause:ICON.play;$("#dkPlay").setAttribute("aria-label",p?"Pause":"Play")}
function togglePlay(){
  if(mode!=="brief"){startBrief(cur);return}
  if(playing){setPlaying(false);clearTimeout(nextT);if(P&&P.tts)speechSynthesis.pause();else audio.pause();return}
  setPlaying(true);
  if(!P||P.i!==cur){playSlide(cur,false);return}
  if(P.tts){if(speechSynthesis.paused)speechSynthesis.resume();else{playSlide(cur,false);return}}
  else if(audio.ended){slideDone(P.my)}
  else audio.play();
  requestAnimationFrame(()=>tick(P.my));
}

/* captions: show the line holding the current word, light up words already spoken */
let capKey="";
function caption(n,f){
  const cap=$("#dkCap");
  if(!capsOn||mode!=="brief"){cap.classList.remove("on");return}
  if(f>1){cap.classList.remove("on");capKey="";return}
  let wi=0;for(let k=0;k<n.words.length;k++){if(n.words[k].f<=f)wi=k;else break}
  const li=n.words[wi].line,key=n.text.length+":"+li;
  if(key!==capKey){capKey=key;cap.innerHTML=n.lines[li].map(k=>`<b data-k="${k}">${esc(n.words[k].w)}</b>`).join(" ")}
  cap.querySelectorAll("b").forEach(b=>{const k=+b.dataset.k;b.style.color=k<wi?"#fff":"";b.classList.toggle("now",k===wi)});
  cap.classList.add("on");
}

/* phone/computer voice, used only when an audio file is missing */
let ttsVoice=null;
function pickVoice(){const v=speechSynthesis.getVoices().filter(x=>/^en/i.test(x.lang));
  const pref=[/Serena|Kate|Stephanie|Martha/i,/Premium|Enhanced|Natural/i,/en-GB/i,/Samantha|Ava|Aria|Google UK English Female/i];
  for(const r of pref){const m=v.find(x=>r.test(x.name)||r.test(x.lang));if(m)return m}return v[0]||null}
if("speechSynthesis" in window){speechSynthesis.onvoiceschanged=()=>{ttsVoice=pickVoice()};ttsVoice=pickVoice()}
function stopTts(){if(ttsOn&&"speechSynthesis" in window){speechSynthesis.cancel()}ttsOn=false}
function tts(n,my,onF,done){
  if(!("speechSynthesis" in window)){let t0=performance.now(),D=n.words.length/2.6*1000/speed;const step=()=>{if(my!==run)return;const f=(performance.now()-t0)/D;onF(Math.min(f,1));if(f>=1)done();else requestAnimationFrame(step)};requestAnimationFrame(step);return}
  ttsOn=true;audio.pause();
  const sents=n.text.match(/[^.!?]+[.!?]*/g)||[n.text];let off=0,k=0;const total=n.text.length;
  const next=()=>{if(my!==run)return;if(k>=sents.length){done();return}
    const s=sents[k++],base=off;off+=s.length;
    const u=new SpeechSynthesisUtterance(s.trim());if(ttsVoice)u.voice=ttsVoice;u.rate=1.02*speed;u.lang=ttsVoice?ttsVoice.lang:"en-GB";
    let t0=performance.now(),est=s.split(/\s+/).length/2.7*1000/speed,got=false;
    const est_=()=>{if(my!==run||!ttsOn)return;if(!got)onF(Math.min(base+s.length*Math.min(1,(performance.now()-t0)/est),base+s.length)/total);if(k&&ttsOn)requestAnimationFrame(est_)};
    u.onstart=()=>{t0=performance.now();requestAnimationFrame(est_)};
    u.onboundary=e=>{got=true;onF((base+e.charIndex)/total)};
    u.onend=()=>{onF(off/total);setTimeout(next,120)};u.onerror=()=>setTimeout(next,120);
    speechSynthesis.speak(u)};
  setTimeout(next,reduce?0:150);
}

/* ---------- modes ---------- */
function startBrief(i){
  mode="brief";document.body.classList.remove("silent");document.body.classList.add("brief");gate.classList.add("gone");
  setPlaying(true);$("#dkMode").textContent="READ";$("#dkMode").setAttribute("aria-label","Switch to reading mode");
  // unlock audio on phones inside the tap
  audio.src=srcFor(i);const p=audio.play();if(p&&p.catch)p.catch(()=>{});
  playSlide(i);
}
function startSilent(){
  mode="silent";run++;P=null;clearTimeout(nextT);audio.pause();stopTts();setPlaying(false);
  document.body.classList.add("silent");document.body.classList.remove("brief");gate.classList.add("gone");
  $("#dkCap").classList.remove("on");$("#dkMode").textContent="BRIEF ME";$("#dkMode").setAttribute("aria-label","Switch to brief mode");
  slides.forEach((s,i)=>{if(s.classList.contains("in"))N[i].cues.forEach(c=>fireCue(i,c.name))});
  silentCues(cur);
}
$("#dkGo").onclick=()=>startBrief(0);
$("#dkRead").onclick=startSilent;
$("#dkPlay").onclick=togglePlay;
$("#dkPrev").onclick=()=>mode==="brief"&&playing?playSlide(Math.max(0,cur-1)):go(cur-1);
$("#dkNext").onclick=()=>mode==="brief"&&playing?playSlide(Math.min(slides.length-1,cur+1)):go(cur+1);
const SPEEDS=[1,1.15,1.3,1.5];
function showSpeed(){$("#dkSpd").textContent=speed+"×"}
$("#dkSpd").onclick=()=>{speed=SPEEDS[(SPEEDS.indexOf(speed)+1)%SPEEDS.length];store.set("dk-speed",speed);audio.playbackRate=speed;showSpeed()};
$("#dkCC").onclick=()=>{capsOn=!capsOn;store.set("dk-caps",capsOn);$("#dkCC").style.opacity=capsOn?1:.45;if(!capsOn)$("#dkCap").classList.remove("on")};
$("#dkMode").onclick=()=>mode==="brief"?startSilent():startBrief(cur);
showSpeed();$("#dkCC").style.opacity=capsOn?1:.45;setPlaying(false);
addEventListener("keydown",e=>{const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;
  if(e.key===" "&&mode){e.preventDefault();togglePlay()}
  if(["ArrowDown","PageDown"].includes(e.key)){e.preventDefault();$("#dkNext").click()}
  if(["ArrowUp","PageUp"].includes(e.key)){e.preventDefault();$("#dkPrev").click()}
  if(e.key==="c"||e.key==="C")$("#dkCC").click()});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&playing&&mode==="brief")togglePlay()});

/* ---------- helpers for each day's page ---------- */
const ease={out:t=>1-Math.pow(1-t,3),inOut:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,back:t=>{const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)}};
function count(el,to,o={}){const from=o.from||0,dur=reduce?0:(o.dur||1300),d=o.dec||0,pre=o.pre||"",suf=o.suf||"",t0=performance.now();
  const f=n=>{const k=dur?Math.min(1,(n-t0)/dur):1,v=from+(to-from)*ease.out(k);el.textContent=pre+v.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d})+suf;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function canvas(c){const r=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}const g=c.getContext("2d");g.setTransform(r,0,0,r,0,0);return{g,w,h}}
function loop(slide,fn){let alive=true,t0=performance.now();const f=n=>{if(!alive)return;const r=slide.getBoundingClientRect();if(r.bottom>-50&&r.top<innerHeight+50)fn((n-t0)/1000);requestAnimationFrame(f)};requestAnimationFrame(f);return()=>{alive=false}}
window.Deck={on:(id,h)=>{hooks[id]=h},count,canvas,loop,ease,reduce,go,get mode(){return mode},get cur(){return cur},slides};

onScroll();setTimeout(onScroll,300);
})();
