/**
 * The system in Acts IV–V: one generic application, front to back along the depth axis, the device side (interface,
 * state, services, local store) and the remote side (backend, remote store) either side of the network. Plain data
 * and pure functions, no three.js: `sample(p)` turns the story's progress into every part's position, each layer's
 * emphasis and the thread's reveal, so any frame can be reached again by jumping, reversing or reloading.
 *
 * Units: the app window is 3.2 wide. x to the right, y up, z towards the viewer (the window faces +z).
 * Each later beat (the essays' demonstrations, the rebuild) is a further term in `sample`, keyed on its own beat.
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
 * Places along the depth axis, front to back. Assembled they sit at PACK of `z`, behind the window; the layer beat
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
  // Two more rows for the list, there only once they are added (essay "optimistic"). Their edge is dashed until saved.
  ...[0, 1].flatMap((n): Part[] => [
    { id: `newCard${n}`, slot: S.interface, shape: "box", size: [2.12, 0.36, 0.05], at: [0.4, 0.5, 0.075], tone: "raised" },
    { id: `newAvatar${n}`, slot: S.interface, shape: "dot", size: [0.2, 0.2, 1], at: [-0.42, 0.5, 0.102], tone: "muted" },
    { id: `newLine${n}`, slot: S.interface, shape: "box", size: [0.9, 0.045, 0.01], at: [0.33, 0.55, 0.103], tone: "muted" },
  ]),

  // State: one store, a small tree of records, a queue of three pending slots and the sync marker.
  { id: "root", slot: S.state, shape: "box", size: [0.56, 0.26, 0.16], at: [0, 0.62, 0], tone: "raised", detach: [0, 0.16, 0.34] },
  { id: "branch0", slot: S.state, shape: "box", size: [0.56, 0.26, 0.16], at: [-0.78, 0.1, 0], tone: "raised", detach: [-0.12, 0.06, 0.24], delay: 0.07 },
  { id: "branch1", slot: S.state, shape: "box", size: [0.56, 0.26, 0.16], at: [0.78, 0.1, 0], tone: "raised", detach: [0.12, 0.06, 0.24], delay: 0.07 },
  ...leaves,
  // The queue sits up beside the root, where the window in front never hides it.
  { id: "queue", slot: S.state, shape: "frame", size: [1.06, 0.38, 0.22], at: [0.92, 0.62, 0], tone: "muted", detach: [0.1, 0.1, 0.06], delay: 0.2 },
  ...[0, 1, 2].map((i): Part => ({ id: `pending${i}`, slot: S.state, shape: "box", size: [0.26, 0.26, 0.14], at: [0.6 + i * 0.32, 0.62, 0], tone: "surface", detach: [0.1 + (i - 1) * 0.1, 0.1, 0.06 + i * 0.1], delay: 0.2 + i * 0.04 })),
  // The contract where the interface plugs into state: a socket on the face the thread enters by.
  { id: "stateSocket", slot: S.state, shape: "ring", size: [0.2, 0.2, 1], at: [0.92, 0.62, 0.071], tone: "ink", detach: [0.1, 0.1, 0.16], delay: 0.24 },
  { id: "sync", slot: S.state, shape: "ring", size: [0.24, 0.24, 1], at: [-0.96, -0.96, 0.08], tone: "ink", detach: [-0.1, -0.14, 0.2], delay: 0.24 },
  { id: "syncDot", slot: S.state, shape: "dot", size: [0.08, 0.08, 1], at: [-0.96, -0.96, 0.081], tone: "ink", detach: [-0.1, -0.14, 0.2], delay: 0.24 },

  // Services: modules with contract sockets. An API client, the local pipeline of three, and the sync queue.
  { id: "api", slot: S.services, shape: "frame", size: [1.06, 0.74, 0.4], at: [-0.95, 0.48, 0], tone: "muted", detach: [-0.12, 0.08, 0.1] },
  { id: "apiCore", slot: S.services, shape: "box", size: [0.56, 0.36, 0.24], at: [-0.95, 0.48, 0], tone: "raised", detach: [-0.12, 0.08, 0.42], delay: 0.08 },
  // The contract where state plugs into services.
  { id: "coreSocket", slot: S.services, shape: "ring", size: [0.2, 0.2, 1], at: [-0.95, 0.48, 0.121], tone: "ink", detach: [-0.12, 0.08, 0.42], delay: 0.08 },
  { id: "apiSocket", slot: S.services, shape: "ring", size: [0.18, 0.18, 1], at: [-0.95, 0.48, 0.202], tone: "ink", detach: [-0.12, 0.08, 0.1] },
  { id: "apiSocketOut", slot: S.services, shape: "ring", size: [0.18, 0.18, 1], at: [-0.42, 0.48, 0], tone: "ink", detach: [-0.12, 0.08, 0.1], turn: "side" },
  ...[0, 1, 2].flatMap((i): Part[] => {
    const x = 0.12 + i * 0.6;
    const out: V3 = [(i - 1) * 0.12, 0, 0.12];
    const delay = 0.1 + i * 0.05;
    return [
      { id: `stage${i}`, slot: S.services, shape: "box", size: [0.42, 0.42, 0.42], at: [x, 0.48, 0], tone: i === 1 ? "raised" : "surface", detach: out, delay },
      { id: `stageSocket${i}`, slot: S.services, shape: "ring", size: [0.16, 0.16, 1], at: [x, 0.48, 0.212], tone: "ink", detach: out, delay },
    ];
  }),
  // The replaceable module sits in a socket of its own, which stays behind when the module comes out.
  { id: "slot", slot: S.services, shape: "frame", size: [0.56, 0.56, 0.56], at: [0.72, 0.48, 0], tone: "muted" },
  // Its replacement (essay "mvvm"): the same outside and socket, different inside. Seated where the module was.
  { id: "alt", slot: S.services, shape: "frame", size: [0.42, 0.42, 0.42], at: [0.72, 0.48, 0], tone: "ink", detach: [0, 0, 0.12], delay: 0.15 },
  { id: "altCore", slot: S.services, shape: "cyl", size: [0.24, 0.3, 0.24], at: [0.72, 0.48, 0], tone: "raised", detach: [0, 0, 0.12], delay: 0.15 },
  { id: "altSocket", slot: S.services, shape: "ring", size: [0.16, 0.16, 1], at: [0.72, 0.48, 0.212], tone: "ink", detach: [0, 0, 0.12], delay: 0.15 },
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
const ids = (...names: string[]) => names.map((n) => INDEX[n]);
const matching = (re: RegExp) => PARTS.flatMap((p, i) => (re.test(p.id) ? [i] : []));

/**
 * The thread's way through the system, as points on parts, each reached in its layer's beat: in at the top of the
 * title bar, through the state's socket, the API client and the local pipeline, across the network, and down to storage.
 */
