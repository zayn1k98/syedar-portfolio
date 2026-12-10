"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  EdgesGeometry,
  LineBasicMaterial,
  LineDashedMaterial,
  LineSegments,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Vector3,
  type Group,
  type InterleavedBufferAttribute,
  type Mesh,
  type OrthographicCamera,
} from "three";
import type { Line2 } from "three-stdlib";
import { PORT_X } from "@/config";
import { depth } from "@/content/acts";
import { palette } from "@/design/tokens";
import { useTheme } from "@/lib/hooks";
import { INDEX, LABELS, LAYERS, PARTS, PORTS, SETS, SET_OF, SET_PAD, SIGNALS, TAGS, TREE, createSample, sample, type Part } from "@/lib/anatomy";
import { PEN, progress, stageTop, story } from "@/lib/story";
import type { SceneProps } from "@/components/Stage3D";
import { useFirstFrame } from "./useFirstFrame";
import styles from "./Story3D.module.css";

// ---------- Shared geometry: one of each shape, scaled per part ----------

const box = new BoxGeometry(1, 1, 1);
const boxEdges = new EdgesGeometry(box);
const cyl = new CylinderGeometry(0.5, 0.5, 1, 48);
const cylEdges = new EdgesGeometry(cyl, 30);
const disc = new CircleGeometry(0.5, 32);
const ring = new BufferGeometry().setFromPoints(
  Array.from({ length: 49 }, (_, i) => new Vector3(Math.cos((i / 48) * Math.PI * 2) * 0.5, Math.sin((i / 48) * Math.PI * 2) * 0.5, 0)),
);
const net = PARTS[INDEX.network].size;
// The network boundary, at its real size so its dashes are even.
const gap = new BufferGeometry().setFromPoints(
  [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ].map(([x, y]) => new Vector3((x * net[0]) / 2, (y * net[1]) / 2, 0)),
);
// An added list row's edge, at its real size for the same reason: dashed while it is unconfirmed.
const rowSize = PARTS[INDEX.newCard0].size;
const rowEdges = new EdgesGeometry(new BoxGeometry(rowSize[0], rowSize[1], rowSize[2]));
new LineSegments(rowEdges).computeLineDistances();
const treeLinks = new Float32Array(TREE.length * 6);
/** The parts at each end of each tree link, in the order treeLinks holds them. */
const TREE_ENDS = TREE.flat().map((id) => INDEX[id]);

/** The camera looks from the front left and above, near-isometric: the exploded axis recedes up and to the left. */
const VIEW = new Vector3(-1, 0.82, 1).normalize();

// The thread: a curve through the ports, sampled at a fixed number of segments and written in place each frame, in
// two runs so it can part at the network.
const SEG = 240;
const linePoints = Array.from({ length: SEG + 2 }, (): [number, number, number] => [0, 0, 0]);
// Control points: the top edge, two more down the port's column (so it leaves the edge straight, as the 2D line
// arrives), one just above the way in, the ports, below the last port, the bottom edge.
const IN = 4;
const LAST = IN + PORTS.length - 1;
const ctrl = Array.from({ length: LAST + 3 }, () => new Vector3());
const curve = new CatmullRomCurve3(ctrl, false, "centripetal");
/** Where the curve passes port k (control point i is at i / (count - 1)). */
const atPort = (k: number) => (IN + k) / (ctrl.length - 1);
const NETWORK = PORTS.findIndex((q) => q.part === "network");
const v = new Vector3();
const w = new Vector3();
const right = new Vector3();
const up = new Vector3();
const out = createSample();
/** Per framing (the whole system, then each of SETS): left, right, bottom, top, on the camera's right and up. */
const bounds = new Float32Array((SETS + 1) * 4);
/** The overview's layer names and the essays' words (DOM, beside the canvas), placed by the frame loop. */
const labelEls: (HTMLSpanElement | null)[] = [];
const tagEls: (HTMLSpanElement | null)[] = [];

/**
 * What the thread was last drawn from (its control points, then each run's ends): when nothing in it moved, as while
 * the camera holds in an essay, the curve is not sampled again and nothing is uploaded.
 */
