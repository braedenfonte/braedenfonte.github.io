/* The bedroom wing's moving parts and buttons (geometry is in wing.js): TV pictures, roller blinds, closet walls that rise into the
   ceiling, door name plates, light scenes, each room's master remote, and the elevator. Called once from app.js:
   const wp = wingParts({...}); then wp.tools go into the "E" list, wp.step(dt, T) runs every frame. */
import { decorate } from "./decor.js?v=20261217t1";
const SCENES = {
  bright: { name: "Bright", tint: [1, 1, 1], led: [.9, .93, 1] },
  team:   { name: "Team colors" },
  chill:  { name: "Chill", tint: [.62, .5, .66], led: [.55, .25, 1] },
  party:  { name: "Party" },
  movie:  { name: "Movie", tint: [.2, .19, .24], led: [.12, .14, .42], tv: true },
  sleep:  { name: "Sleep", tint: [.06, .07, .14], led: [.04, .05, .22], blinds: true }
};
// what each TV shows until the rooms get their own stuff
const TV = { josh: ["WHO DEY", "Bengals · Sunday 1:00"], braeden: ["GO BILLS", "Bills Mafia · Sunday 1:00"], ethan: ["GAME DAY", "Army Men's Volleyball"], owen: ["SURF REPORT", "La Jolla Shores · 3-4 ft"], bridger: ["BRONCOS COUNTRY", "Kenai, Alaska · 12°F"], jess: ["STEEPLECHASE", "2x NY State Champion"] };

