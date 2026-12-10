/**
 * The system in Acts IV–V: one generic application, front to back along the depth axis, the device side (interface,
 * state, services, local store) and the remote side (backend, remote store) either side of the network. Plain data
 * and pure functions, no three.js: `sample(p)` turns the story's progress into every part's position, each layer's
 * emphasis and the thread's reveal, so any frame can be reached again by jumping, reversing or reloading.
 *
 * Units: the app window is 3.2 wide. x to the right, y up, z towards the viewer (the window faces +z).
 * Later phases add poses (demonstrations, rebuild) as further terms in `sample`, keyed on their own beats.
 */

export type V3 = [number, number, number];
/** box: a solid with edges. frame: edges only (a housing or socket). dot: a filled disc. ring: a circle in line. */
export type Shape = "box" | "cyl" | "frame" | "dot" | "ring" | "gap";
export type Tone = "surface" | "raised" | "ink" | "muted";

export type Part = {
  id: string;
  /** The slot it rides with along the depth axis. */
  slot: number;
  shape: Shape;
  size: V3;
  at: V3;
  tone: Tone;
  /** Where it moves when its layer is taken apart, and how late (0..0.3 of the layer's beat). */
  detach?: V3;
  delay?: number;
  /** Turned to face sideways (a socket on a module's side face); otherwise it faces the viewer. */
  turn?: "side";
};

/**
 * The one exploded axis: back into the scene and a little to the right, so that from the camera's corner the parts
 * climb the frame steeply rather than run across it.
 */
export const AXIS: V3 = [0.5, 0, -1];

/** Layer names follow depth.layers: 0 Interface, 1 State, 2 Services, 3 Backend, 4 Storage. */
export const LAYERS = 5;

/**
 * Places along the depth axis, front to back. Assembled they sit at `z`, packed into one object; the layer beat
 * `beat` opens a gap of `gap` in front of the slot, which pushes it and everything behind it back.
 */
export const SLOTS: { layer: number; z: number; gap: number; beat: number }[] = [
  { layer: 0, z: 0, gap: 0, beat: 0 }, // interface
  { layer: 1, z: -0.36, gap: 1.7, beat: 0 }, // state
  { layer: 2, z: -0.78, gap: 1.7, beat: 1 }, // services
  { layer: 4, z: -1.2, gap: 1.0, beat: 2 }, // local store, still on the device
  { layer: -1, z: -1.42, gap: 1.0, beat: 3 }, // the network
  { layer: 3, z: -1.64, gap: 1.0, beat: 3 }, // backend
  { layer: 4, z: -2.14, gap: 1.6, beat: 4 }, // remote store
];
export const SLOT = { interface: 0, state: 1, services: 2, local: 3, network: 4, backend: 5, remote: 6 };
const S = SLOT;

const cards = [0, 1, 2].flatMap((i): Part[] => {
  const y = 0.5 - i * 0.46;
  const detach: V3 = [0.12, 0.06 - i * 0.06, 0.5 + i * 0.18];
  const delay = 0.08 + i * 0.05;
  return [
    { id: `card${i}`, slot: S.interface, shape: "box", size: [2.12, 0.36, 0.05], at: [0.4, y, 0.075], tone: "raised", detach, delay },
    { id: `avatar${i}`, slot: S.interface, shape: "dot", size: [0.2, 0.2, 1], at: [-0.42, y, 0.102], tone: "muted", detach, delay },
    { id: `line${i}`, slot: S.interface, shape: "box", size: [0.9, 0.045, 0.01], at: [0.33, y + 0.05, 0.103], tone: "muted", detach, delay },
  ];
});

const leaves = [-1.17, -0.39, 0.39, 1.17].map(
  (x, i): Part => ({ id: `leaf${i}`, slot: S.state, shape: "box", size: [0.5, 0.22, 0.14], at: [x, -0.42, 0], tone: "raised", detach: [x * 0.1, -0.08, 0.14], delay: 0.14 }),
);

const records = (slot: number, prefix: string, n: number, r: number, h: number, x: number, y: number): Part[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `${prefix}${i}`,
    slot,
    shape: "cyl" as const,
    size: [r * 2, h, r * 2] as V3,
    at: [x, y + i * (h + 0.05), 0] as V3,
    tone: "surface" as const,
    // Stacked records fan open, the top one furthest.
    detach: [0, i * h * 1.1, 0] as V3,
    delay: i * 0.04,
  }));