let threadKey = new Float32Array(0);
function threadMoved(t0a: number, t1a: number, t0b: number, t1b: number) {
  const n = ctrl.length * 3;
  if (threadKey.length !== n + 4) threadKey = new Float32Array(n + 4).fill(NaN);
  let moved = threadKey[n] !== Math.fround(t0a) || threadKey[n + 1] !== Math.fround(t1a) || threadKey[n + 2] !== Math.fround(t0b) || threadKey[n + 3] !== Math.fround(t1b);
  for (let i = 0; i < ctrl.length; i++) {
    const c = ctrl[i];
    if (threadKey[i * 3] !== Math.fround(c.x) || threadKey[i * 3 + 1] !== Math.fround(c.y) || threadKey[i * 3 + 2] !== Math.fround(c.z)) moved = true;
    threadKey[i * 3] = c.x;
    threadKey[i * 3 + 1] = c.y;
    threadKey[i * 3 + 2] = c.z;
  }
  threadKey[n] = t0a;
  threadKey[n + 1] = t1a;
  threadKey[n + 2] = t0b;
  threadKey[n + 3] = t1b;
  return moved;
}

/** Writes the curve from t0 to t1 into a line's segment buffer (exact at both ends); returns the segment count. */
function writeRun(a: Float32Array, t0: number, t1: number) {
  if (t1 <= t0) return 0;
  curve.getPoint(t0, v);
  let n = 0;
  for (let k = Math.floor(t0 * SEG) + 1; ; k++) {
    const t = Math.min(k / SEG, t1);
    curve.getPoint(t, w);
    a[n * 6] = v.x;
    a[n * 6 + 1] = v.y;
    a[n * 6 + 2] = v.z;
    a[n * 6 + 3] = w.x;
    a[n * 6 + 4] = w.y;
    a[n * 6 + 5] = w.z;
    n++;
    v.copy(w);
    if (t >= t1) return n;
  }
}

/** Where a 3D point lands on screen, in px from the canvas's top left (into v.x, v.y). */
function toScreen(x: number, y: number, z: number, cam: OrthographicCamera, width: number, height: number) {
  v.set(x, y, z).project(cam);
  v.set(((v.x + 1) / 2) * width, ((1 - v.y) / 2) * height, 0);
}

/**
 * The DOM words (layer names, essay words), each written only when it moves or fades, through typed CSS values
 * kept per word where the browser has them, so a frame allocates no style strings. A word's width is read once,
 * the first time it shows, so it can be kept between `lo` and `hi` (clear of the text column and the page edge).
 */
type Word = { el: HTMLSpanElement; w: number; x: number; y: number; o: number; tx?: CSSUnitValue; ty?: CSSUnitValue; t?: CSSTransformValue; ov?: CSSUnitValue };
const typed = typeof window !== "undefined" && "CSSTranslate" in window && "attributeStyleMap" in HTMLElement.prototype;
const words = new Map<HTMLSpanElement, Word>();
function word(el: HTMLSpanElement) {
  let wd = words.get(el);
  if (!wd) {
    wd = { el, w: -1, x: NaN, y: NaN, o: -1 };
    if (typed) {
      wd.tx = CSS.px(0);
      wd.ty = CSS.px(0);
      wd.t = new CSSTransformValue([new CSSTranslate(wd.tx, wd.ty)]);
      wd.ov = CSS.number(0);
    }
    words.set(el, wd);
  }
  return wd;
}
/** Places a word just left or right of the screen point in v; nothing is written while it is hidden or still. */
function place(el: HTMLSpanElement | null, opacity: number, left: boolean, lo: number, hi: number) {
  if (!el) return;
  const wd = word(el);
  const o = Math.round(Math.max(0, opacity) * 100) / 100;
  if (o !== wd.o) {
    wd.o = o;
    if (wd.ov) {
      wd.ov.value = o;
      el.attributeStyleMap.set("opacity", wd.ov);
    } else el.style.opacity = String(o);
  }
  if (o <= 0) return;
  if (wd.w < 0) wd.w = el.offsetWidth;
  const x = Math.round(Math.min(Math.max(left ? v.x - 12 - wd.w : v.x + 12, lo), hi - wd.w));
  const y = Math.round(v.y - 9);
  if (x === wd.x && y === wd.y) return;
  wd.x = x;
  wd.y = y;
  if (wd.t && wd.tx && wd.ty) {
    wd.tx.value = x;
    wd.ty.value = y;
    el.attributeStyleMap.set("transform", wd.t);
  } else el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
}

