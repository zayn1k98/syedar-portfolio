// Synthetic "representation space" for the Driver Identity illustration. No real face data:
// seeded random points in three dimensions, standing in for a projection from 128.
// The match itself is computed, not scripted: nearest stored centre, compared with a threshold.

type V3 = [number, number, number];

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(128);
const gauss = () => (rand() + rand() + rand() + rand() - 2) / 2;
const round = (v: number) => Math.round(v * 1000) / 1000; // identical on server and client

const CENTRES: V3[] = [
  [-0.55, 0.34, 0.2],
  [0.5, 0.42, -0.3],
  [0.08, -0.52, 0.42],
  [-0.4, -0.3, -0.5],
  [0.58, -0.16, 0.36],
];
const PER_CLUSTER = 36;
const SPREAD = 0.2;

export const THRESHOLD = 0.3;

export const cloud: { p: V3; cluster: number }[] = CENTRES.flatMap((c, cluster) =>
  Array.from({ length: PER_CLUSTER }, () => ({
    p: c.map((v) => round(v + gauss() * SPREAD)) as V3,
    cluster,
  })),
);

const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const probe = (label: string, p: V3) => {
  const d = CENTRES.map((c) => dist(c, p));
  const nearest = d.indexOf(Math.min(...d));
  return { label, p, nearest, centre: CENTRES[nearest], distance: d[nearest], match: d[nearest] <= THRESHOLD };
};

export const probes = [
  probe("An enrolled driver, new photo", [-0.47, 0.25, 0.27]),
  probe("Another enrolled driver", [0.5, -0.09, 0.27]),
  probe("Someone not enrolled", [0.02, 0.1, -0.12]),
];

/** Fixed three-quarter view for the 2D version. Returns x, y in roughly -1..1 and a depth for fading. */
export function project([x, y, z]: V3, yaw = 0.6, pitch = 0.3): V3 {
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
  const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return [x1, -(y * Math.cos(pitch) - z1 * Math.sin(pitch)), y * Math.sin(pitch) + z1 * Math.cos(pitch)];
}
