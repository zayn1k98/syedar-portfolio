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
  MeshBasicMaterial,
  MeshLambertMaterial,
  Vector3,
  type Group,
  type InterleavedBufferAttribute,
  type LineSegments,
  type OrthographicCamera,
} from "three";
import type { Line2 } from "three-stdlib";
import { PORT_X } from "@/config";
import { depth } from "@/content/acts";
import { palette } from "@/design/tokens";
import { useTheme } from "@/lib/hooks";
import { INDEX, LABELS, LAYERS, LAYER_OF, PARTS, PORTS, TREE, createSample, sample, type Part } from "@/lib/anatomy";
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
const treeLinks = new Float32Array(TREE.length * 6);
/** The parts at each end of each tree link, in the order treeLinks holds them. */
const TREE_ENDS = TREE.flat().map((id) => INDEX[id]);

/** The camera looks from the front left and above, near-isometric: the exploded axis recedes up and to the left. */
const VIEW = new Vector3(-1, 0.82, 1).normalize();

// The thread: a fixed number of segments along a curve through the ports, rewritten in place each frame.
const SEG = 240;
const linePoints = Array.from({ length: SEG + 1 }, (): [number, number, number] => [0, 0, 0]);
// Control points: the top edge, two more down the port's column (so it leaves the edge straight, as the 2D line
// arrives), beside the window, the ports, below the last port, the bottom edge.
const IN = 4;
const LAST = IN + PORTS.length - 1;
const ctrl = Array.from({ length: LAST + 3 }, () => new Vector3());
const curve = new CatmullRomCurve3(ctrl, false, "centripetal");
const v = new Vector3();
const w = new Vector3();
const right = new Vector3();
const up = new Vector3();
const out = createSample();
/** The overview's layer names (DOM, beside the canvas), placed by the frame loop. */
const labelEls: (HTMLSpanElement | null)[] = [];