export const PARTS: Part[] = [
  // Interface: the application window. Its panels come off one by one.
  { id: "window", slot: S.interface, shape: "box", size: [3.2, 2.1, 0.1], at: [0, 0, 0], tone: "surface" },
  { id: "titlebar", slot: S.interface, shape: "box", size: [3.2, 0.24, 0.05], at: [0, 0.93, 0.075], tone: "raised", detach: [0, 0.32, 0.4] },
  ...[0, 1, 2].map((i): Part => ({ id: `light${i}`, slot: S.interface, shape: "dot", size: [0.08, 0.08, 1], at: [-1.44 + i * 0.13, 0.93, 0.102], tone: "muted", detach: [0, 0.32, 0.4] })),
  { id: "sidebar", slot: S.interface, shape: "box", size: [0.72, 1.72, 0.05], at: [-1.16, -0.16, 0.075], tone: "raised", detach: [-0.3, -0.04, 0.3], delay: 0.04 },
  ...cards,
  { id: "composer", slot: S.interface, shape: "box", size: [0.62, 0.22, 0.07], at: [1.05, -0.84, 0.08], tone: "muted", detach: [0.2, -0.16, 0.85], delay: 0.22 },

  // State: one store, a small tree of records, a queue of three pending slots and the sync marker.
  { id: "root", slot: S.state, shape: "box", size: [0.56, 0.26, 0.16], at: [0, 0.62, 0], tone: "raised", detach: [0, 0.16, 0.34] },
  { id: "branch0", slot: S.state, shape: "box", size: [0.56, 0.26, 0.16], at: [-0.78, 0.1, 0], tone: "raised", detach: [-0.12, 0.06, 0.24], delay: 0.07 },
  { id: "branch1", slot: S.state, shape: "box", size: [0.56, 0.26, 0.16], at: [0.78, 0.1, 0], tone: "raised", detach: [0.12, 0.06, 0.24], delay: 0.07 },
  ...leaves,
  { id: "queue", slot: S.state, shape: "frame", size: [1.06, 0.38, 0.22], at: [0.92, -0.96, 0], tone: "muted", detach: [0.1, -0.14, 0.06], delay: 0.2 },
  ...[0, 1, 2].map((i): Part => ({ id: `pending${i}`, slot: S.state, shape: "box", size: [0.26, 0.26, 0.14], at: [0.6 + i * 0.32, -0.96, 0], tone: "surface", detach: [0.1 + (i - 1) * 0.1, -0.14, 0.06 + i * 0.1], delay: 0.2 + i * 0.04 })),
  { id: "sync", slot: S.state, shape: "ring", size: [0.24, 0.24, 1], at: [-0.96, -0.96, 0.08], tone: "ink", detach: [-0.1, -0.14, 0.2], delay: 0.24 },
  { id: "syncDot", slot: S.state, shape: "dot", size: [0.08, 0.08, 1], at: [-0.96, -0.96, 0.081], tone: "ink", detach: [-0.1, -0.14, 0.2], delay: 0.24 },

  // Services: modules with contract sockets. An API client, the local pipeline of three, and the sync queue.
  { id: "api", slot: S.services, shape: "frame", size: [1.06, 0.74, 0.4], at: [-0.95, 0.48, 0], tone: "muted", detach: [-0.12, 0.08, 0.1] },
  { id: "apiCore", slot: S.services, shape: "box", size: [0.56, 0.36, 0.24], at: [-0.95, 0.48, 0], tone: "raised", detach: [-0.12, 0.08, 0.42], delay: 0.08 },
  { id: "apiSocket", slot: S.services, shape: "ring", size: [0.18, 0.18, 1], at: [-0.95, 0.48, 0.202], tone: "ink", detach: [-0.12, 0.08, 0.1] },
  { id: "apiSocketOut", slot: S.services, shape: "ring", size: [0.18, 0.18, 1], at: [-0.42, 0.48, 0], tone: "ink", detach: [-0.12, 0.08, 0.1], turn: "side" },
  ...[0, 1, 2].flatMap((i): Part[] => {
    const x = 0.12 + i * 0.6;
    const out: V3 = i === 1 ? [0, 0.05, 0.62] : [(i - 1) * 0.12, 0, 0.12];
    const delay = 0.1 + i * 0.05;
    return [
      { id: `stage${i}`, slot: S.services, shape: "box", size: [0.42, 0.42, 0.42], at: [x, 0.48, 0], tone: i === 1 ? "raised" : "surface", detach: out, delay },
      { id: `stageSocket${i}`, slot: S.services, shape: "ring", size: [0.16, 0.16, 1], at: [x, 0.48, 0.212], tone: "ink", detach: out, delay },
    ];
  }),
  // The replaceable module sits in a socket of its own, which stays behind when the module comes out.
  { id: "slot", slot: S.services, shape: "frame", size: [0.56, 0.56, 0.56], at: [0.72, 0.48, 0], tone: "muted" },
  ...[0, 1].map((i): Part => ({ id: `pipe${i}`, slot: S.services, shape: "box", size: [0.18, 0.05, 0.05], at: [0.42 + i * 0.6, 0.48, 0], tone: "ink", detach: [(i - 0.5) * 0.12, 0, 0.12], delay: 0.12 })),
  { id: "syncQueue", slot: S.services, shape: "frame", size: [2.5, 0.34, 0.34], at: [0.12, -0.5, 0], tone: "muted", detach: [0, -0.16, 0.06], delay: 0.16 },
  ...[0, 1, 2, 3].map((i): Part => ({ id: `packet${i}`, slot: S.services, shape: "box", size: [0.4, 0.22, 0.22], at: [-0.71 + i * 0.55, -0.5, 0], tone: "raised", detach: [(i - 1.5) * 0.14, -0.16, 0.06 + i * 0.05], delay: 0.18 + i * 0.03 })),

  // Storage on the device: a small local store, low down behind the services.
  ...records(S.local, "local", 2, 0.36, 0.13, -0.95, -0.82),

  // The network: the boundary between the device and the server.
  { id: "network", slot: S.network, shape: "gap", size: [3.7, 2.5, 1], at: [0, 0, 0], tone: "muted" },

  // Backend: a request gate, the business logic, and auth (a lock).
  { id: "gateTop", slot: S.backend, shape: "box", size: [1.0, 0.1, 0.16], at: [-0.95, 0.8, 0], tone: "surface", detach: [0, 0.1, 0.1] },
  { id: "gateLeft", slot: S.backend, shape: "box", size: [0.1, 1.5, 0.16], at: [-1.4, 0.1, 0], tone: "surface", detach: [-0.06, 0, 0.1] },
  { id: "gateRight", slot: S.backend, shape: "box", size: [0.1, 1.5, 0.16], at: [-0.5, 0.1, 0], tone: "surface", detach: [0.06, 0, 0.1] },
  { id: "gateSill", slot: S.backend, shape: "box", size: [1.0, 0.1, 0.16], at: [-0.95, -0.6, 0], tone: "surface", detach: [0, -0.1, 0.1] },
  { id: "logic0", slot: S.backend, shape: "box", size: [0.5, 0.5, 0.5], at: [0.18, 0.42, 0], tone: "surface", detach: [-0.08, 0.1, 0.2], delay: 0.08 },
  { id: "logic1", slot: S.backend, shape: "box", size: [0.5, 0.5, 0.5], at: [0.78, 0.42, 0], tone: "raised", detach: [0.1, 0.1, 0.32], delay: 0.12 },
  { id: "logic2", slot: S.backend, shape: "box", size: [0.5, 0.5, 0.5], at: [0.48, -0.18, 0], tone: "surface", detach: [0, -0.06, 0.26], delay: 0.16 },
  { id: "lock", slot: S.backend, shape: "box", size: [0.4, 0.32, 0.2], at: [1.28, -0.66, 0], tone: "raised", detach: [0.16, -0.1, 0.36], delay: 0.22 },
  { id: "shackle", slot: S.backend, shape: "ring", size: [0.26, 0.34, 1], at: [1.28, -0.46, 0], tone: "ink", detach: [0.16, 0.02, 0.36], delay: 0.22 },

  // Storage on the server: the larger store, stacked records.
  ...records(S.remote, "remote", 4, 0.68, 0.2, 0.1, -0.62),
];

