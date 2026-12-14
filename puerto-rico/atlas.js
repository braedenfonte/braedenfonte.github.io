"use strict";
const days = [
  [["Airport","Carolina",[-66.003,18.437],"Gateway to the island","Collect your bags and head west toward Manatí.","Luis Muñoz Marín International Airport"],
   ["Mar Chiquita","Manatí",[-66.4869,18.4733],"A pocket beach framed by limestone.","Walk the cove and find a spot for sunset.","Playa Mar Chiquita"]],
  [["Cueva del Indio","Arecibo",[-66.6428,18.4945],"Limestone arches on the Atlantic coast.","Explore the views from the coastal bluffs.","Cueva del Indio"],
   ["Gozalandia Falls","San Sebastián",[-66.9843,18.3629],"Waterfalls in the western hills.","Take the inland corridor via Lares and PR-111, then turn toward PR-446.","Gozalandia Falls"]],
  [["Crash Boat","Aguadilla",[-67.1638,18.4575],"A west-coast beach with a long pier.","Explore the pier and beach before the next cove.","Crash Boat Beach"],
   ["Peña Blanca","Aguadilla",[-67.1630,18.4812],"A small cove beneath pale cliffs.","Make time for a walk along the shore."],
   ["Rincón","Puntas",[-67.2648,18.3659],"Surf on Puerto Rico’s west coast.","Start around Domes Beach and choose a break that fits the conditions.","Domes Beach"],
   ["Mayagüez","West coast",[-67.1397,18.2015],"A separate stop in the city center.","Use Plaza Colón as your starting point.","Mayagüez, Puerto Rico"]],
  [["La Parguera","Lajas",[-67.0482,17.9735],"A village on the Caribbean coast.","Launch a kayak tour to explore the mangrove cays.","La Parguera"],
   ["Charco Azul","Carite",[-66.0310,18.0914],"A forest pool on the inland drive.","This pin uses the Carite recreation area in Patillas."],
   ["Cerro Mime","Orocovis",[-66.4388,18.2466],"A peak in Puerto Rico’s central mountains.","The pin marks the summit. Check trail access separately."]],
  [["Ceiba ferry terminal","Ceiba",[-65.6366,18.2283],"The mainland ferry departure point.","Check the Culebra timetable for both legs.","Ceiba Ferry Terminal"],
   ["Flamenco Beach","Culebra",[-65.3195,18.3297],"A turquoise bay on Culebra’s north shore.","Take a ride from the ferry dock and explore the bay.","Flamenco Beach"]],
  [["El Yunque","Río Grande",[-65.7855,18.3396],"A rainforest morning in the Luquillo Mountains.","Start at El Portal and choose a trail based on access and weather.","El Yunque National Forest"],
   ["Vacía Talega","Piñones, Loíza",[-65.906,18.4503],"A crescent-shaped beach west of the rainforest.","Follow the north coast toward Piñones for a late-afternoon beach stop."]],
  [["Airport departure","Carolina",[-66.003,18.437],"Return to the airport.","Allow time for the rental car return and security.","Luis Muñoz Marín International Airport"]]
];
const $ = id => document.getElementById(id);
const stops = days.flatMap((group, day) => group.map(([title, area, coords, summary, tip, article]) => ({title, area, coords, summary, tip, article, day})));
const center = [-66.38, 18.22];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const esri = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer";
const photoCache = new Map();
const compact = () => innerWidth <= 760;
const islandZoom = () => compact() ? 6.65 : 7.55;
let current = 0;
let map;
let ready = false;
let terrain = true;
let playing = false;
let timer;
let flight = 0;
let privatePlan;
const markers = [];

function button(label, click) {
  const item = document.createElement("button");
  item.type = "button";
  item.textContent = label;
  item.addEventListener("click", click);
  return item;
}

function imageFor(stop) {
  if (!stop.article) return Promise.resolve(null);
  if (photoCache.has(stop.article)) return photoCache.get(stop.article);
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({action:"query", prop:"pageimages", pithumbsize:"900", redirects:"1", origin:"*", format:"json", formatversion:"2", titles:stop.article});
  const request = fetch(url, {signal:AbortSignal.timeout(5500)}).then(r => r.json()).then(data => data.query?.pages?.[0]?.thumbnail?.source).catch(() => null);
  photoCache.set(stop.article,request);
  return request;
}

function satellitePhoto([lon, lat]) {
  return esri + "/export?" + new URLSearchParams({bbox:[lon-.012,lat-.007,lon+.012,lat+.007].join(","),bboxSR:"4326",imageSR:"3857",size:"820,440",format:"jpg",f:"image"});
}