export const PORTS: { part: string; at: V3; layer: number }[] = [
  { part: "titlebar", at: [1.0, 0.12, 0], layer: 0 },
  { part: "pending1", at: [0, 0, 0.07], layer: 1 },
  { part: "apiCore", at: [0, 0, 0.12], layer: 2 },
  { part: "apiSocketOut", at: [0, 0, 0], layer: 2 },
  { part: "stage0", at: [0, 0, 0.212], layer: 2 },
  // On the socket that stays, not on the module: the contract holds still while the module is swapped.
  { part: "slot", at: [0, 0, 0.332], layer: 2 },
  { part: "stage2", at: [0, 0, 0.212], layer: 2 },
  { part: "network", at: [0.2, 0.25, 0], layer: 3 },
  { part: "gateTop", at: [0, -0.7, 0], layer: 3 },
  { part: "logic0", at: [0, 0, 0.25], layer: 3 },
  { part: "remote3", at: [0, 0.1, 0], layer: 4 },
];
/** Ports by name, as signals use them. */
const P = { titlebar: 0, state: 1, api: 2, apiOut: 3, detect: 4, match: 5, answer: 6, network: 7, gate: 8, logic: 9, storage: 10 };
/** The last port of each layer. */
const reachOf = Array.from({ length: LAYERS }, (_, l) => PORTS.findLastIndex((q) => q.layer <= l));
/** The parts a signal lights as it passes each port. */
const PORT_LIT: number[][] = [
  [],
  ids("pending1", "stateSocket"),
  ids("apiCore", "coreSocket"),
  [],
  ids("stage0", "stageSocket0"),
  ids("stage1", "stageSocket1", "alt", "altCore", "altSocket"),
  ids("stage2", "stageSocket2"),
  [],
  [],
  ids("logic0"),
  ids("remote3"),
];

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

/**
 * The words the essays put on the system, each on a point of a part, set to its left or right. Only words the 2D
 * essay drawings already use.
 */
