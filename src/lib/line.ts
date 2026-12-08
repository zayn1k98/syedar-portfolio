// The Unfolding Line in Act I: one curve, used by both the SVG still and the 3D scene,
// so the two are the same drawing. Coordinates are in "box units": the form sits in a
// square from -0.5 to 0.5, y pointing down, and the line leaves through the bottom.

const TAU = Math.PI * 2;
export const LINE_POINTS = 420;
const TOP = -0.46;
const TAIL = 6; // far below the box, so the line always reaches the section's edge

const smooth = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};

/** Point at t (0..1) for a given amount of tangle (1 = knotted, 0 = a straight line). */
export function linePoint(t: number, tangle: number): [number, number, number] {
  // The last 12% of the curve is the straight tail leaving the box.
  const u = Math.min(t / 0.88, 1);
  const y = t <= 0.88 ? TOP + u * (0.5 - TOP) : 0.5 + ((t - 0.88) / 0.12) * TAIL;
  // Loose at both ends, knotted in the middle; it comes undone from the bottom up as tangle falls.
  const k = smooth(u / 0.22) * smooth((1 - u) / 0.26) * smooth(tangle * 1.5 - u * 0.5);
  if (k === 0) return [0, y, 0];
  const x = 0.24 * Math.sin(TAU * 4.5 * u) + 0.16 * Math.sin(TAU * 2 * u + 1);
  const dy = 0.18 * Math.cos(TAU * 4.5 * u + 0.6) + 0.1 * Math.sin(TAU * 1.5 * u);
  const z = 0.24 * Math.cos(TAU * 4.5 * u) + 0.14 * Math.sin(TAU * 2 * u + 2.2);
  return [x * k, y + dy * k, z * k];
}

/** The tangled line as an SVG path in a -500..500 box (flat projection, no rotation). */
export function linePath(tangle = 1): string {
  let d = "";
  for (let i = 0; i < LINE_POINTS; i++) {
    const [x, y] = linePoint(i / (LINE_POINTS - 1), tangle);
    d += `${i ? "L" : "M"}${(x * 1000).toFixed(0)} ${(y * 1000).toFixed(0)}`;
  }
  return d;
}

/**
 * The same run of straight segments ("M…L…L…") with its corners rounded: a curve through the middle of
 * each segment, bending at each corner. Only the first bend names its corner; "T" takes the next from
 * the last, which lands exactly on the next corner (so the midpoints must not be rounded off).
 *
 * A path that is drawn in by its dash needs this even where the corners are too slight to see: Safari
 * starts the dash again part-way along a path of hundreds of straight segments, and not along curves.
 */
export function curved(d: string): string {
  const p = d.slice(1).split("L").map((xy) => xy.split(" ").map(Number));
  if (p.length < 3) return d;
  const mids = p.slice(1, -1).map(([x, y], i) => `${(x + p[i + 2][0]) / 2} ${(y + p[i + 2][1]) / 2}`);
  return `M${p[0].join(" ")}Q${p[1].join(" ")} ${mids.join("T")}L${p[p.length - 1].join(" ")}`;
}