export const INDEX: Record<string, number> = Object.fromEntries(PARTS.map((p, i) => [p.id, i]));
/** Each part's layer (via its slot); -1 for the network. */
export const LAYER_OF = PARTS.map((p) => SLOTS[p.slot].layer);

/** The thread's way through the system, as points on parts, each reached in its layer's beat. */
export const PORTS: { part: string; at: V3; layer: number }[] = [
  { part: "titlebar", at: [1.3, 0.12, 0], layer: 0 },
  { part: "pending1", at: [0, 0, 0.07], layer: 1 },
  { part: "apiCore", at: [0, 0, 0.12], layer: 2 },
  { part: "apiSocketOut", at: [0, 0, 0], layer: 2 },
  { part: "network", at: [0.2, 0.25, 0], layer: 3 },
  { part: "gateTop", at: [0, -0.7, 0], layer: 3 },
  { part: "logic0", at: [0, 0, 0.25], layer: 3 },
  { part: "remote3", at: [0, 0.1, 0], layer: 4 },
];
/** The last port of each layer. */
const reachOf = Array.from({ length: LAYERS }, (_, l) => PORTS.findLastIndex((q) => q.layer <= l));

/** State tree links (parent, child). */
export const TREE: [string, string][] = [
  ["root", "branch0"],
  ["root", "branch1"],
  ["branch0", "leaf0"],
  ["branch0", "leaf1"],
  ["branch1", "leaf2"],
  ["branch1", "leaf3"],
];