export const TAGS: { text: string; part: string; at: V3; side: "left" | "right"; on?: number }[] = [
  { text: "Detect", part: "stage0", at: [0.22, -0.3, 0.21], side: "right" },
  { text: "Match", part: "stage1", at: [0.3, -0.35, 0.21], side: "right" },
  { text: "Answer", part: "stage2", at: [0.22, -0.3, 0.21], side: "right" },
  { text: "Server", part: "logic1", at: [0.3, 0.2, 0], side: "right" },
  { text: "On the phone", part: "local1", at: [-0.3, -0.55, 0], side: "left" },
  // On the thread, where the held request waits (`on`: a place along the ports).
  { text: "Only if unsure", part: "network", at: [0, 0, 0], side: "right", on: 6.5 },
  { text: "Shown at once", part: "newCard0", at: [1.1, 0, 0], side: "right" },
  { text: "Pending", part: "pending2", at: [0.2, 0, 0], side: "right" },
  { text: "Saved", part: "remote3", at: [0.7, 0.1, 0], side: "right" },
  { text: "Confirmed", part: "newCard0", at: [1.1, 0, 0], side: "right" },
  { text: "Confirmed", part: "newCard1", at: [1.1, 0, 0], side: "right" },
  { text: "Intent", part: "stateSocket", at: [0, 0, 0], side: "right", on: 0.5 },
  { text: "State", part: "coreSocket", at: [0.2, 0, 0], side: "right" },
  { text: "Replaceable", part: "slot", at: [0.3, 0.3, 0], side: "right" },
];
const TAG = Object.fromEntries(TAGS.map((t, i) => [`${t.text}@${t.part}`, i]));

/**
 * The essays' framings, close in on the parts each one is about: as a bit per part. Parts that move during an essay
 * are left out, so the camera holds still while they do; the rest of the system runs on out of frame, subordinate.
 * 0 offline (the pipeline, the gap, the server), 1 optimistic (window, state, the API client), 2 optimistic widened
 * (the save's way on to storage), 3 mvvm (the two sockets and the pipeline, with room for the module being swapped),
 * 4 the rebuild's operational pass (the parts on the thread's path, before the window closes over them).
 */
export const SETS = 5;
export const SET_PAD = [0.1, 0.1, 0, 0.5, 0.15];
const movers = new Set(matching(/^(card|avatar|line|new|composer|stage1|stageSocket1|alt)/));
const front = (i: number) => PARTS[i].slot <= S.services;
const PIPELINE = /^(stage|stageSocket|slot|pipe|api|coreSocket)/;
const STATE_Q = /^(queue|pending|stateSocket)/;
/** What the thread runs through: the parts its signals light, and the queue that holds a request. */
const ON_PATH = PARTS.map((p, i) => PORT_LIT.some((l) => l.includes(i)) && !/^alt/.test(p.id));
export const SET_OF = PARTS.map((p, i) => {
  // The pass frames the path alone (Match, which moves in its essay, is still in its place then).
  if (movers.has(i)) return ON_PATH[i] ? 16 : 0;
  const offline = PIPELINE.test(p.id) || p.slot === S.network || /^logic/.test(p.id);
  const optimistic = ["window", "titlebar", "sidebar"].includes(p.id) || p.slot === S.state || /^(api|coreSocket)/.test(p.id);
  const wider = optimistic || PIPELINE.test(p.id) || p.slot === S.network || p.slot === S.backend || p.id === "remote3";
  const mvvm = PIPELINE.test(p.id) || STATE_Q.test(p.id);
  return (offline ? 1 : 0) | (optimistic ? 2 : 0) | (wider ? 4 : 0) | (mvvm ? 8 : 0) | (ON_PATH[i] ? 16 : 0);
});

/** Each essay's cast, as a flag per part: the parts outside it step back while it plays. */
const CAST1 = PARTS.map((p) => p.slot >= S.services || STATE_Q.test(p.id));
const CAST2 = PARTS.map((p, i) => front(i) || p.slot === S.network);
const CAST3 = PARTS.map((_, i) => front(i));

// ---------- Sampling ----------

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Smoothstep: eases in and out, no overshoot. */
export const ease = (v: number) => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};
/** How far into beat `b` the motion has got: it runs over the first two thirds, then holds while the text is read. */
const within = (p: number, b: number, delay = 0) => ease((p - b - 0.05 - delay) / 0.62);
/** Eased 0..1 as u goes from a to b. */
const seg = (u: number, a: number, b: number) => ease((u - a) / (b - a));
/** Up over a..b, down over c..d. */
const pulse = (u: number, a: number, b: number, c: number, d: number) => seg(u, a, b) * (1 - seg(u, c, d));
/** How much essay beat `b`'s framing applies: up across the boundary before it, down across the one after. */
const essay = (p: number, b: number) => ease((p - b + 0.1) / 0.2) * (1 - ease((p - b - 0.9) / 0.2));

/** The essays' beats follow the five layers and the overview. */
const ESSAY = LAYERS + 1;
/** The Act V beats: the system is rebuilt over the heading, and comes to rest over the paragraphs. */
const REBUILD = ESSAY + 3;
/**
 * The rebuild, foundation first: when each slot comes home (0..1 of the rebuild beat), and the arc it takes, as an
 * offset at the middle of its way. Storage settles where it is and the rest gathers onto it, each from its own side.
 */
