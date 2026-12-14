import { surf } from "./textures.js?v=20261213c";
onmessage = e => { const { name, n } = e.data, r = surf(name, n); postMessage({ name, n, color: r.color, normal: r.normal }, [r.color.buffer, r.normal.buffer]); };