function showPhoto(stop) {
  const img = $("photo");
  const credit = $("credit");
  const fallback = () => {
    img.onerror = () => { img.hidden = true; credit.replaceChildren(); };
    img.alt = "Satellite view around " + stop.title;
    img.src = satellitePhoto(stop.coords);
    credit.textContent = "Satellite imagery © Esri and contributors";
  };
  img.hidden = false;
  fallback();
  imageFor(stop).then(src => {
    if (!src || stops[current] !== stop) return;
    img.hidden = false;
    img.onerror = fallback;
    img.alt = stop.title;
    img.src = src;
    const link = document.createElement("a");
    link.href = "https://en.wikipedia.org/wiki/" + encodeURIComponent(stop.article.replaceAll(" ","_"));
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Photo source";
    credit.replaceChildren(link);
  });
}

function draw(updatePhoto = false) {
  const stop = stops[current];
  $("days").replaceChildren(...days.map((_, day) => {
    const item = button(privatePlan?.days[day] || "Day " + (day+1), () => select(stops.findIndex(s => s.day === day)));
    item.setAttribute("aria-current", day === stop.day);
    return item;
  }));
  $("stops").replaceChildren(...stops.flatMap((place, i) => {
    if (place.day !== stop.day) return [];
    const item = button(place.title, () => select(i));
    item.setAttribute("aria-current", i === current);
    return [item];
  }));
  $("days").querySelector('[aria-current="true"]')?.scrollIntoView({block:"nearest",inline:"nearest"});
  $("region").textContent = stop.area;
  $("name").textContent = stop.title;
  $("summary").textContent = stop.summary;
  $("tip").textContent = privatePlan?.notes?.[current] || stop.tip;
  const stay = privatePlan?.stays[stop.day];
  $("overnight").hidden = !stay;
  $("overnight").textContent = stay ? "Overnight in " + stay : "";
  $("directions").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(stop.coords.slice().reverse().join(","));
  $("prev").disabled = current === 0;
  $("next").disabled = current === stops.length-1;
  markers.forEach((item,i) => item.setAttribute("aria-current",i === current));
  if (updatePhoto) showPhoto(stop);
}

function finishFlight() {
  $("skip").hidden = true;
  if (!playing) return;
  clearTimeout(timer);
  timer = setTimeout(() => current < stops.length-1 ? select(current+1, true) : setPlaying(false), 4400);
}

function setPlaying(value) {
  playing = value;
  clearTimeout(timer);
  $("play").setAttribute("aria-pressed", value);
  $("play").textContent = value ? "❚❚ Pause tour" : "▶ Play tour";
}

function stopCamera() {
  const token = ++flight;
  clearTimeout(timer);
  if (map) map.stop();
  $("skip").hidden = true;
  return token;
}

function arrive(token, instant = false) {
  if (token !== flight || !ready) return;
  const stop = stops[current];
  const view = {center:stop.coords, zoom:compact()?12.1:12.65, pitch:terrain?53:0, bearing:terrain?-18:0};
  if (instant || reduced.matches) {
    map.jumpTo(view);
    finishFlight();
    return;
  }
  map.once("moveend", () => { if (flight === token) finishFlight(); });
  map.flyTo({...view,duration:2250,curve:1.15});
}

function select(index, fromTour = false) {
  if (!stops[index]) return;
  if (!fromTour) setPlaying(false);
  const token = stopCamera();
  current = index;
  draw(true);
  if (!ready) { finishFlight(); return; }
  if (reduced.matches) { arrive(token,true); return; }
  $("skip").hidden = false;
  map.once("moveend", () => {
    if (flight === token) requestAnimationFrame(() => arrive(token));
  });
  map.easeTo({center,zoom:islandZoom(),pitch:terrain?18:0,bearing:0,duration:1150});
}

function line(coords, ferry = false) {
  return {type:"Feature",properties:{ferry},geometry:{type:"LineString",coordinates:coords}};
}

