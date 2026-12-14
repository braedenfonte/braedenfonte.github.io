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
   ["Flamenco Beach","Culebra",[-65.3195,18.3297],"A turquoise bay on Culebra’s north shore.","Take a ride from the ferry dock and explore the bay.","Flamenco Beach"],
   ["Culebrita","Playa Tortuga",[-65.2282,18.3185],"The crescent beach below Culebrita’s lighthouse.","The animation is a scenic reveal. The U.S. Fish & Wildlife Service lists access by boat.","Culebrita"]],
  [["Las Tinajas","El Yunque foothills",[-65.73098,18.27378],"Cascades and rock chutes on the Río Fajardo.","An upstream stop on the same outing as Charco Frío."],
   ["Vacía Talega","Piñones, Loíza",[-65.906,18.4503],"A crescent-shaped beach west of the rainforest.","Follow the north coast toward Piñones for a late-afternoon beach stop."]],
  [["Airport departure","Carolina",[-66.003,18.437],"Return to the airport.","Allow time for the rental car return and security.","Luis Muñoz Marín International Airport"]]
];
const $ = id => document.getElementById(id);
const stops = days.flatMap((group, day) => group.map(([title, area, coords, summary, tip, article]) => ({title, area, coords, summary, tip, article, day})));
const center = [-66.38, 18.22];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const esri = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer";
const photoCache = new Map();
const photos = {
  "Old San Juan":{"src":"https://commons.wikimedia.org/wiki/Special:FilePath/San_Juan%2C_Plaza_de_Armas_1.jpg?width=960","source":"https://commons.wikimedia.org/wiki/File:San_Juan%2C_Plaza_de_Armas_1.jpg","by":"LBM1948 · CC BY-SA 4.0"},
  "Mar Chiquita": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Mar_Chiquita_-_Manati%2C_Puerto_Rico_-_panoramio_(1).jpg/960px-Mar_Chiquita_-_Manati%2C_Puerto_Rico_-_panoramio_(1).jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Mar_Chiquita_-_Manati%2C_Puerto_Rico_-_panoramio_(1).jpg",
    "by": "Norma Arbelo Irizarry · CC BY-SA 3.0",
    "original": "https://upload.wikimedia.org/wikipedia/commons/9/93/Mar_Chiquita_-_Manati%2C_Puerto_Rico_-_panoramio_(1).jpg"
  },
  "Cueva del Indio": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Cueva_del_Indio%2C_sea_view_on_the_cave%2C_March_17th_2018.jpg/960px-Cueva_del_Indio%2C_sea_view_on_the_cave%2C_March_17th_2018.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Cueva_del_Indio%2C_sea_view_on_the_cave%2C_March_17th_2018.jpg",
    "by": "Yueyuemia · CC BY-SA 4.0",
    "original": "https://upload.wikimedia.org/wikipedia/commons/c/cf/Cueva_del_Indio%2C_sea_view_on_the_cave%2C_March_17th_2018.jpg"
  },
  "Gozalandia Falls": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Gozalandia_Falls_in_San_Sebasti%C3%A1n%2C_Puerto_Rico.jpg/960px-Gozalandia_Falls_in_San_Sebasti%C3%A1n%2C_Puerto_Rico.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Gozalandia_Falls_in_San_Sebasti%C3%A1n%2C_Puerto_Rico.jpg",
    "by": "cavenaghi9 · CC BY-SA 2.0",
    "original": "https://upload.wikimedia.org/wikipedia/commons/4/4f/Gozalandia_Falls_in_San_Sebasti%C3%A1n%2C_Puerto_Rico.jpg"
  },
  "Crash Boat": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/On_the_pier_at_Crash_Boat_Beach_in_Borinquen%2C_Aguadilla%2C_Puerto_Rico.jpg/960px-On_the_pier_at_Crash_Boat_Beach_in_Borinquen%2C_Aguadilla%2C_Puerto_Rico.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/6/6d/On_the_pier_at_Crash_Boat_Beach_in_Borinquen%2C_Aguadilla%2C_Puerto_Rico.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:On_the_pier_at_Crash_Boat_Beach_in_Borinquen%2C_Aguadilla%2C_Puerto_Rico.jpg",
    "by": "The Eloquent Peasant · CC BY-SA 4.0"
  },
  "Rincón": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Sunset_at_Maria's_Beach_in_Rinc%C3%B3n%2C_Puerto_Rico.jpg/960px-Sunset_at_Maria's_Beach_in_Rinc%C3%B3n%2C_Puerto_Rico.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/c/c6/Sunset_at_Maria's_Beach_in_Rinc%C3%B3n%2C_Puerto_Rico.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Sunset_at_Maria's_Beach_in_Rinc%C3%B3n%2C_Puerto_Rico.jpg",
    "by": "M S · CC BY 2.0"
  },
  "Mayagüez": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Plaza_Mayaguez.jpg/960px-Plaza_Mayaguez.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Plaza_Mayaguez.jpg",
    "by": "Joseacaraballo · CC BY-SA 4.0",
    "original": "https://upload.wikimedia.org/wikipedia/commons/9/9c/Plaza_Mayaguez.jpg"
  },
  "La Parguera": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/Mangroves%2C_La_Parg%C3%BCera.jpg/960px-Mangroves%2C_La_Parg%C3%BCera.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Mangroves%2C_La_Parg%C3%BCera.jpg",
    "by": "Hiram A. Gay · Public domain",
    "original": "https://upload.wikimedia.org/wikipedia/commons/2/28/Mangroves%2C_La_Parg%C3%BCera.jpg"
  },
  "Cerro Mime": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/2_Cerro_Mime%2C_Orocovis.jpg/960px-2_Cerro_Mime%2C_Orocovis.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:2_Cerro_Mime%2C_Orocovis.jpg",
    "by": "Ligocsicnarf89 · CC BY-SA 4.0",
    "original": "https://upload.wikimedia.org/wikipedia/commons/7/7a/2_Cerro_Mime%2C_Orocovis.jpg"
  },
  "Ceiba ferry terminal": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Ferry_in_Culebra%2C_Puerto_Rico.jpg/960px-Ferry_in_Culebra%2C_Puerto_Rico.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Ferry_in_Culebra%2C_Puerto_Rico.jpg",
    "by": "Culebra ferry · Jirka Matousek · CC BY 2.0",
    "original": "https://upload.wikimedia.org/wikipedia/commons/d/d0/Ferry_in_Culebra%2C_Puerto_Rico.jpg"
  },
  "Flamenco Beach": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Playa_Flamenco.jpg/960px-Playa_Flamenco.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Playa_Flamenco.jpg",
    "by": "SuspiciousMind · CC BY-SA 4.0",
    "original": "https://upload.wikimedia.org/wikipedia/commons/2/29/Playa_Flamenco.jpg"
  },
  "Vacía Talega": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Playa_Baciatalega_20260502_113209.jpg/960px-Playa_Baciatalega_20260502_113209.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Playa_Baciatalega_20260502_113209.jpg",
    "by": "Photo & license",
    "original": "https://upload.wikimedia.org/wikipedia/commons/e/e1/Playa_Baciatalega_20260502_113209.jpg"
  },
  "Las Tinajas": {
    "src": "https://i.ytimg.com/vi/FEunC8J_Yt8/maxresdefault.jpg",
    "original": "https://i.ytimg.com/vi/FEunC8J_Yt8/hqdefault.jpg",
    "source": "https://www.youtube.com/watch?v=FEunC8J_Yt8",
    "by": "Watch the waterfall outing · PRDayTrips"
  },
  "Peña Blanca": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/Small_little_corner_in_Aguadilla_%2C_PR_-_panoramio.jpg/960px-Small_little_corner_in_Aguadilla_%2C_PR_-_panoramio.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/f/f9/Small_little_corner_in_Aguadilla_%2C_PR_-_panoramio.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Small_little_corner_in_Aguadilla_%2C_PR_-_panoramio.jpg",
    "by": "Jose L. Dominguez · CC BY-SA 3.0"
  },
  "Culebrita": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Culebrita_Island_and_Cayo_Norte%2C_Culebra_Island%2C_Puerto_Rico.jpg/960px-Culebrita_Island_and_Cayo_Norte%2C_Culebra_Island%2C_Puerto_Rico.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/e/e4/Culebrita_Island_and_Cayo_Norte%2C_Culebra_Island%2C_Puerto_Rico.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Culebrita_Island_and_Cayo_Norte%2C_Culebra_Island%2C_Puerto_Rico.jpg",
    "by": "Breezy Baldwin · CC BY 2.0"
  }
};
let mapMode = false;
let mapStarted = false;
const dayNames = ["Arrival","Waterfalls","West coast","South & mountains","Culebra","Rainforest & coast","Departure"];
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
const roadCache = new Map();
const landmark = {title:"Old San Juan", coords:[-66.11618,18.46543]};
const crossing = [[-65.246,18.324],[-65.239,18.3248],[-65.233,18.3242],[-65.229,18.3222],[-65.2282,18.3185]];
const empty = {type:"FeatureCollection",features:[]};
let routeRequest;
let frame;
let oldTownPopup;
let revealTarget;
let revealRevision = 0;
let revealedThisFlight = false;