export function wingParts(X){
  const { THREE, scene, H, tex, mats, keep, el, S, help, me, letGo, TINT, UP, say, envFor } = X, rooms = H.wing, PI = Math.PI;
  const lerp3 = (v, t, k) => v.set(v.x + (t[0] - v.x)*k, v.y + (t[1] - v.y)*k, v.z + (t[2] - v.z)*k), hsl = (h, s, l) => { const c = new THREE.Color().setHSL(h % 1, s, l); return [c.r, c.g, c.b]; };
  const canvasTex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const hex = c => "#" + c.map(v => Math.round(Math.min(1, v)*255).toString(16).padStart(2, "0")).join("");
  // fluted wood for the closet walls
  const flute = canvasTex(512, 64, (x, w, h) => { let seed = 7; const rn = () => (seed = (seed*16807) % 2147483647)/2147483647; const n = 25, sw = w/n; for (let k = 0; k < n; k++){ const tone = .82 + rn()*.3, x0 = Math.round(k*sw); for (let i = 0; i < Math.round(sw); i++){ const g = tone*(.92 + .08*Math.sin(i*1.7 + k*3) + (rn() - .5)*.1), edge = i < 2 || i > sw - 4 ? .55 : i > sw - 6 ? .8 : 1; x.fillStyle = `rgb(${Math.round(150*g*edge)},${Math.round(108*g*edge)},${Math.round(72*g*edge)})`; x.fillRect(x0 + i, 0, 1, h); } x.fillStyle = "rgb(28,20,15)"; x.fillRect(x0 + Math.round(sw) - 3, 0, 3, h); } });   /* slatted oak: 25 slats per 1.2 m with dark reveals between */
  flute.wrapS = flute.wrapT = THREE.RepeatWrapping;
  const weave = tex.weave && tex.weave.map ? keep(tex.weave.map.clone()) : null; if (weave){ weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(16, 10); weave.needsUpdate = true; }
  const tools = [], R = {};
  for (const r of rooms){ const st = R[r.id] = { r, scene: "team", tv: false, blind: 0, blindT: 0, closet: 0, closetT: 0, U: TINT[r.zone] || { value: new THREE.Vector3(1, 1, 1) }, led: mats.get(r.zone + "|led"), ledC: new THREE.Vector3(...r.c) };
    // TV picture
    const [big, small] = TV[r.id] || [r.name.toUpperCase(), ""];
    const tvT = canvasTex(1024, 576, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#05060a"); g.addColorStop(1, hex(r.c.map(v => v*.55))); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < 9; i++){ x.beginPath(); x.arc(w*.82, h*.3, 60 + i*55, 0, 2*PI); x.lineWidth = 2; x.strokeStyle = "rgba(255,255,255,.06)"; x.stroke(); }
      x.fillStyle = "rgba(255,255,255,.55)"; x.font = "600 26px system-ui, sans-serif"; x.fillText("THE COMPOUND  ·  " + r.name.toUpperCase() + "'S ROOM", 56, 72); x.fillStyle = "#fff"; x.font = "900 112px system-ui, sans-serif"; x.fillText(big, 52, h*.6); x.font = "500 38px system-ui, sans-serif"; x.fillStyle = hex(r.c.map(v => Math.min(1, v*1.3 + .2))); x.fillText(small, 56, h*.6 + 64); x.fillStyle = "rgba(255,255,255,.4)"; x.fillRect(56, h - 70, w - 112, 4); x.fillStyle = hex(r.c); x.fillRect(56, h - 70, (w - 112)*.38, 4); });
    const tv = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.5, .84)), keep(new THREE.MeshBasicMaterial({ map: tvT, color: 0xdedede, transparent: true, opacity: 0 }))); tv.position.set(...r.tv); tv.rotation.y = PI; tv.visible = false; scene.add(tv); st.tvM = tv;
    // roller blind: hangs from the top of the window, scaled down as it unrolls
    const b = r.blind, bg = keep(new THREE.PlaneGeometry(b.w, b.h)); bg.translate(0, -b.h/2, 0); const blind = new THREE.Mesh(bg, keep(new THREE.MeshBasicMaterial({ color: 0x3a3c40, map: weave })));
    blind.position.set(b.x, b.y + b.h + .02, b.z); blind.scale.y = .02; scene.add(blind); st.blindM = blind; st.blindC = new THREE.Color(0x3a3c40);
    // closet wall: fluted wood, rises into the ceiling
    const c = r.closet, cm = keep(new THREE.MeshBasicMaterial({ color: 0xd8c4ae, map: flute })), cw = new THREE.Mesh(keep(new THREE.BoxGeometry(.1, c.h, c.len)), cm); cm.map = flute.clone(); cm.map.repeat.set(c.len/1.2, 1); cm.map.needsUpdate = true; keep(cm.map);
    cw.position.set(c.x, c.y + c.h/2, c.z); cm.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), c.y + c.h + .01)]; scene.add(cw);   /* cut off at the ceiling, so it disappears into it instead of poking out of the floor above */ st.closetM = cw; st.closetC = new THREE.Color(0xd8c4ae);
    // name plate by the door
    const np = canvasTex(512, 160, (x, w, h) => { x.fillStyle = "#0d0f14"; x.fillRect(0, 0, w, h); x.fillStyle = hex(r.c); x.fillRect(0, 0, 10, h); x.fillStyle = "#fff"; x.font = "800 74px system-ui, sans-serif"; x.fillText(r.name.toUpperCase(), 44, 104); x.fillStyle = "rgba(255,255,255,.45)"; x.font = "600 22px system-ui, sans-serif"; x.fillText(r.floor ? "2ND FLOOR" : "1ST FLOOR", 46, 140); });
    const plate = new THREE.Mesh(keep(new THREE.PlaneGeometry(.48, .15)), keep(new THREE.MeshBasicMaterial({ map: np }))); plate.position.set(r.door[0] + .95, r.y + 1.55, r.door[2] - .012); scene.add(plate);
    // buttons
    const T = (id, at, rr, label, fn, reach) => tools.push({ id: r.id + "-" + id, tool: true, at, r: rr, reach, get label(){ return typeof label === "function" ? label() : label; }, fn });
    T("remote", r.remote, .16, `${r.name}'s master remote`, () => openRemote(st));
    T("tv", r.tv, .5, () => st.tv ? "Turn the TV off" : "Turn the TV on", () => setTV(st, !st.tv));
    T("blind", [b.x, b.y + .7, b.z + .05], .6, () => st.blindT ? "Raise the blinds" : "Lower the blinds", () => { st.blindT = st.blindT ? 0 : 1; S.tone(220, 160, .6, .03, "sawtooth"); }, 3);
    T("closet", [c.x, c.y + 1.4, c.z], .7, () => st.closetT ? "Close the closet" : "Open the closet", () => setCloset(st, !st.closetT), 2.2);
  }
  // elevator buttons, one on each floor
  // the glass lift lives in sportsapp.js now (a real car with floor buttons)

  function setTV(st, on){ st.tv = on; st.tvM.visible = true; S.tone(on ? 500 : 900, on ? 900 : 260, .07, .05, "square"); }
  function setCloset(st, open){ st.closetT = open ? 1 : 0; S.tone(open ? 90 : 120, open ? 140 : 70, 1.2, .06, "sawtooth"); }
  function ride(dy){ el.classList.add("fade"); S.tone(880, 880, .25, .06); setTimeout(() => { me.y = Math.round((me.y + dy)/UP)*UP; me.vx = me.vz = 0; me.x = H.lift.x + 3.6; me.z = H.lift.z; me.air = false; setTimeout(() => { el.classList.remove("fade"); S.tone(1320, 1320, .3, .05); }, 420); }, 380); }

  /* ---------- master remote ---------- */
  const pan = document.createElement("div"); pan.className = "dh-remote"; pan.hidden = true; el.appendChild(pan); let open = null;
  function openRemote(st){ open = st; letGo(); const r = st.r, b = (k, txt, on) => `<button type="button" data-k="${k}"${on ? ' class="on"' : ""}>${txt}</button>`;
    pan.style.setProperty("--c", hex(r.c)); pan.innerHTML = `<div class="dh-rh"><b>${r.name}'s room</b><button type="button" data-k="x" aria-label="Close remote">✕</button></div>
      <p>Lights</p><div class="dh-rg">${Object.entries(SCENES).map(([k, s]) => b("s:" + k, s.name, st.scene === k)).join("")}</div>
      <p>Room</p><div class="dh-rg">${b("tv", st.tv ? "TV off" : "TV on", st.tv)}${b("blind", st.blindT ? "Blinds up" : "Blinds down", st.blindT)}${b("closet", st.closetT ? "Close closet" : "Open closet", st.closetT)}${b("sound", "Surround test")}</div>`;
    pan.hidden = false; S.tone(1200, 1500, .05, .04); }
  const closeRemote = () => { pan.hidden = true; open = null; };
  pan.addEventListener("click", e => { const k = e.target.closest("button") && e.target.closest("button").dataset.k; if (!k || !open) return; const st = open;
    if (k === "x") return closeRemote(); if (k.startsWith("s:")) setScene(st, k.slice(2)); else if (k === "tv") setTV(st, !st.tv); else if (k === "blind") st.blindT = st.blindT ? 0 : 1; else if (k === "closet") setCloset(st, !st.closetT); else if (k === "sound") surround(); openRemote(st); });
  function setScene(st, k){ st.scene = k; const s = SCENES[k]; if (s.tv && !st.tv) setTV(st, true); if (s.blinds) st.blindT = 1; if (k === "bright") st.blindT = 0; S.tone(600, k === "party" ? 1600 : 800, .12, .05); }
  // a speaker check: front left, center, front right, back right, back left, then the sub
  function surround(){ [[440, 0], [520, 250], [600, 500], [520, 750], [440, 1000]].forEach(([f, ms]) => setTimeout(() => S.tone(f, f*1.01, .22, .06, "triangle"), ms)); setTimeout(() => S.tone(70, 40, .9, .3), 1300); }

  // each boy's posters, screens, easter eggs (decor.js)
  const partyUntil = {}, decor = decorate({ THREE, scene, keep, rooms, say, S, envFor, party: (id, s) => { const st = R[id]; if (!partyUntil[id]) partyUntil[id] = { was: st.scene }; partyUntil[id].t = s; st.scene = "party"; } });
  const bright = id => { const u = R[id].U.value; return Math.min(1.2, (u.x + u.y + u.z)/3); };
  /* ---------- every frame ---------- */
  let party = 0;
  function step(dt, T){ const k = Math.min(1, dt*3); party += dt; for (const id in partyUntil){ const p = partyUntil[id]; p.t -= dt; if (p.t <= 0){ R[id].scene = p.was; delete partyUntil[id]; } } decor.step(dt, T, bright);
    for (const id in R){ const st = R[id], r = st.r, s = SCENES[st.scene];
      let tint, led; if (st.scene === "team"){ tint = r.c.map(v => .55 + v*.45); led = r.c.map(v => v*1.3); } else if (st.scene === "party"){ const h = (party*.25 + r.slot*.17) % 1, p = .5 + .5*Math.sin(party*7.5); tint = hsl(h, .9, .45 + p*.12).map(v => .25 + v*.9); led = hsl(h + .5, 1, .55); } else { tint = s.tint; led = s.led; }
      lerp3(st.U.value, tint, st.scene === "party" ? Math.min(1, dt*10) : k); if (st.led){ lerp3(st.ledC, led, st.scene === "party" ? Math.min(1, dt*10) : k); st.led.color.setRGB(st.ledC.x*2, st.ledC.y*2, st.ledC.z*2); }
      const u = st.U.value, g = Math.max(.12, (u.x + u.y + u.z)/3);
      // TV fades in and out
      const m = st.tvM.material; m.opacity += ((st.tv ? 1 : 0) - m.opacity)*Math.min(1, dt*5); st.tvM.visible = m.opacity > .01;
      // blinds roll at a steady speed
      st.blind += Math.max(-dt*.6, Math.min(dt*.6, st.blindT - st.blind)); st.blindM.scale.y = .02 + st.blind*.98; st.blindM.material.color.copy(st.blindC).multiplyScalar(.5 + g*.6);
      // closet wall glides up, and stops blocking you once it's out of the way
      const was = st.closet; st.closet += Math.max(-dt*.45, Math.min(dt*.45, st.closetT - st.closet)); const e = st.closet*st.closet*(3 - 2*st.closet); st.closetM.position.y = r.closet.y + r.closet.h/2 + e*2.9; st.closetM.material.color.copy(st.closetC).multiplyScalar(.35 + g*.55);
      if (was !== st.closet || T < .1){ const c = H.colliders[r.closet.block]; c[5] = st.closet > .6 ? -99 : r.y + 2.7; }
    } }
  const panelOpen = () => !!open;
  return { tools, secrets: decor.secrets, step, panelOpen, closeRemote, rooms, R };
}