function initMap() {
  try {
    map = new maplibregl.Map({container:"map",center,zoom:islandZoom()-.7,pitch:0,maxZoom:17,maxPitch:66,
      style:{version:8,sources:{
        satellite:{type:"raster",tiles:[esri+"/tile/{z}/{y}/{x}"],tileSize:256,maxzoom:18,attribution:"Imagery © Esri, Maxar, Earthstar Geographics and contributors"},
        relief:{type:"raster-dem",tiles:["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],tileSize:256,maxzoom:14,encoding:"terrarium",attribution:"Elevation © AWS Open Data contributors"},
        trail:{type:"geojson",data:{type:"FeatureCollection",features:[
          line([stops[2].coords,[-66.726,18.439],[-66.824,18.293],[-66.879,18.31],[-66.966,18.33],stops[3].coords]),
          line([stops[11].coords,[-65.58,18.238],[-65.41,18.267],[-65.302,18.305]],true)
        ]}}
      },layers:[
        {id:"imagery",source:"satellite",type:"raster"},
        {id:"corridor",source:"trail",type:"line",paint:{"line-color":"#ffdda1","line-width":2,"line-opacity":.9,"line-dasharray":[2,2]}}
      ]}});
    map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),"top-right");
    const userInteraction = event => {
      if (!event.originalEvent) return;
      setPlaying(false);
      stopCamera();
    };
    map.on("dragstart",userInteraction);
    map.on("rotatestart",userInteraction);
    map.on("zoomstart",userInteraction);
    map.on("load",() => {
      ready = true;
      $("map-status").hidden = true;
      map.setTerrain({source:"relief",exaggeration:1.18});
      stops.forEach((stop,i) => {
        const offset = i === stops.length-1 ? [23,0] : i === 0 ? [-23,0] : [0,0];
        const pin = button(String(stop.day+1),() => select(i));
        pin.className = "marker";
        pin.title = stop.title;
        pin.setAttribute("aria-label",stop.title);
        markers.push(pin);
        new maplibregl.Marker({element:pin,offset}).setLngLat(stop.coords).addTo(map);
      });
      draw();
      if (!reduced.matches && current === 0) {
        const token = stopCamera();
        $("skip").hidden = false;
        map.once("moveend",() => { if (token === flight) arrive(token); });
        map.easeTo({center,zoom:islandZoom()+.35,pitch:36,bearing:14,duration:1800});
      } else if (current !== 0) arrive(flight,true);
    });
    setTimeout(() => {
      if (!ready) $("map-status").textContent = "Satellite map is taking longer to load. The itinerary is ready below.";
    },8500);
  } catch {
    $("map-status").textContent = "3D map unavailable on this device. You can still explore every stop.";
  }
}

const bytes = value => Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")), c => c.charCodeAt(0));
const json = async path => {
  const response = await fetch(path,{cache:"no-store"});
  if (!response.ok) throw new Error("Trip data unavailable");
  return response.json();
};
async function aes(raw, blob) {
  const key = await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"]);
  const plain = await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes(blob.iv)},key,bytes(blob.ct));
  return JSON.parse(new TextDecoder().decode(plain));
}
async function unlock(password) {
  const vault = await json("/data/private.enc");
  let raw;
  if (password) {
    const key = await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
    raw = await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:bytes(vault.salt),iterations:vault.iter},key,256);
  } else {
    const saved = sessionStorage.getItem("bf-key") || localStorage.getItem("bf-key");
    if (!saved) return;
    raw = bytes(saved);
  }
  const privateData = await aes(raw,vault);
  const key = await crypto.subtle.importKey("jwk",privateData.finKey,{name:"RSA-OAEP",hash:"SHA-256"},false,["decrypt"]);
  const sealed = await json("./details.enc");
  privatePlan = await aes(await crypto.subtle.decrypt({name:"RSA-OAEP"},key,bytes(sealed.k)),sealed);
  draw();
  showPrivateState();
}
function showPrivateState() {
  $("details").textContent = privatePlan ? "Trip details ✓" : "Trip details";
  $("private-status").textContent = privatePlan?.range || "Unlock to see the trip dates and overnight towns.";
  $("unlock").hidden = Boolean(privatePlan);
  $("lock").hidden = !privatePlan;
}
$("details").addEventListener("click",() => {showPrivateState();$("private-dialog").showModal();});
$("unlock").addEventListener("submit",async event => {
  event.preventDefault();
  const submit = event.submitter;
  submit.disabled = true;
  try { await unlock($("password").value); }
  catch { $("private-status").textContent = "Couldn’t open the trip details. Check the website password and try again."; }
  finally { $("password").value = ""; submit.disabled = false; }
});
$("lock").addEventListener("click",() => {privatePlan = undefined;draw();showPrivateState();});
$("prev").addEventListener("click",() => select(current-1));
$("next").addEventListener("click",() => select(current+1));
$("play").addEventListener("click",() => {
  if (playing) { setPlaying(false);return; }
  setPlaying(true);
  select(current === stops.length-1 ? 0 : current,true);
});
$("overview").addEventListener("click",() => {
  setPlaying(false);
  stopCamera();
  if (ready) map.easeTo({center,zoom:islandZoom(),pitch:0,bearing:0,duration:reduced.matches?0:1000});
});
$("skip").addEventListener("click",() => arrive(stopCamera(),true));
$("terrain").addEventListener("click",() => {
  if (!ready) return;
  terrain = !terrain;
  $("terrain").setAttribute("aria-pressed",terrain);
  map.setTerrain(terrain ? {source:"relief",exaggeration:1.18} : null);
  if (!terrain) map.setPitch(0);
});
draw(true);
initMap();
unlock().catch(() => {});