function setOverlay(path = [], wake = []) {
  map?.getSource("active-leg")?.setData({
    type:"FeatureCollection",
    features:[...(path.length > 1 ? [line(path,false)] : []), ...(wake.length > 1 ? [line(wake,true)] : [])]
  });
}
function showMotion(label = "") {
  $("motion").textContent = label;
  $("motion").hidden = !label;
}


function button(label, click) {
  const item = document.createElement("button");
  item.type = "button";
  item.textContent = label;
  item.addEventListener("click", click);
  return item;
}

function imageFor(stop) {
  const curated = photos[stop.title];
  if (curated) return Promise.resolve(curated);
  if (!stop.article) return Promise.resolve(null);
  if (photoCache.has(stop.article)) return photoCache.get(stop.article);
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({action:"query", prop:"pageimages", piprop:"thumbnail|name", pilicense:"free", pithumbsize:"960", redirects:"1", origin:"*", format:"json", formatversion:"2", titles:stop.article});
  const request = fetch(url, {signal:AbortSignal.timeout(5500)}).then(r => r.json()).then(data => {
    const page = data.query?.pages?.[0];
    if (!page?.thumbnail || !page.pageimage) return null;
    return {src:page.thumbnail.source, source:commonsPage(page.pageimage), by:"Photo & license"};
  }).catch(() => null);
  photoCache.set(stop.article, request);
  return request;
}

