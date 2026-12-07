// The system drawn in Act IV, as data: parts on five layers, what depends on what, and one request's
// route through it. The 2D drawing and the 3D scene are both built from this, so they cannot disagree.
// It is an illustration of a general shape, not the architecture of any product.

import { depth } from "@/content/acts";

/** Parts on each layer, top of the stack first. x and z run from -1 to 1 across the layer's plate. */
const LAYOUT: [number, number][][] = [
  [[-0.55, -0.45], [0.5, -0.5], [-0.4, 0.5], [0.55, 0.4]],
  [[-0.5, 0.1], [0.1, -0.45], [0.5, 0.45]],
  [[-0.7, -0.5], [0, -0.6], [0.65, -0.4], [-0.55, 0.35], [0.1, 0.25], [0.7, 0.55]],
  [[-0.75, -0.6], [-0.15, -0.7], [0.5, -0.55], [-0.6, 0.05], [0.05, 0], [0.7, 0.1], [-0.1, 0.65]],
  [[-0.6, -0.3], [0.05, -0.55], [0.6, 0.2], [-0.2, 0.5]],
];
if (LAYOUT.length !== depth.layers.length) throw new Error("system.ts: one row of parts per layer in acts.ts");

export type Part = { layer: number; x: number; z: number };
export const PARTS: Part[] = LAYOUT.flatMap((row, layer) => row.map(([x, z]) => ({ layer, x, z })));

const onLayer = (layer: number) => PARTS.map((p, i) => ({ p, i })).filter(({ p }) => p.layer === layer);
const dist = (a: Part, b: Part) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (from: Part, among: { p: Part; i: number }[], n: number) =>
  [...among].sort((a, b) => dist(from, a.p) - dist(from, b.p)).slice(0, n).map(({ i }) => i);

/** Each part depends on its two nearest neighbours a layer down; nothing below is left unreached. */
export const LINKS: [number, number][] = (() => {
  const links = new Map<string, [number, number]>();
  const add = (a: number, b: number) => links.set(`${a}-${b}`, [a, b]);
  for (let layer = 0; layer < LAYOUT.length - 1; layer++) {
    const above = onLayer(layer);
    const below = onLayer(layer + 1);
    for (const { p, i } of above) for (const j of nearest(p, below, 2)) add(i, j);
    for (const { p, i } of below) if (![...links.values()].some(([, b]) => b === i)) add(nearest(p, above, 1)[0], i);
  }
  return [...links.values()];
})();

/** One request: in at the top, one part per layer, down to storage. */
export const ROUTE: number[] = (() => {
  const route = [onLayer(0)[1].i];
  while (PARTS[route.at(-1)!].layer < LAYOUT.length - 1) route.push(LINKS.find(([a]) => a === route.at(-1))![1]);
  return route;
})();

/** Other traffic: a handful of links that carry a passing signal, spread over the layers. */
export const BUSY: { link: [number, number]; seconds: number; offset: number }[] = LINKS.filter(
  ([a, b], i) => i % 5 === 2 && !(ROUTE.includes(a) && ROUTE.includes(b)),
).map((link, i) => ({ link, seconds: 2.6 + (i % 3) * 0.7, offset: (i * 0.37) % 1 }));

export const touches = (layer: number, [a, b]: [number, number]) => PARTS[a].layer === layer || PARTS[b].layer === layer;
