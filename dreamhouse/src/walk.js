// local walk test: really walks (holds W, turns toward each point) and reports where it got stuck. await import("/dreamhouse/src/walk.js"); await __walk([[x, z], ...])
const key = (t, k) => window.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true }));
window.__walk = async (pts, o = {}) => { const me = __dh.me, log = []; if (o.from){ __dh.goRoom({ at: o.from, look: [o.from[0], o.from[1] + 1.6, o.from[2] - 5] }); await new Promise(r => setTimeout(r, 1400)); }
  if (o.run) key("keydown", "Shift");
  for (const p of pts){ const t0 = performance.now(); let best = 1e9, still = 0; key("keydown", "w");
    while (true){ const dx = p[0] - me.x, dz = p[1] - me.z, d = Math.hypot(dx, dz); me.yaw = Math.atan2(-dx, -dz); if (p[2] != null && Math.abs(me.y - p[2]) > .6 && d < .6){}
      if (d < .35) break; if (d < best - .05){ best = d; still = 0; } else still++; if (still > 40 || performance.now() - t0 > 25000){ key("keyup", "w"); if (o.run) key("keyup", "Shift"); return { ok: false, stuck: [+me.x.toFixed(2), +me.y.toFixed(2), +me.z.toFixed(2)], to: p, room: __dh.room, log }; }
      await new Promise(r => setTimeout(r, 50)); }
    key("keyup", "w"); log.push([+me.x.toFixed(1), +me.y.toFixed(2), +me.z.toFixed(1), __dh.room]); }
  if (o.run) key("keyup", "Shift"); return { ok: true, log }; };
// fast walk: steps the game by hand at 60 steps per simulated second, so it works even when the tab is in the background
window.__fwalk = (pts, o = {}) => { const me = __dh.me, K = __dh.keys, log = []; if (o.from){ me.x = o.from[0]; me.y = o.from[1]; me.z = o.from[2]; me.vx = me.vz = me.vy = 0; me.air = false; } __dh.set("walk");
  if (o.run) K.add("run"); K.add("f"); try { for (const p of pts){ let best = 1e9, still = 0, n = 0;
    while (true){ const dx = p[0] - me.x, dz = p[1] - me.z, d = Math.hypot(dx, dz); me.yaw = Math.atan2(-dx, -dz); if (d < .35) break; if (d < best - .02){ best = d; still = 0; } else still++;
      if (still > 90 || ++n > 6000) return { ok: false, stuck: [+me.x.toFixed(2), +me.y.toFixed(2), +me.z.toFixed(2)], to: p, room: __dh.room, log }; __dh.step(1/60); }
    log.push([+me.x.toFixed(1), +me.y.toFixed(2), +me.z.toFixed(1), __dh.room]); } return { ok: true, log }; } finally { K.delete("f"); K.delete("run"); __dh.draw && __dh.draw(); } };