function satellitePhoto([lon, lat]) {
  return esri + "/export?" + new URLSearchParams({bbox:[lon-.012,lat-.007,lon+.012,lat+.007].join(","),bboxSR:"4326",imageSR:"3857",size:"820,440",format:"jpg",f:"image"});
}

function commonsPage(file) {
  return "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file.replaceAll(" ","_"));
}

const mediaJobs = new WeakMap();
function showPhoto(stop, img = $("photo"), credit = $("credit"), onComplete = () => {}) {
  const job = {};
  mediaJobs.set(img, job);
  img.hidden = true;
  img.removeAttribute("src");
  credit.replaceChildren();
  const active = () => mediaJobs.get(img) === job && img.isConnected;
  const display = (media, aerial = false) => {
    img.onload = () => {
      if (!active()) return;
      img.hidden = false;
      const link = document.createElement("a");
      link.href = media.source;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = media.by;
      credit.replaceChildren(link);
      onComplete();
    };
    img.onerror = () => {
      if (!active() || aerial) return;
      if (media.original && img.src !== media.original) img.src = media.original;
      else fallback();
    };
    img.alt = aerial ? "Satellite view around " + stop.title : stop.title;
    img.src = media.src;
  };
  function fallback() {
    display({src:satellitePhoto(stop.coords),source:esri,by:"Satellite · Esri"},true);
  }
  imageFor(stop).then(photo => {
    if (!active()) return;
    if (photo) display(photo);
    else fallback();
  });
}

