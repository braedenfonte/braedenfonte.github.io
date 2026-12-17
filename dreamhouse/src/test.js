// local test helper (paste-in): opens the house directly. await import("/dreamhouse/src/test.js"); await __go(3)
const c = document.createElement("link"); c.rel = "stylesheet"; c.href = "/dreamhouse/house.css?" + Math.random(); document.head.appendChild(c);
const err = window.__err = [], w = console.error; console.error = (...a) => { err.push(a.map(String).join(" ").slice(0, 400)); w(...a); }; const t = performance.now();
const m = await import("/dreamhouse/app.js?v=20261217v3"), a = await m.open({ soundOn: () => false }); a.arrive(true);
window.__go = async i => { __dh.goRoom(__dh.ROOMS[i]); await new Promise(r => setTimeout(r, 1800)); return __dh.ROOMS[i].name + " " + __dh.room + " fps " + Math.round(__dh.fps) + " errors " + err.length; };
// stand at x, y, z and face a point
window.__at = async (x, y, z, X, Y, Z) => { __dh.goRoom({ at: [x, y, z], look: [X, Y, Z] }); await new Promise(r => setTimeout(r, 1500)); return __dh.room; };
export const ms = Math.round(performance.now() - t);