type Mats = {
  surface: MeshLambertMaterial;
  raised: MeshLambertMaterial;
  ink: MeshBasicMaterial;
  muted: MeshBasicMaterial;
  edge: LineBasicMaterial;
  soft: LineBasicMaterial;
};
const lambert = () => new MeshLambertMaterial({ transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const makeMats = (): Mats => ({
  surface: lambert(),
  raised: lambert(),
  ink: new MeshBasicMaterial({ transparent: true }),
  muted: new MeshBasicMaterial({ transparent: true }),
  edge: new LineBasicMaterial({ transparent: true }),
  soft: new LineBasicMaterial({ transparent: true }),
});

function PartView({ part, mats, set }: { part: Part; mats: Mats; set: (g: Group | null) => void }) {
  const rot: [number, number, number] = part.turn === "side" ? [0, Math.PI / 2, 0] : [0, 0, 0];
  const fill = mats[part.tone];
  return (
    <group ref={set}>
      {part.shape === "box" && (
        <mesh geometry={box} material={fill} scale={part.size}>
          <lineSegments geometry={boxEdges} material={mats.edge} />
        </mesh>
      )}
      {part.shape === "cyl" && (
        <mesh geometry={cyl} material={fill} scale={part.size}>
          <lineSegments geometry={cylEdges} material={mats.edge} />
        </mesh>
      )}
      {part.shape === "frame" && <lineSegments geometry={boxEdges} material={mats.soft} scale={part.size} />}
      {part.shape === "dot" && <mesh geometry={disc} material={fill} scale={part.size} rotation={rot} />}
      {part.shape === "ring" && <lineLoop geometry={ring} material={mats.edge} scale={part.size} rotation={rot} />}
    </group>
  );
}

// One set of materials per layer (and one for the network), so a layer's emphasis is a few uniforms. Module-level:
// the frame loop recolours and fades them in place, and there is one scene.
const mats = Array.from({ length: LAYERS + 1 }, makeMats);
const dashed = new LineDashedMaterial({ transparent: true, dashSize: 0.08, gapSize: 0.07 });
const tone = { ink: new Color(), muted: new Color() };

function Scene({ active, onReady }: SceneProps) {
  const t = palette[useTheme()];
  const { camera, invalidate } = useThree();
  const groups = useRef<(Group | null)[]>([]);
  const line = useRef<Line2>(null);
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

  // The camera's direction never changes; only where it stands and its zoom.
  useEffect(() => {
    camera.position.copy(VIEW).multiplyScalar(100);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    gapLine.current?.computeLineDistances();
  }, [camera]);

  // Theme: the same materials, recoloured.
  useEffect(() => {
    tone.ink.set(t.ink);
    tone.muted.set(t.muted);
    for (const m of mats) {
      m.surface.color.set(t.surface);
      m.raised.color.set(t.raised);
      m.ink.color.set(t.ink);
      m.muted.color.set(t.muted);
      m.soft.color.set(t.muted);
    }
    dashed.color.set(t.muted);
    invalidate();
  }, [t, invalidate]);

  useFrame((state) => {
    const cam = state.camera as OrthographicCamera;
    const size = state.size;
    const p = progress();
    sample(p, out);
    const pos = out.pos;
    const g = groups.current;
    for (let i = 0; i < PARTS.length; i++) g[i]?.position.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);

    // Emphasis: the active layer in ink, the others stepped back to a lighter line and a fainter surface.
    for (let l = 0; l <= LAYERS; l++) {
      const k = l < LAYERS ? out.weight[l] : out.networkWeight;
      const m = mats[l];
      m.surface.opacity = m.raised.opacity = 0.2 + 0.74 * k;
      m.ink.opacity = m.muted.opacity = 0.25 + 0.75 * k;
      m.edge.color.copy(tone.muted).lerp(tone.ink, k);
      m.edge.opacity = 0.3 + 0.7 * k;
      m.soft.opacity = 0.3 + 0.6 * k;
    }
    // The network is drawn as its gap opens: packed, the device and the server are one object.
    dashed.opacity = (0.35 + 0.65 * out.networkWeight) * out.network;

    // The state tree's links follow its cells.
    for (let n = 0; n < TREE_ENDS.length; n++) for (let c = 0; c < 3; c++) treeLinks[n * 3 + c] = pos[TREE_ENDS[n] * 3 + c];
    if (tree.current) tree.current.geometry.attributes.position.needsUpdate = true;

    // Framing: fit the whole system, as it stands now, into the right half on desktop or the band on a tablet.
    const desk = size.width >= 1024;
    const x0 = desk ? size.width * 0.51 + 88 * out.overview : 32 + 96 * out.overview;
    const x1 = desk ? size.width - Math.max(72, size.width * 0.07) : size.width - 32;
    const y0 = desk ? 40 : 20;
    const y1 = size.height - (desk ? 56 : 24);

    let r0 = Infinity, r1 = -Infinity, u0 = Infinity, u1 = -Infinity;
    for (let i = 0; i < PARTS.length; i++) {
      if (PARTS[i].shape === "gap") continue;
      const s = PARTS[i].size;
      const pad = Math.max(s[0], s[1], s[2]) / 2;
      v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const r = v.dot(right), u = v.dot(up);
      r0 = Math.min(r0, r - pad);
      r1 = Math.max(r1, r + pad);
      u0 = Math.min(u0, u - pad);
      u1 = Math.max(u1, u + pad);
    }
    const zoom = Math.min((x1 - x0) / (r1 - r0), (y1 - y0) / (u1 - u0));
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

    // The thread: down from the top edge on the port's column (vertical there, as the 2D line is), round the
    // outside of the stack to the window's title bar, through every port, and on to the bottom edge on the same
    // column. Screen points are placed in screen space, at the depth of the port they lead to.
    for (let k = 0; k < PORTS.length; k++) {
      const { part, at } = PORTS[k];
      const i = INDEX[part];
      ctrl[IN + k].set(pos[i * 3] + at[0], pos[i * 3 + 1] + at[1], pos[i * 3 + 2] + at[2]);
    }
    const px = PORT_X / 50 - 1;
    w.copy(ctrl[IN]).project(cam);
    const inX = ((w.x + 1) / 2) * size.width;
    const inY = Math.max(48, ((1 - w.y) / 2) * size.height - 56);
    const besideX = Math.min(size.width - 56, inX + 36);
    ctrl[0].set(px, 1, w.z).unproject(cam);
    ctrl[1].set(px, 1 - (2 * Math.min(40, inY / 4)) / size.height, w.z).unproject(cam);
    ctrl[2].set(px, 1 - (2 * Math.min(96, inY / 2)) / size.height, w.z).unproject(cam);
    ctrl[3].set((2 * besideX) / size.width - 1, 1 - (2 * inY) / size.height, w.z).unproject(cam);
    w.copy(ctrl[LAST]).project(cam);
    const lastY = ((1 - w.y) / 2) * size.height;
    const outY = Math.min(size.height - 24, lastY + 90);
    ctrl[LAST + 1].set(px, 1 - (2 * outY) / size.height, w.z).unproject(cam);
    ctrl[LAST + 2].set(px, -1, w.z).unproject(cam);

    const l = line.current;
    if (l) {
      const data = (l.geometry.attributes.instanceStart as InterleavedBufferAttribute).data;
      const a = data.array as Float32Array;
      curve.getPoint(0, v);
      for (let k = 1; k <= SEG; k++) {
        curve.getPoint(k / SEG, w);
        a[(k - 1) * 6] = v.x;
        a[(k - 1) * 6 + 1] = v.y;
        a[(k - 1) * 6 + 2] = v.z;
        a[(k - 1) * 6 + 3] = w.x;
        a[(k - 1) * 6 + 4] = w.y;
        a[(k - 1) * 6 + 5] = w.z;
        v.copy(w);
      }
      data.needsUpdate = true;
      // How much is drawn: to the pen on the way in (the 2D line is drawn to the same height), then through the
      // system over the "thread enters" beat, and out to the bottom edge, again with the pen, in the last beat.
      const pen = PEN * story.vh - stageTop();
      const step = 1 / (ctrl.length - 1);
      const inFrac = Math.max(Math.min(1, Math.max(0, pen / inY)), Math.min(1, (p + 1) * 4));
      let end = Math.max(inFrac, out.enter) * IN * step;
      if (end >= IN * step) end = (IN + out.reach) * step;
      if (out.reach >= PORTS.length - 1 && p >= story.names.length - 1) end = (LAST + 2 * Math.min(1, Math.max(0, (pen - lastY) / (size.height - lastY)))) * step;
      l.geometry.instanceCount = Math.round(end * SEG);
    }

    // Layer names for the overview: each set just left of a point on its layer's lower-left edge, so the names
    // step up the stack. The frame keeps room for them on the left, clear of the text column.
    for (let n = 0; n < LAYERS; n++) {
      const el = labelEls[n];
      if (!el) continue;
      // Hidden outside the overview: nothing to write.
      if (out.overview <= 0) {
        if (el.style.opacity !== "0") el.style.opacity = "0";
        continue;
      }
      const i = INDEX[LABELS[n].part];
      const at = LABELS[n].at;
      w.set(pos[i * 3] + at[0], pos[i * 3 + 1] + at[1], pos[i * 3 + 2] + at[2]).project(cam);
      const sx = ((w.x + 1) / 2) * size.width - 12;
      const sy = ((1 - w.y) / 2) * size.height;
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy - 9).toFixed(1)}px, 0) translateX(-100%)`;
      el.style.opacity = out.overview.toFixed(3);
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
          <PartView key={part.id} part={part} mats={mats[LAYER_OF[i]]} set={(el) => void (groups.current[i] = el)} />
        ),
      )}
      <lineSegments ref={tree} material={mats[1].soft}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[treeLinks, 3]} />
        </bufferGeometry>
      </lineSegments>
      <Line ref={line} points={linePoints} color={t.thread} lineWidth={1.5} frustumCulled={false} renderOrder={2} />
    </>
  );
}

export default function Story3D(props: SceneProps) {
  return (
    <>
      <Canvas
        orthographic
        flat
        camera={{ position: [0, 0, 100], zoom: 100, near: 1, far: 400 }}
        dpr={[1, 1.5]}
        frameloop={props.active ? "demand" : "never"}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <Scene {...props} />
      </Canvas>
      {depth.layers.map((l, i) => (
        <span key={l.id} ref={(el) => void (labelEls[i] = el)} className={`meta ${styles.label}`}>
          {l.name}
        </span>
      ))}
    </>
  );
}