function directions(stop) {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(stop.coords.slice().reverse().join(","));
}

function renderGallery(day) {
  const gallery = $("gallery");
  const featured = [1,3,4,8,12,14,stops.length-1][day];
  const group = stops.map((stop,i) => ({stop,i})).filter(item => item.stop.day === day);
  group.sort((a,b) => Number(b.i === featured)-Number(a.i === featured));
  const cards = group.map(({stop,i}) => {
    const card = document.createElement("article");
    card.className = i === featured ? "place featured" : "place";
    const figure = document.createElement("figure");
    const img = document.createElement("img");
    img.decoding = "async";
    const credit = document.createElement("figcaption");
    figure.append(img,credit);
    const copy = document.createElement("div");
    copy.className = "copy";
    const area = document.createElement("p");
    area.className = "region";
    area.textContent = stop.area;
    const title = document.createElement("h2");
    title.textContent = stop.title;
    const text = document.createElement("p");
    text.textContent = privatePlan?.notes?.[i] || stop.tip;
    const actions = document.createElement("div");
    actions.className = "card-actions";
    const fly = button("Fly here", () => showMap(true,i));
    const route = document.createElement("a");
    route.href = directions(stop);
    route.target = "_blank";
    route.rel = "noopener";
    route.textContent = "Directions ↗";
    actions.append(fly,route);
    copy.append(area,title,text,actions);
    card.append(figure,copy);
    return {card,stop,img,credit};
  });
  gallery.replaceChildren(...cards.map(item => item.card));
  cards.forEach(({stop,img,credit}) => showPhoto(stop,img,credit));
}

function draw(updatePhoto = false) {
  const stop = stops[current];
  const dayList = $("days");
  const focusDay = dayList.contains(document.activeElement);
  dayList.replaceChildren(...days.map((_, day) => {
    const item = button("", () => select(stops.findIndex(s => s.day === day)));
    const label = document.createElement("small");
    label.textContent = privatePlan?.days[day] || "Day " + (day+1);
    item.append(label,document.createTextNode(dayNames[day]));
    item.setAttribute("aria-current", day === stop.day);
    return item;
  }));
  const selectedDay = dayList.querySelector('[aria-current="true"]');
  if (focusDay) selectedDay.focus({preventScroll:true});
  dayList.scrollLeft += Math.max(0,selectedDay.offsetLeft+selectedDay.offsetWidth-dayList.scrollLeft-dayList.clientWidth)
    || Math.min(0,selectedDay.offsetLeft-dayList.scrollLeft);
  $("stops").replaceChildren(...stops.flatMap((place, i) => {
    if (place.day !== stop.day) return [];
    const item = button(place.title, () => select(i));
    item.setAttribute("aria-current", i === current);
    return [item];
  }));
  $("region").textContent = stop.area;
  $("name").textContent = stop.title;
  $("summary").textContent = stop.summary;
  $("tip").textContent = privatePlan?.notes?.[current] || stop.tip;
  const stay = privatePlan?.stays[stop.day];
  for (const id of ["overnight","night"]) {
    $(id).hidden = !stay;
    $(id).textContent = stay ? "Overnight · " + stay : "";
  }
  $("directions").href = directions(stop);
  $("prev").disabled = current === 0;
  $("next").disabled = current === stops.length-1;
  markers.forEach((item,i) => item.setAttribute("aria-current",i === current));
  if (mapMode && updatePhoto) showPhoto(stop);
  if (!mapMode) renderGallery(stop.day);
}

function showMap(value, destination) {
  if (typeof destination === "number" && !mapStarted) current = destination;
  mapMode = value;
  $("layout").dataset.view = value ? "map" : "photos";
  $("map-panel").hidden = !value;
  $("card").hidden = !value;
  $("view").textContent = value ? "Itinerary" : "Map";
  if (value) {
    if (!mapStarted) {
      mapStarted = true;
      initMap();
    } else {
      map?.resize();
      if (typeof destination === "number") select(destination);
    }
  } else {
    setPlaying(false);
    stopCamera();
  }
  draw(true);
  window.scrollTo(0,0);
}

