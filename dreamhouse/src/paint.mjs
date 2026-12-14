/* Paints every repeating surface (brick, wood, fabric...) once into dreamhouse/tex/*.webp so visitors don't wait for it.
   node dreamhouse/src/paint.mjs <temp folder>, then: python dreamhouse/src/paint.py <temp folder>. Run again after changing the F functions in textures.js. */
import fs from "node:fs"; import { surf, SURFACES } from "../textures.js"; const out = process.argv[2];
for (const name of SURFACES){ const n = ["brick", "wood", "pave", "grass", "slate"].includes(name) ? 1024 : 512, r = surf(name, n); fs.writeFileSync(`${out}/${name}_${n}.rgba`, r.color); fs.writeFileSync(`${out}/${name}-n_${n}.rgba`, r.normal); }