const HOME: [number, number][] = [
  [0.62, 0.9], // interface, last
  [0.44, 0.66], // state
  [0.3, 0.55], // services
  [0.28, 0.5], // local store
  [0.2, 0.42], // network
  [0.16, 0.4], // backend
  [0.04, 0.26], // remote store, first
];
const ARC: V3[] = [
  [0.6, -0.9, 0.6],
  [-1.0, 0, 0.3],
  [0, -1.0, 0.3],
  [-0.9, -0.4, 0],
  [0.9, 0.3, 0],
  [0.9, 0.3, 0],
  [0, 0.25, 0],
];
const slotOff = new Float32Array(SLOTS.length * 3);
/** Assembled, the slots sit at this fraction of their depth: the internals fit behind the window. */
const PACK = 0.4;
export const SIGNALS = 2;

export type Sample = {
  pos: Float32Array;
  /** Per part: 1 is drawn in full (the active layer, or every layer when none is), lower is subordinate. */
  weight: Float32Array;
  /** Per part: 0 is not there at all. */
  vis: Float32Array;
  /** Per part: 0 is linework only (inside the assembled object), 1 is solid. */
  solid: Float32Array;
  /** Per part: 0..1 of the accent, for the one element being talked about. */
  lit: Float32Array;
  /** 0..1: how far the network's gap has opened. */
  network: number;
  /** 0..1: the layer names, shown for the overview. */
  overview: number;
  /** 0..1: how far the thread has been drawn in to the window (the "thread enters" beat, progress -1..0). */
  enter: number;
  /** How far along the ports the thread has got (an index into PORTS, fractional): it follows the disassembly. */
  reach: number;
  /** How much each essay framing (SETS) applies; what is left fits the whole system. */
  frame: Float32Array;
  /** The thread parted at the network: 1 for a lost link, more (wider apart) for the failed save. */
  cut: number;
  /**
   * 0..1: how far the thread's start has been drawn in from the top edge to the title bar. Inside the essays the
   * camera is close in, and a line hanging from the top edge would cross the parts it frames.
   */
  inside: number;
  /** 0..1: the system at rest after the rebuild: smaller in its frame and quieter. */
  rest: number;
  /** World units of room kept around the whole as it packs in the rebuild, so the camera does not rush in on it. */
  room: number;
  /** 0..1: the emphasis of the thread past the network (it steps back with the server side). */
  far: number;
  /** Per signal: opacity, where it is (an index into PORTS, fractional), and 0..1 muted (stalled). */
  sig: Float32Array;
  /** Per added list row: 0..1 confirmed, 0..1 failed. */
  row: Float32Array;
  /** Per TAG: opacity. */
  tag: Float32Array;
};

export const createSample = (): Sample => ({
  pos: new Float32Array(PARTS.length * 3),
  weight: new Float32Array(PARTS.length),
  vis: new Float32Array(PARTS.length),
  solid: new Float32Array(PARTS.length),
  lit: new Float32Array(PARTS.length),
  network: 0,
  overview: 0,
  enter: 0,
  reach: 0,
  frame: new Float32Array(SETS),
  cut: 0,
  inside: 0,
  rest: 0,
  room: 0,
  far: 1,
  sig: new Float32Array(SIGNALS * 3),
  row: new Float32Array(4),
  tag: new Float32Array(TAGS.length),
});

const slotZ = new Float32Array(SLOTS.length);
const slotX = new Float32Array(SLOTS.length);
const layerWeight = new Float32Array(LAYERS + 1);
const layerOn = new Float32Array(LAYERS);

const set = (out: Sample, i: number, x: number, y: number, z: number) => {
  out.pos[i * 3] = x;
  out.pos[i * 3 + 1] = y;
  out.pos[i * 3 + 2] = z;
};
// Index loops throughout: sample runs every frame and allocates nothing.
const move = (out: Sample, list: number[], x: number, y: number, z: number, vis: number, lit: number) => {
  for (let n = 0; n < list.length; n++) {
    const i = list[n];
    out.pos[i * 3] += x;
    out.pos[i * 3 + 1] += y;
    out.pos[i * 3 + 2] += z;
    out.vis[i] *= vis;
    out.lit[i] = Math.max(out.lit[i], lit);
  }
};
/** Puts a list row (card, avatar, line) at place j (0 is the top), taken out of the window by k (0..1). */
const row = (out: Sample, list: number[], j: number, vis: number, k: number) => {
  const x = slotX[S.interface] + slotOff[0] + 0.4 + 0.12 * k;
  const y = slotOff[1] + 0.5 - 0.46 * j + (0.06 - 0.06 * j) * k;
  const z = slotZ[S.interface] + slotOff[2] + 0.075 + (0.5 + 0.18 * j) * k;
  for (let c = 0; c < 3; c++) {
    set(out, list[c], x + ROW_PART[c][0], y + ROW_PART[c][1], z + ROW_PART[c][2]);
    out.vis[list[c]] = vis;
  }
};
const light = (out: Sample, list: number[], lit: number) => {
  for (let n = 0; n < list.length; n++) out.lit[list[n]] = Math.max(out.lit[list[n]], lit);
};
const signal = (out: Sample, s: number, opacity: number, at: number, muted = 0) => {
  out.sig[s * 3] = opacity;
  out.sig[s * 3 + 1] = at;
  out.sig[s * 3 + 2] = muted;
};