function hideReveal() {
  ++revealRevision;
  $("arrival-photo").hidden = true;
  $("show-photo").setAttribute("aria-expanded","false");
}

function showReveal(stop, callback = () => {}) {
  const revision = ++revealRevision;
  const pane = $("arrival-photo");
  const image = $("arrival-image");
  const caption = $("arrival-credit");
  $("arrival-name").textContent = stop.title;
  $("arrival-area").textContent = stop.area || "Plaza de Armas";
  const display = () => {
    if (revision !== revealRevision || !mapMode) return;
    pane.hidden = false;
    $("show-photo").setAttribute("aria-expanded","true");
    callback();
  };
  const cardImage = $("photo");
  if (stop === stops[current] && !cardImage.hidden && cardImage.complete && cardImage.naturalWidth) {
    mediaJobs.delete(image);
    image.alt = cardImage.alt;
    image.src = cardImage.currentSrc;
    image.hidden = false;
    caption.replaceChildren(...Array.from($("credit").childNodes,node => node.cloneNode(true)));
    display();
  } else {
    showPhoto(stop,image,caption,display);
  }
}

function finishFlight(stop = stops[current]) {
  $("skip").hidden = true;
  showMotion();
  if (!mapMode || !ready) { scheduleNext(); return; }
  if (revealedThisFlight) return;
  revealedThisFlight = true;
  revealTarget = stop;
  const token = flight;
  const reveal = () => {
    if (token !== flight) return;
    scheduleNext();
    showReveal(stop,scheduleNext);
  };
  if (reduced.matches) { reveal(); return; }
  frame = requestAnimationFrame(() => {
    if (token !== flight) return;
    map.once("moveend",reveal);
    map.easeTo({center:stop.coords,zoom:Math.min(map.getZoom()+.85,15.15),duration:740});
  });
}

function scheduleNext() {
  if (!playing) return;
  clearTimeout(timer);
  timer = setTimeout(() => current < stops.length-1 ? select(current+1,true) : setPlaying(false),4500);
}

function setPlaying(value) {
  playing = value;
  clearTimeout(timer);
  $("play").setAttribute("aria-pressed", value);
  $("play").textContent = value ? "❚❚ Pause tour" : "▶ Play tour";
}