// One set of materials per part, so each part's emphasis is a few uniforms. Module-level: the frame loop recolours
// and fades them in place, and there is one scene.
type Mats = { fill: MeshLambertMaterial | MeshBasicMaterial; edge: LineBasicMaterial; dash: LineDashedMaterial | null };
const lambert = () => new MeshLambertMaterial({ transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const mats: Mats[] = PARTS.map((p) => ({
  fill: p.tone === "surface" || p.tone === "raised" ? lambert() : new MeshBasicMaterial({ transparent: true }),
  edge: new LineBasicMaterial({ transparent: true }),
  dash: p.id.startsWith("newCard") ? new LineDashedMaterial({ transparent: true, dashSize: 0.05, gapSize: 0.04 }) : null,
}));
const treeMat = new LineBasicMaterial({ transparent: true });
/** Parts whose first child is a fill. */
const FILLED = PARTS.map((p) => p.shape === "box" || p.shape === "cyl" || p.shape === "dot");
const dashed = new LineDashedMaterial({ transparent: true, dashSize: 0.08, gapSize: 0.07 });
const sigMats = Array.from({ length: SIGNALS }, () => new MeshBasicMaterial({ transparent: true, depthTest: false }));
const tone = { surface: new Color(), raised: new Color(), ink: new Color(), muted: new Color(), accent: new Color(), thread: new Color() };

function PartView({ part, mats, set }: { part: Part; mats: Mats; set: (g: Group | null) => void }) {
  const rot: [number, number, number] = part.turn === "side" ? [0, Math.PI / 2, 0] : [0, 0, 0];
  return (
    <group ref={set}>
      {/* The fill first and the edges beside it, so an empty fill can be left out of the frame on its own. */}
      {part.shape === "box" && <mesh geometry={box} material={mats.fill} scale={part.size} />}
      {part.shape === "box" && <lineSegments geometry={boxEdges} material={mats.edge} scale={part.size} />}
      {mats.dash && <lineSegments geometry={rowEdges} material={mats.dash} />}
      {part.shape === "cyl" && <mesh geometry={cyl} material={mats.fill} scale={part.size} />}
      {part.shape === "cyl" && <lineSegments geometry={cylEdges} material={mats.edge} scale={part.size} />}
      {part.shape === "frame" && <lineSegments geometry={boxEdges} material={mats.edge} scale={part.size} />}
      {part.shape === "dot" && <mesh geometry={disc} material={mats.fill} scale={part.size} rotation={rot} />}
      {part.shape === "ring" && <lineLoop geometry={ring} material={mats.edge} scale={part.size} rotation={rot} />}
    </group>
  );
}

function Scene({ active, onReady }: SceneProps) {
  const t = palette[useTheme()];
  const { camera, invalidate } = useThree();
  const groups = useRef<(Group | null)[]>([]);
  const lines = useRef<(Line2 | null)[]>([]);
  const signals = useRef<(Mesh | null)[]>([]);
  const tree = useRef<LineSegments>(null);
  const gapLine = useRef<LineSegments>(null);
  useFirstFrame(onReady);

  useEffect(() => {
    story.invalidate = invalidate;
    return () => {
      story.invalidate = () => {};
    };
  }, [invalidate]);

  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);

  // The camera's direction never changes; only where it stands and its zoom. Signals face it.
  useEffect(() => {
    camera.position.copy(VIEW).multiplyScalar(100);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    gapLine.current?.computeLineDistances();
    for (const s of signals.current) s?.quaternion.copy(camera.quaternion);
  }, [camera]);

  // Theme: the same materials, recoloured (the frame loop mixes these per part).
  useEffect(() => {
    tone.surface.set(t.surface);
    tone.raised.set(t.raised);
    tone.ink.set(t.ink);
    tone.muted.set(t.muted);
    tone.accent.set(t.accent);
    tone.thread.set(t.thread);
    treeMat.color.set(t.muted);
    invalidate();
  }, [t, invalidate]);

  useFrame((state) => {
    const cam = state.camera as OrthographicCamera;
    const size = state.size;
    const p = progress();
    sample(p, out);
    const pos = out.pos;
    const g = groups.current;

    // Each part: where it is, whether it is there, and its emphasis: full parts in ink, subordinate ones stepped back
    // to a lighter line and a fainter surface, linework only inside the assembled object, the accent on the one
    // being talked about.
    for (let i = 0; i < PARTS.length; i++) {
      const part = PARTS[i];
      const k = out.weight[i], vis = out.vis[i], lit = out.lit[i];
      const gi = g[i];
      if (gi) {
        gi.position.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
        gi.visible = vis > 0.002;
      }
      const m = mats[i];
      const flat = part.tone === "ink" || part.tone === "muted";
      m.fill.color.copy(tone[part.tone]).lerp(tone.accent, flat ? lit : lit * 0.3);
      m.edge.color.copy(tone.muted).lerp(tone.ink, part.shape === "frame" && part.tone !== "ink" ? 0 : k).lerp(tone.accent, lit);
      m.edge.opacity = (part.shape === "frame" ? 0.3 + 0.6 * k : 0.3 + 0.7 * k) * vis;
      m.fill.opacity = part.shape === "dot" ? (0.25 + 0.75 * k) * vis * (0.3 + 0.7 * out.solid[i]) : (0.2 + 0.74 * k) * out.solid[i] * vis;
      // Linework hides nothing: an invisible fill must not take the depth of what is drawn after it, nor a draw call.
      m.fill.depthWrite = out.solid[i] > 0.5;
      if (gi && FILLED[i]) gi.children[0].visible = m.fill.opacity > 0.002;
      if (m.dash) {
        // An added row: dashed while pending, greyed if its save failed, solid once confirmed.
        const n = part.id === "newCard0" ? 0 : 1;
        const ok = out.row[n * 2], failed = out.row[n * 2 + 1];
        // Failed: muted, and broken into short dashes far apart.
        m.dash.color.copy(tone.ink).lerp(tone.muted, failed);
        m.dash.dashSize = 0.05 - 0.035 * failed;
        m.dash.gapSize = 0.04 + 0.05 * failed;
        m.dash.opacity = (0.3 + 0.7 * k) * vis * (1 - ok);
        m.edge.opacity *= ok;
        m.fill.opacity *= (0.45 + 0.55 * ok) * (1 - 0.5 * failed);
      }
    }
    const root = INDEX.root;
    treeMat.opacity = (0.3 + 0.6 * out.weight[root]) * out.vis[root];
    // The network is drawn as its gap opens: packed, the device and the server are one object.
    const parted = Math.min(1, out.cut);
    dashed.color.copy(tone.muted).lerp(tone.ink, parted * 0.6);
    dashed.opacity = (0.35 + 0.65 * Math.max(out.weight[INDEX.network], parted)) * out.network;

    // The state tree's links follow its cells.
    let treeMoved = false;
    for (let n = 0; n < TREE_ENDS.length; n++)
      for (let c = 0; c < 3; c++) {
        const x = pos[TREE_ENDS[n] * 3 + c];
        if (treeLinks[n * 3 + c] !== x) treeMoved = true;
        treeLinks[n * 3 + c] = x;
      }
    if (tree.current && treeMoved) tree.current.geometry.attributes.position.needsUpdate = true;

    // Framing: the whole system as it stands, or an essay's parts, crossfaded, into the right half on desktop or the
    // band on a tablet. Bounds are on the camera's right and up axes, in world units.
    const desk = size.width >= 1024;
    // In the essays the frame keeps room on the right for their words; at rest the system draws in to a smaller
    // frame, so the contact below is what holds the eye.
    const x0 = desk ? size.width * 0.54 + 88 * out.overview : 32 + 96 * out.overview;
    const x1 = desk ? size.width - Math.max(72, size.width * 0.07) - 64 * out.inside * (1 - out.rest) : size.width - 32;
    const y0 = desk ? 40 : 20;
    const y1 = size.height - (desk ? 56 : 24);
    // Words stay clear of the text column (desktop) and of the page's beat marks at the right edge.
    const lo = desk ? size.width * 0.54 : 8;
    const hi = size.width - 48;
    for (let b = 0; b < bounds.length; b += 4) {
      bounds[b] = bounds[b + 2] = Infinity;
      bounds[b + 1] = bounds[b + 3] = -Infinity;
    }
    for (let i = 0; i < PARTS.length; i++) {
      const s = PARTS[i].size;
      // The network is framed by the point the thread crosses it at, and only in the essays.
      const gapPart = PARTS[i].shape === "gap";
      const pad = gapPart ? 0.3 : Math.max(s[0], s[1], s[2]) / 2;
      v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const r = v.dot(right), u = v.dot(up);
      for (let b = gapPart ? 1 : 0; b <= SETS; b++) {
        if (b && !(SET_OF[i] & (1 << (b - 1)))) continue;
        const e = pad + (b ? SET_PAD[b - 1] : out.room);
        bounds[b * 4] = Math.min(bounds[b * 4], r - e);
        bounds[b * 4 + 1] = Math.max(bounds[b * 4 + 1], r + e);
        bounds[b * 4 + 2] = Math.min(bounds[b * 4 + 2], u - e);
        bounds[b * 4 + 3] = Math.max(bounds[b * 4 + 3], u + e);
      }
    }
    let rest = 1;
    for (let s = 0; s < SETS; s++) rest -= out.frame[s];
    let r0 = 0, r1 = 0, u0 = 0, u1 = 0;
    for (let b = 0; b <= SETS; b++) {
      const k = b ? out.frame[b - 1] : rest;
      if (k <= 0) continue;
      r0 += k * bounds[b * 4];
      r1 += k * bounds[b * 4 + 1];
      u0 += k * bounds[b * 4 + 2];
      u1 += k * bounds[b * 4 + 3];
    }
    const zoom = Math.min((x1 - x0) / (r1 - r0), (y1 - y0) / (u1 - u0)) * (1 - 0.3 * out.rest);
    // The system's centre goes to the centre of its frame: offset from the canvas centre, in world units.
    const dx = ((x0 + x1) / 2 - size.width / 2) / zoom;
    const dy = (size.height / 2 - (y0 + y1) / 2) / zoom;
    cam.zoom = zoom;
    cam.position
      .copy(right)
      .multiplyScalar((r0 + r1) / 2 - dx)
      .addScaledVector(up, (u0 + u1) / 2 - dy)
      .addScaledVector(VIEW, 100);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    // The thread: down from the top edge on the port's column (vertical there, as the 2D line is), a gentle bend to
    // just above the way in on the title bar, through every port, and on to the bottom edge on the same column.
    // Screen points are placed in screen space, at the depth of the port they lead to.
    for (let k = 0; k < PORTS.length; k++) {
      const { part, at } = PORTS[k];
      const i = INDEX[part];
      ctrl[IN + k].set(pos[i * 3] + at[0], pos[i * 3 + 1] + at[1], pos[i * 3 + 2] + at[2]);
    }
    const px = PORT_X / 50 - 1;
    w.copy(ctrl[IN]).project(cam);
    const inY = Math.max(48, ((1 - w.y) / 2) * size.height - 56);
    ctrl[0].set(px, 1, w.z).unproject(cam);
    ctrl[1].set(px, 1 - (2 * Math.min(40, inY / 4)) / size.height, w.z).unproject(cam);
    ctrl[2].set(px, 1 - (2 * Math.min(96, inY / 2)) / size.height, w.z).unproject(cam);
    ctrl[3].set(w.x, 1 - (2 * inY) / size.height, w.z).unproject(cam);
    w.copy(ctrl[LAST]).project(cam);
    const lastY = ((1 - w.y) / 2) * size.height;
    const outY = Math.min(size.height - 24, lastY + 90);
    ctrl[LAST + 1].set(px, 1 - (2 * outY) / size.height, w.z).unproject(cam);
    ctrl[LAST + 2].set(px, -1, w.z).unproject(cam);

    // How much is drawn: to the pen on the way in (the 2D line is drawn to the same height), then through the
    // system over the "thread enters" beat, and out to the bottom edge, again with the pen, in the last beat.
    const pen = PEN * story.vh - stageTop();
    const step = 1 / (ctrl.length - 1);
    const inFrac = Math.max(Math.min(1, Math.max(0, pen / inY)), Math.min(1, (p + 1) * 4));
    let end = Math.max(inFrac, out.enter) * IN * step;
    if (end >= IN * step) end = (IN + out.reach) * step;
    // Below a tablet's band the pen is off the stage, so there the way out is drawn over the last beat instead.
    const exit = pen < size.height ? (pen - lastY) / (size.height - lastY) : (p - story.names.length + 1) / 0.8;
    if (out.reach >= PORTS.length - 1 && p >= story.names.length - 1) end = (LAST + 2 * Math.min(1, Math.max(0, exit))) * step;
    // Two runs, the device's side and the server's, meeting at the network: there they can part (each pulling back
    // from the crossing), and the far one steps back with the server. In the essays the start is drawn in to the
    // title bar.
    const cut = (out.cut * 0.45) / (ctrl.length - 1);
    const [a, b] = lines.current;
    const t0a = out.inside * atPort(0), t1a = Math.min(end, atPort(NETWORK) - cut), t0b = atPort(NETWORK) + cut;
    if (a && b) {
      b.material.opacity = 0.25 + 0.75 * out.far;
      if (threadMoved(t0a, t1a, t0b, end)) {
        const da = (a.geometry.attributes.instanceStart as InterleavedBufferAttribute).data;
        const db = (b.geometry.attributes.instanceStart as InterleavedBufferAttribute).data;
        a.geometry.instanceCount = writeRun(da.array as Float32Array, t0a, t1a);
        b.geometry.instanceCount = writeRun(db.array as Float32Array, t0b, end);
        da.needsUpdate = true;
        db.needsUpdate = true;
      }
    }

    // Signals: beads on the thread, a fixed size on screen, greyed when stalled.
    for (let s = 0; s < SIGNALS; s++) {
      const m = signals.current[s];
      const o = out.sig[s * 3];
      if (!m) continue;
      m.visible = o > 0.002;
      if (!m.visible) continue;
      curve.getPoint(atPort(out.sig[s * 3 + 1]), m.position);
      // A held (failed) request is larger, so it reads in the parted thread.
      m.scale.setScalar((8 + 5 * out.sig[s * 3 + 2]) / zoom);
      sigMats[s].color.copy(tone.thread).lerp(tone.muted, out.sig[s * 3 + 2]);
      sigMats[s].opacity = o;
    }

    // Layer names for the overview: each set just left of a point on its layer's lower-left edge, so the names
    // step up the stack. The frame keeps room for them on the left, clear of the text column.
    for (let n = 0; n < LAYERS; n++) {
      const i = INDEX[LABELS[n].part];
      const at = LABELS[n].at;
      if (out.overview > 0) toScreen(pos[i * 3] + at[0], pos[i * 3 + 1] + at[1], pos[i * 3 + 2] + at[2], cam, size.width, size.height);
      place(labelEls[n], out.overview, true, lo, hi);
    }
    // The essays' words, on the parts they name.
    for (let n = 0; n < TAGS.length; n++) {
      const { part, at, on } = TAGS[n];
      const i = INDEX[part];
      if (out.tag[n] > 0) {
        if (on === undefined) w.set(pos[i * 3] + at[0], pos[i * 3 + 1] + at[1], pos[i * 3 + 2] + at[2]);
        else curve.getPoint(atPort(on), w);
        toScreen(w.x, w.y, w.z, cam, size.width, size.height);
      }
      place(tagEls[n], out.tag[n], TAGS[n].side === "left", lo, hi);
    }
  });

  return (
    <>
      <ambientLight intensity={2.2} />
      <directionalLight position={[-2, 5, 3]} intensity={0.9} />
      {PARTS.map((part, i) =>
        part.shape === "gap" ? (
          <group key={part.id} ref={(el) => void (groups.current[i] = el)}>
            <lineSegments ref={gapLine} geometry={gap} material={dashed} />
          </group>
        ) : (
          <PartView key={part.id} part={part} mats={mats[i]} set={(el) => void (groups.current[i] = el)} />
        ),
      )}
      <lineSegments ref={tree} material={treeMat}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[treeLinks, 3]} />
        </bufferGeometry>
      </lineSegments>
      {[0, 1].map((n) => (
        <Line key={n} ref={(el) => void (lines.current[n] = el as Line2 | null)} points={linePoints} color={t.thread} lineWidth={1.5} transparent frustumCulled={false} renderOrder={2} />
      ))}
      {sigMats.map((m, s) => (
        <mesh key={s} ref={(el) => void (signals.current[s] = el)} geometry={disc} material={m} renderOrder={3} visible={false} />
      ))}
    </>
  );
}

export default function Story3D({ onLost, ...props }: SceneProps & { onLost: () => void }) {
  return (
    <>
      <Canvas
        orthographic
        flat
        camera={{ position: [0, 0, 100], zoom: 100, near: 1, far: 400 }}
        dpr={[1, 1.5]}
        frameloop={props.active ? "demand" : "never"}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        // A lost context is not waited for: the page goes back to its drawings (see SystemStory).
        // (R3F also loses the context itself, after the scene is unmounted: by then the canvas is out of the page.)
        onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", () => gl.domElement.isConnected && onLost())}
      >
        <Scene {...props} />
      </Canvas>
      {depth.layers.map((l, i) => (
        <span key={l.id} ref={(el) => void (labelEls[i] = el)} className={`meta ${styles.label}`}>
          {l.name}
        </span>
      ))}
      {TAGS.map((tag, i) => (
        <span key={i} ref={(el) => void (tagEls[i] = el)} className={`meta ${styles.label}`}>
          {tag.text}
        </span>
      ))}
    </>
  );
}