/** Where each layer's name goes in the overview: a point on its lower-left edge, so the names step up the stack. */
export const LABELS: { part: string; at: V3 }[] = [
  { part: "sidebar", at: [-0.36, -0.86, 0] },
  { part: "leaf0", at: [-0.25, 0, 0] },
  { part: "syncQueue", at: [-1.25, 0, 0] },
  { part: "gateLeft", at: [-0.05, -0.75, 0] },
  { part: "remote0", at: [-0.68, 0, 0] },
];

// ---------- Sampling ----------

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Smoothstep: eases in and out, no overshoot. */
export const ease = (v: number) => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};
/** How far into beat `b` the motion has got: it runs over the first two thirds, then holds while the text is read. */
const within = (p: number, b: number, delay = 0) => ease((p - b - 0.05 - delay) / 0.62);

export type Sample = {
  pos: Float32Array;
  /** Per layer: 1 is drawn in full (the active layer, or every layer when none is), lower is subordinate. */
  weight: Float32Array;
  /** The network's emphasis. */
  networkWeight: number;
  /** 0..1: how far the network's gap has opened. */
  network: number;
  /** 0..1: the layer names, shown for the overview. */
  overview: number;
  /** 0..1: how far the thread has been drawn in to the window (the "thread enters" beat, progress -1..0). */
  enter: number;
  /** How far along the ports the thread has got (an index into PORTS, fractional): it follows the disassembly. */
  reach: number;
};

export const createSample = (): Sample => ({
  pos: new Float32Array(PARTS.length * 3),
  weight: new Float32Array(LAYERS),
  networkWeight: 1,
  network: 0,
  overview: 0,
  enter: 0,
  reach: 0,
});

const slotZ = new Float32Array(SLOTS.length);
const slotX = new Float32Array(SLOTS.length);

/** Everything the scene shows at progress `p` (beat index + fraction; -1..0 before the first beat). */
export function sample(p: number, out: Sample) {
  // Disassembly: gaps open front to back, one per layer beat, along the one exploded axis.
  let push = 0;
  for (let i = 0; i < SLOTS.length; i++) {
    push += SLOTS[i].gap * within(p, SLOTS[i].beat);
    slotX[i] = AXIS[0] * -(SLOTS[i].z - push);
    slotZ[i] = SLOTS[i].z - push;
  }
  for (let i = 0; i < PARTS.length; i++) {
    const part = PARTS[i];
    const layer = LAYER_OF[i];
    const k = part.detach && layer >= 0 ? within(p, layer, part.delay ?? 0) : 0;
    const d = part.detach;
    out.pos[i * 3] = slotX[part.slot] + part.at[0] + (d ? d[0] * k : 0);
    out.pos[i * 3 + 1] = part.at[1] + (d ? d[1] * k : 0);
    out.pos[i * 3 + 2] = slotZ[part.slot] + part.at[2] + (d ? d[2] * k : 0);
  }
  // Emphasis: through the five layer beats the active layer leads and the rest step back; before and after, all equal.
  const focus = ease((p + 0.15) / 0.15) * (1 - ease((p - 4.9) / 0.25));
  for (let l = 0; l < LAYERS; l++) {
    const on = ease((p - l + 0.1) / 0.2) * (1 - ease((p - l - 0.9) / 0.2));
    out.weight[l] = 1 - focus * (1 - on) * 0.72;
  }
  out.networkWeight = 1 - focus * (1 - (out.weight[3] - 0.28) / 0.72) * 0.6;
  out.network = within(p, 3);
  out.overview = ease((p - 5.05) / 0.3) * (1 - ease((p - 5.8) / 0.2));
  out.enter = ease(p + 1);
  const l = Math.floor(p);
  out.reach = p < 0 ? 0 : l >= LAYERS ? PORTS.length - 1 : reachOf[l - 1] ?? 0;
  if (p >= 0 && l < LAYERS) out.reach += ((reachOf[l] ?? 0) - out.reach) * within(p, l);
  return out;
}