function stopCamera() {
  const token = ++flight;
  revealedThisFlight = false;
  revealTarget = undefined;
  hideReveal();
  routeRequest?.abort();
  cancelAnimationFrame(frame);
  const lastMarker = markers.at(-1);
  if (lastMarker?.classList.contains("town")) lastMarker.setAttribute("aria-current","false");
  oldTownPopup?.remove();
  clearTimeout(timer);
  showMotion();
  setOverlay();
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

function cameraFallback(token) {
  if (token !== flight) return;
  const stop = stops[current];
  if (reduced.matches) { arrive(token,true); return; }
  showMotion("Scenic flyover");
  map.once("moveend", () => { if (flight === token) finishFlight(); });
  map.flyTo({center:stop.coords,zoom:compact()?12.1:12.65,pitch:terrain?48:0,bearing:0,duration:2300,curve:1.5});
}

function mainIsland(stop) {
  return stop.coords[0] < -65.61;
}
function roadKey(from,to) {
  return from.title + " / " + to.title;
}
async function getRoad(from, to) {
  const key = roadKey(from,to);
  if (roadCache.has(key)) return roadCache.get(key);
  const points = [from.coords];
  if (from.title === "Cueva del Indio" && to.title === "Gozalandia Falls") points.push([-66.878,18.295]);
  points.push(to.coords);
  const url = "https://routing.openstreetmap.de/routed-car/route/v1/driving/" + points.map(point => point.join(",")).join(";") + "?overview=full&geometries=geojson&steps=false";
  const controller = new AbortController();
  routeRequest = controller;
  const timeout = setTimeout(() => controller.abort(), 3600);
  try {
    const response = await fetch(url,{signal:controller.signal});
    if (!response.ok) return null;
    const geometry = (await response.json()).routes?.[0]?.geometry?.coordinates;
    if (geometry?.length > 1) roadCache.set(key,geometry);
    return geometry;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
    if (routeRequest === controller) routeRequest = undefined;
  }
}

function pathSampler(coords) {
  const distance = [0];
  for (let i = 1; i < coords.length; i++) {
    const a = coords[i-1], b = coords[i];
    distance.push(distance[i-1] + Math.hypot((b[0]-a[0])*.95,b[1]-a[1]));
  }
  const length = distance.at(-1);
  function at(progress) {
    const target = Math.max(0,Math.min(1,progress))*length;
    let low = 0, high = coords.length-1;
    while (high-low > 1) {
      const mid = (low+high)>>1;
      if (distance[mid] <= target) low = mid;
      else high = mid;
    }
    const fraction = (target-distance[low])/(distance[high]-distance[low] || 1);
    return coords[low].map((value,axis) => value + (coords[high][axis]-value)*fraction);
  }
  return {length,at};
}
function heading(a,b) {
  return Math.atan2((b[0]-a[0])*.95,b[1]-a[1])*180/Math.PI;
}
function runPath(token, coords, water = false) {
  if (token !== flight) return;
  const path = pathSampler(coords);
  if (!path.length) { cameraFallback(token); return; }
  const duration = water ? 6700 : Math.min(10500, 5200 + path.length * 8000);
  const zoom = water ? (compact()?13.1:13.65) : (path.length>.22 ? 12.35 : 13.65);
  const pitch = terrain ? (water ? 63 : 55) : 24;
  const initialBearing = heading(path.at(0),path.at(.04));
  let bearing = initialBearing;
  let startedAt;
  let lastWake = -1;
  showMotion(water ? "Culebrita · cinematic crossing" : "Following the roads");
  if (!water) setOverlay(coords);
  map.once("moveend", () => {
    if (token === flight) frame = requestAnimationFrame(step);
  });
  map.easeTo({center:path.at(0),zoom,pitch,bearing,duration:1000});
  function step(now) {
    if (token !== flight) return;
    startedAt ??= now;
    const t = Math.min(1,(now-startedAt)/duration);
    const progress = t*t*(3-2*t);
    const point = path.at(progress);
    const nextBearing = heading(path.at(progress-.012),path.at(progress+.024));
    bearing += (((nextBearing-bearing+540)%360)-180) * .11;
    const reveal = water ? Math.max(0,(progress-.64)/.36) : 0;
    map.jumpTo({center:point,zoom:zoom-.8*reveal,pitch:pitch-31*reveal,bearing});
    if (water && now-lastWake>65 && progress>.01) {
      const tail = Math.max(0,progress-.17);
      setOverlay([],Array.from({length:12},(_,i) => path.at(tail+(progress-tail)*i/11)));
      lastWake = now;
    }
    if (t < 1) frame = requestAnimationFrame(step);
    else {
      if (water) setOverlay();
      map.once("moveend", () => { if (flight === token) finishFlight(); });
      const target = stops[current];
      map.easeTo({center:target.coords,zoom:water?zoom-.8:(compact()?12.8:13.25),pitch:water?30:(terrain?45:0),bearing,duration:850});
    }
  }
}

async function select(index, fromTour = false) {
  if (!stops[index]) return;
  if (!fromTour) setPlaying(false);
  const from = stops[current];
  const token = stopCamera();
  current = index;
  const target = stops[current];
  draw(true);
  if (!mapMode || !ready) { finishFlight(); return; }
  if (reduced.matches) { arrive(token,true); return; }
  $("skip").hidden = false;
  if (target.title === "Culebrita") {
    runPath(token,crossing,true);
    return;
  }
  if (from !== target && mainIsland(from) && mainIsland(target)) {
    showMotion("Loading road route…");
    const road = await getRoad(from,target);
    if (flight !== token) return;
    if (road?.length > 1) { runPath(token,road); return; }
  }
  cameraFallback(token);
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
        "active-leg":{type:"geojson",data:empty,attribution:"Road routing © OpenStreetMap contributors · FOSSGIS"}
      },layers:[
        {id:"imagery",source:"satellite",type:"raster"},
        {id:"route",source:"active-leg",type:"line",filter:["==",["get","ferry"],false],layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#ffe5aa","line-width":3,"line-opacity":.86}},
        {id:"wake-glow",source:"active-leg",type:"line",filter:["==",["get","ferry"],true],layout:{"line-cap":"round"},paint:{"line-color":"#a9fff2","line-width":12,"line-blur":6,"line-opacity":.55}},
        {id:"wake-core",source:"active-leg",type:"line",filter:["==",["get","ferry"],true],layout:{"line-cap":"round"},paint:{"line-color":"#f3ffff","line-width":3,"line-opacity":.85}}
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
      $("show-photo").disabled = false;
      $("map-status").hidden = true;
      map.setTerrain({source:"relief",exaggeration:1.18});
      stops.forEach((stop,i) => {
        const offset = i === stops.length-1 ? [23,0] : i === 0 ? [-23,0] : [0,0];
        const pin = button("",() => select(i));
        const label = document.createElement("span");
        label.textContent = stop.title;
        pin.append(label);
        pin.className = "marker";
        pin.title = stop.title;
        pin.setAttribute("aria-label",stop.title);
        markers.push(pin);
        new maplibregl.Marker({element:pin,offset}).setLngLat(stop.coords).addTo(map);
      });
      const town = button("", () => {
        setPlaying(false);
        const token = stopCamera();
        town.setAttribute("aria-current","true");
        markers.forEach(pin => pin.setAttribute("aria-current","false"));
        if (!reduced.matches) map.once("moveend", () => { if (token === flight) finishFlight(landmark); });
        map.flyTo({center:landmark.coords,zoom:14.2,pitch:terrain?42:0,duration:reduced.matches?0:1600});
        if (reduced.matches) finishFlight(landmark);
        const text = document.createElement("span");
        text.textContent = "Plaza de Armas · Old San Juan";
        oldTownPopup = new maplibregl.Popup({offset:19}).setLngLat(landmark.coords).setDOMContent(text).addTo(map);
      });
      town.className = "marker town";
      town.setAttribute("aria-label","Old San Juan · Plaza de Armas");
      const townLabel = document.createElement("span");
      townLabel.textContent = landmark.title;
      town.append(townLabel);
      new maplibregl.Marker({element:town}).setLngLat(landmark.coords).addTo(map);
      markers.push(town);
      draw();
      if (current !== 0 && stops[current].title === "Culebrita" && !reduced.matches) {
        const token = stopCamera();
        $("skip").hidden = false;
        runPath(token,crossing,true);
      } else if (!reduced.matches && mapMode) {
        const token = stopCamera();
        $("skip").hidden = false;
        map.once("moveend",() => { if (token === flight) arrive(token); });
        map.easeTo({center,zoom:islandZoom()+.35,pitch:36,bearing:14,duration:1800});
      } else if (mapMode) arrive(flight,true);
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
$("show-photo").addEventListener("click", () => {
  if (!$("arrival-photo").hidden) hideReveal();
  else showReveal(revealTarget || stops[current]);
});
$("close-photo").addEventListener("click", () => {
  hideReveal();
  $("show-photo").focus({preventScroll:true});
});
$("arrival-photo").addEventListener("keydown", event => {
  if (event.key === "Escape") $("close-photo").click();
});
$("terrain").addEventListener("click",() => {
  if (!ready) return;
  terrain = !terrain;
  $("terrain").setAttribute("aria-pressed",terrain);
  map.setTerrain(terrain ? {source:"relief",exaggeration:1.18} : null);
  if (!terrain) map.setPitch(0);
});
$("view").addEventListener("click", () => showMap(!mapMode));
showMap(true);
unlock().catch(() => {});