const CARD = [0, 1, 2].map((i) => ids(`card${i}`, `avatar${i}`, `line${i}`));
const NEW = [0, 1].map((n) => ids(`newCard${n}`, `newAvatar${n}`, `newLine${n}`));
/** x, y, z offsets of a row's card, avatar and line from the row's place. */
const ROW_PART: V3[] = [
  [0, 0, 0],
  [-0.82, 0, 0.027],
  [-0.07, 0.05, 0.028],
];
const MATCH = ids("stage1", "stageSocket1");
const ALT = ids("alt", "altCore", "altSocket");
const ISOLATED = new Set([...MATCH, ...ALT, INDEX.slot]);
const PIPES = ids("pipe0", "pipe1");
const PERSIST = ids("logic0", "remote3");
const SYNC = ids("sync", "syncDot");

/** Everything the scene shows at progress `p` (beat index + fraction; -1..0 before the first beat). */
export function sample(p: number, out: Sample) {
  // Disassembly: gaps open front to back, one per layer beat, along the one exploded axis. Assembled, the slots are
  // packed to PACK of their depth; each beat also gives back its slot's share of that, so the exploded layout is
  // exactly the unpacked one.
  let push = 0;
  for (let i = 0; i < SLOTS.length; i++) {
    const unpack = i ? (SLOTS[i - 1].z - SLOTS[i].z) * (1 - PACK) : 0;
    push += (SLOTS[i].gap + unpack) * within(p, SLOTS[i].beat);
    slotZ[i] = SLOTS[i].z * PACK - push;
    slotX[i] = AXIS[0] * -slotZ[i];
  }
  // The rebuild: each slot comes home to its packed place, the whole packed onto storage where storage is.
  // Gathered a little open at first, so the operational pass can be followed through it; closed after.
  const r = p - REBUILD;
  const spread = PACK + 0.6 * (1 - seg(r, 0.8, 0.95));
  const base = slotZ[S.remote] - SLOTS[S.remote].z * spread;
  for (let i = 0; i < SLOTS.length; i++) {
    const a = r > 0 ? seg(r, HOME[i][0], HOME[i][1]) : 0;
    const bow = 4 * a * (1 - a);
    slotZ[i] += (SLOTS[i].z * spread + base - slotZ[i]) * a;
    slotX[i] = AXIS[0] * -slotZ[i];
    for (let c = 0; c < 3; c++) slotOff[i * 3 + c] = ARC[i][c] * bow;
  }
  // Emphasis: through the five layer beats the active layer leads and the rest step back; before and after, all equal.
  const focus = ease((p + 0.15) / 0.15) * (1 - ease((p - 4.9) / 0.25));
  for (let l = 0; l < LAYERS; l++) {
    layerOn[l] = ease((p - l + 0.1) / 0.2) * (1 - ease((p - l - 0.9) / 0.2));
    layerWeight[l] = 1 - focus * (1 - layerOn[l]) * 0.72;
  }
  layerWeight[LAYERS] = 1 - focus * (1 - (layerWeight[3] - 0.28) / 0.72) * 0.6;

  // The essays, each over 0..1 of its held text, the middle 0.1..0.9 of its beat (see SystemStory): before it,
  // everything at its start; after it, at its end.
  const inEssay = (b: number) => (p - b - 0.1) / 0.8;
  const u1 = inEssay(ESSAY), u2 = inEssay(ESSAY + 1), u3 = inEssay(ESSAY + 2);
  const e1 = essay(p, ESSAY), e2 = essay(p, ESSAY + 1), e3 = essay(p, ESSAY + 2);
  // optimistic: the framing widens to follow the save to storage and back.
  // Widened (restrained) for the save's way to storage, and again while the second one is held at the network.
  const wide = 0.6 * (pulse(u2, 0.22, 0.3, 0.5, 0.58) + pulse(u2, 0.64, 0.7, 0.86, 0.9));
  // Offline: the server side steps back while the link is down, and comes back before the beat ends.
  const remote = 1 - 0.7 * pulse(u1, 0.41, 0.48, 0.72, 0.77);
  // mvvm: the replaceable module alone; everything else steps back.
  const iso = pulse(u3, 0.34, 0.4, 0.66, 0.72);
  // Rebuilt: one pass of the thread through the whole, seen through the window; then the system rests, quieter.
  const xray = pulse(p - REBUILD, 0.56, 0.6, 0.8, 0.84);
  out.rest = ease((p - REBUILD - 1) / 0.5);
  out.room = 1.2 * ease((p - REBUILD - 0.78) / 0.32);

  for (let i = 0; i < PARTS.length; i++) {
    const part = PARTS[i];
    const layer = LAYER_OF[i];
    const home = HOME[part.slot];
    // Coming home, a part's own offset closes a little after its slot's, the later ones later.
    const back = r > 0 ? seg(r, home[0] + (part.delay ?? 0) * 0.4, home[1] + (part.delay ?? 0) * 0.4) : 0;
    const k = part.detach && layer >= 0 ? within(p, layer, part.delay ?? 0) * (1 - back) : 0;
    const d = part.detach;
    const o = part.slot * 3;
    set(
      out,
      i,
      slotX[part.slot] + slotOff[o] + part.at[0] + (d ? d[0] * k : 0),
      slotOff[o + 1] + part.at[1] + (d ? d[1] * k : 0),
      slotZ[part.slot] + slotOff[o + 2] + part.at[2] + (d ? d[2] * k : 0),
    );
    // Inside the assembled object a part is linework, until its slot comes out, and again once the window is back
    // in front of it; the operational pass looks through the window for a moment.
    let solid = part.slot === S.interface ? 1 : within(p, SLOTS[part.slot].beat) * (1 - seg(r, 0.84, 0.94));
    solid = part.slot === S.interface ? solid * (1 - 0.5 * xray) : Math.max(solid, 0.25 * xray);
    let w = layerWeight[layer < 0 ? LAYERS : layer] * solid;
    const aside = e1 * +!CAST1[i] + e2 * (1 - wide) * +!CAST2[i] + e3 * +!CAST3[i];
    w *= 1 - 0.55 * aside;
    if (part.slot >= S.network) w *= remote;
    if (!ISOLATED.has(i)) w *= 1 - 0.7 * iso;
    // In the operational pass what is off the thread's path steps right back.
    const off = ON_PATH[i] ? 0 : xray;
    out.weight[i] = w * (1 - 0.3 * out.rest) * (1 - 0.7 * off);
    out.solid[i] = solid;
    out.vis[i] = (0.35 + 0.65 * solid) * (1 - 0.5 * aside) * (1 - 0.2 * out.rest) * (1 - 0.65 * off);
    out.lit[i] = layer >= 0 ? focus * layerOn[layer] * 0.6 : 0;
  }
  out.network = within(p, 3);
  out.overview = ease((p - 4.85) / 0.2) * (1 - ease((p - 5.8) / 0.2));
  out.enter = ease(p + 1);
  const l = Math.floor(p);
  out.reach = p < 0 ? 0 : l >= LAYERS ? PORTS.length - 1 : reachOf[l - 1] ?? 0;
  if (p >= 0 && l < LAYERS) out.reach += ((reachOf[l] ?? 0) - out.reach) * within(p, l);

  // Framing: each essay's own, crossfaded straight from one to the next.
  out.frame[0] = e1;
  out.frame[1] = e2 * (1 - wide);
  out.frame[2] = e2 * wide;
  out.frame[3] = e3;
  out.frame[4] = pulse(p - REBUILD, 0.48, 0.6, 0.8, 0.92);
  out.inside = ease((p - ESSAY + 0.1) / 0.2);
  out.far = remote * (1 - 0.6 * (e2 * (1 - wide) + e3));
  out.sig.fill(0);
  out.tag.fill(0);

  // ---- "Assume the network will fail." ----
  // 1: a request to the server and back. 2: the local pipeline, Detect, Match, Answer. 3: the link parts.
  // 4: the server side steps back. 5: the pipeline still answers, back to state. 6: a case it cannot settle waits at
  // the boundary. 7: the link is back; that one crosses, and returns.
  if (u1 > 0 && u1 < 1) {
    signal(out, 0, pulse(u1, 0.09, 0.1, 0.24, 0.25), P.answer + 3 * (seg(u1, 0.1, 0.17) - seg(u1, 0.17, 0.24)));
    if (u1 > 0.25) signal(out, 0, pulse(u1, 0.25, 0.26, 0.36, 0.37), P.state + 5 * seg(u1, 0.26, 0.36));
    if (u1 > 0.47) signal(out, 0, pulse(u1, 0.47, 0.48, 0.62, 0.63), P.state + 5 * (seg(u1, 0.48, 0.56) - seg(u1, 0.56, 0.62)));
    // Held just short of the parted thread (it parts 0.45 of a port either side of the network).
    const held = P.network - 0.5;
    signal(out, 1, pulse(u1, 0.62, 0.63, 0.85, 0.86), P.state + (P.match - P.state) * seg(u1, 0.63, 0.66) + (held - P.match) * seg(u1, 0.68, 0.71) + (P.logic - held) * seg(u1, 0.75, 0.8) - (P.logic - P.match) * seg(u1, 0.8, 0.85));
    out.tag[TAG["Detect@stage0"]] = out.tag[TAG["Match@stage1"]] = out.tag[TAG["Answer@stage2"]] = pulse(u1, 0.22, 0.26, 0.84, 0.88);
    out.tag[TAG["Server@logic1"]] = Math.max(pulse(u1, 0.12, 0.15, 0.22, 0.25), pulse(u1, 0.76, 0.79, 0.86, 0.89));
    out.tag[TAG["On the phone@local1"]] = pulse(u1, 0.46, 0.5, 0.6, 0.64);
    out.tag[TAG["Only if unsure@network"]] = pulse(u1, 0.68, 0.71, 0.76, 0.79);
  }
  out.cut = pulse(u1, 0.37, 0.43, 0.72, 0.75) + 1.7 * pulse(u2, 0.67, 0.72, 0.83, 0.88);

  // ---- "Show the result, then confirm it." ----
  // The button is pressed; a row is added at once, pending; the state's queue takes it; the request goes to storage
  // and the confirmation comes back; the row settles. Then a second one stalls at the network, stays unconfirmed,
  // and is sent again.
  const press = pulse(u2, 0.1, 0.12, 0.14, 0.16) + pulse(u2, 0.58, 0.6, 0.62, 0.64);
  const shift = seg(u2, 0.13, 0.18) + seg(u2, 0.6, 0.65);
  out.pos[INDEX.composer * 3 + 2] -= 0.05 * press;
  out.lit[INDEX.composer] = Math.max(out.lit[INDEX.composer], press);
  // The list makes room: each row moves down one place, and the one pushed past the end goes.
  // Rows come home with the window in the rebuild.
  const rowK = 1 - (r > 0 ? seg(r, HOME[0][0] + 0.08, HOME[0][1] + 0.08) : 0);
  if (shift > 0) for (let i = 0; i < 3; i++) row(out, CARD[i], i + shift, 1 - ease((i + shift - 2) / 0.5), rowK);
  for (let n = 0; n < 2; n++) row(out, NEW[n], Math.max(0, shift - 1 - n), ease((shift - n) / 0.3), rowK);
  out.row[0] = seg(u2, 0.5, 0.55);
  out.row[1] = 0;
  out.row[2] = seg(u2, 0.905, 0.935);
  out.row[3] = pulse(u2, 0.7, 0.73, 0.84, 0.87);
  // The queue's slot holds the request until it is confirmed.
  const queued = pulse(u2, 0.21, 0.24, 0.49, 0.52) + pulse(u2, 0.63, 0.66, 0.91, 0.94);
  out.lit[INDEX.pending1] = Math.max(out.lit[INDEX.pending1], queued);
  if (u2 > 0 && u2 < 1) {
    if (u2 < 0.52) signal(out, 0, pulse(u2, 0.16, 0.17, 0.5, 0.51), u2 < 0.24 ? seg(u2, 0.17, 0.22) : P.state + (P.storage - P.state) * (seg(u2, 0.24, 0.38) - seg(u2, 0.4, 0.5)));
    // The second request reaches the network as the thread parts there, greys and is held in the gap, and the row
    // stays unconfirmed for a while; then it is sent again.
    if (u2 > 0.6 && u2 < 0.87) signal(out, 1, pulse(u2, 0.62, 0.63, 0.84, 0.86), seg(u2, 0.63, 0.65) + (P.network - P.state) * seg(u2, 0.65, 0.7), seg(u2, 0.7, 0.72));
    // The retry leaves from State again: it shows there first, as the state's socket lights.
    if (u2 > 0.85) signal(out, 0, pulse(u2, 0.855, 0.865, 0.925, 0.935), P.state + (P.storage - P.state) * (seg(u2, 0.875, 0.9) - seg(u2, 0.9, 0.925)));
    out.lit[INDEX.stateSocket] = Math.max(out.lit[INDEX.stateSocket], pulse(u2, 0.855, 0.865, 0.875, 0.885));
    out.tag[TAG["Shown at once@newCard0"]] = pulse(u2, 0.14, 0.17, 0.3, 0.34);
    // Not while the save has failed: then nothing is pending, the row is simply not confirmed.
    out.tag[TAG["Pending@pending2"]] = pulse(u2, 0.22, 0.25, 0.48, 0.51) + pulse(u2, 0.63, 0.66, 0.68, 0.71) + pulse(u2, 0.855, 0.88, 0.9, 0.925);
    out.tag[TAG["Saved@remote3"]] = pulse(u2, 0.36, 0.39, 0.48, 0.52);
    out.tag[TAG["Confirmed@newCard0"]] = pulse(u2, 0.52, 0.55, 0.595, 0.625);
    out.tag[TAG["Confirmed@newCard1"]] = pulse(u2, 0.91, 0.94, 0.955, 0.985);
  }

  // ---- "Keep each part ignorant of the rest." ----
  // The two contracts; intent down, state back; the module alone; out of its socket, which stays; a replacement in,
  // the same outside; seated and reconnected; a signal through it. Nothing else moves.
  const contracts = pulse(u3, 0.1, 0.14, 0.4, 0.46);
  out.lit[INDEX.stateSocket] = Math.max(out.lit[INDEX.stateSocket], contracts);
  out.lit[INDEX.coreSocket] = Math.max(out.lit[INDEX.coreSocket], contracts);
  const alone = pulse(u3, 0.36, 0.4, 0.6, 0.66);
  const outA = seg(u3, 0.4, 0.46), outB = seg(u3, 0.46, 0.53);
  move(out, MATCH, -0.45 * outB, 0.85 * outB, 0.75 * outA, 1 - seg(u3, 0.52, 0.58), alone);
  const inA = seg(u3, 0.5, 0.57), inB = seg(u3, 0.57, 0.64);
  move(out, ALT, 0.45 * (1 - inA), 0.85 * (1 - inA), 0.75 * (1 - inB), seg(u3, 0.48, 0.53), alone);
  light(out, PIPES, pulse(u3, 0.63, 0.65, 0.7, 0.74));
  if (u3 > 0 && u3 < 1) {
    signal(out, 0, pulse(u3, 0.15, 0.16, 0.24, 0.25), P.titlebar + (P.api - P.titlebar) * seg(u3, 0.16, 0.24));
    signal(out, 1, pulse(u3, 0.24, 0.25, 0.32, 0.33), P.api - (P.api - P.titlebar) * seg(u3, 0.25, 0.32));
    if (u3 > 0.69) signal(out, 0, pulse(u3, 0.69, 0.7, 0.8, 0.81), P.apiOut + (P.answer - P.apiOut) * seg(u3, 0.7, 0.8));
    out.tag[TAG["Intent@stateSocket"]] = pulse(u3, 0.16, 0.19, 0.3, 0.33);
    out.tag[TAG["State@coreSocket"]] = pulse(u3, 0.25, 0.28, 0.36, 0.4);
    out.tag[TAG["Match@stage1"]] = Math.max(out.tag[TAG["Match@stage1"]], pulse(u3, 0.36, 0.4, 0.46, 0.5));
    out.tag[TAG["Replaceable@slot"]] = pulse(u3, 0.55, 0.59, 0.82, 0.86);
  }

  // Rebuild: as the backend lands its persistence lights, as services land their pathways connect, then state syncs;
  // once whole, a signal runs the thread from the window to storage.
  light(out, PERSIST, 0.8 * pulse(r, 0.3, 0.36, 0.42, 0.48));
  light(out, PIPES, 0.8 * pulse(r, 0.5, 0.55, 0.6, 0.65));
  light(out, SYNC, 0.8 * pulse(r, 0.6, 0.64, 0.7, 0.74));
  // The pass runs while the window is still on its way in, framed on the core, so each part it lights is seen.
  // It rests at each callback in turn: the pending request in State, the steady contract socket, the local
  // pipeline answering; then on to storage.
  const via = P.state + seg(r, 0.63, 0.65) + (P.detect - P.api) * seg(r, 0.68, 0.7) + (P.answer - P.detect) * seg(r, 0.7, 0.76) + (P.storage - P.answer) * seg(r, 0.76, 0.8);
  if (r > 0.58 && r < 0.84) signal(out, 0, pulse(r, 0.59, 0.6, 0.81, 0.82), via);

  // A signal lights each part as it passes.
  for (let s = 0; s < SIGNALS; s++) {
    const o = out.sig[s * 3] * (1 - out.sig[s * 3 + 2]);
    if (o <= 0) continue;
    const at = out.sig[s * 3 + 1];
    for (let k = Math.max(0, Math.floor(at - 1)); k <= Math.min(PORTS.length - 1, Math.ceil(at + 1)); k++) {
      const b = o * Math.max(0, 1 - Math.abs(at - k) * 1.6);
      light(out, PORT_LIT[k], b);
    }
  }
  return out;
}
