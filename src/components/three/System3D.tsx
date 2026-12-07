"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Edges, Line, OrbitControls } from "@react-three/drei";
import { Color, Object3D, type Group, type InstancedMesh } from "three";
import { depth } from "@/content/acts";
import { palette } from "@/design/tokens";
import { useTheme } from "@/lib/hooks";
import { BUSY, LINKS, PARTS, ROUTE, touches } from "@/lib/system";
import type { SceneProps } from "@/components/Stage3D";
import { useFirstFrame } from "./useFirstFrame";

type Props = SceneProps & { selected: number; onSelect: (i: number) => void };
type V3 = [number, number, number];

const { layers } = depth;
const GAP = 0.74; // with the camera 24 degrees up, this matches the 2D drawing
const HALF = 0.85; // half a plate
const y = (i: number) => ((layers.length - 1) / 2 - i) * GAP;
const at = (i: number): V3 => [PARTS[i].x * HALF, y(PARTS[i].layer), PARTS[i].z * HALF];
const flat = (links: [number, number][]) => new Float32Array(links.flatMap(([a, b]) => [...at(a), ...at(b)]));

// Stable arrays: built once, so no geometry is rebuilt on render.
const allLinks = flat(LINKS);
const linksOf = layers.map((_, layer) => flat(LINKS.filter((l) => touches(layer, l))));
const first = at(ROUTE[0]);
const last = at(ROUTE.at(-1)!);
const route: V3[] = [[first[0], first[1] + 0.75, first[2]], ...ROUTE.map(at), [last[0], last[1] - 0.75, last[2]]];
// Signals: the request rides the whole route, there and back; the rest each ride one link.
const signals = [
  { path: route, seconds: 7, offset: 0, size: 1.9, request: true },
  ...BUSY.map(({ link, seconds, offset }) => ({ path: link.map(at), seconds, offset, size: 1, request: false })),
];
const lengths = signals.map(({ path }) => path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1], p[2] - path[i][2])));

/** A point a fraction `u` of the way along a polyline. */
function along(path: V3[], lens: number[], u: number, out: Object3D) {
  let d = u * lens.reduce((a, b) => a + b, 0);
  let i = 0;
  while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
  const k = d / lens[i];
  out.position.set(...(path[i].map((v, n) => v + (path[i + 1][n] - v) * k) as V3));
}

function Scene({ active, selected, onSelect, onReady }: Props) {
  const t = palette[useTheme()];
  const { size, gl, invalidate } = useThree();
  const group = useRef<Group>(null);
  const parts = useRef<InstancedMesh>(null);
  const dots = useRef<InstancedMesh>(null);
  const clock = useRef(0);
  const dummy = useMemo(() => new Object3D(), []);
  useFirstFrame(onReady);

  // Parts: placed once, recoloured when the selection or theme changes.
  useEffect(() => {
    const mesh = parts.current;
    if (!mesh) return;
    const c = new Color();
    PARTS.forEach((p, i) => {
      dummy.position.set(...at(i));
      dummy.scale.setScalar(ROUTE.includes(i) ? 1.3 : 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, c.set(ROUTE.includes(i) ? t.thread : p.layer === selected ? t.accent : t.ink));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    const d = dots.current;
    if (d) {
      signals.forEach((s, i) => d.setColorAt(i, c.set(s.request ? t.thread : t.ink)));
      if (d.instanceColor) d.instanceColor.needsUpdate = true;
    }
    invalidate();
  }, [selected, t, dummy, invalidate]);

  // The loop only runs while the scene is on screen; start it again each time it comes back.
  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);

  useFrame((_, dt) => {
    // Elapsed time, not frame count: the same speed at 60 and 120 Hz.
    clock.current += Math.min(dt, 0.05);
    const now = clock.current;
    if (group.current) group.current.rotation.y = Math.sin(now * 0.22) * 0.16;
    const d = dots.current;
    if (d) {
      signals.forEach((s, i) => {
        const turn = now / s.seconds + s.offset;
        // The request goes down and comes back; the others run one way and start again.
        const u = s.request ? 0.5 - 0.5 * Math.cos(turn * Math.PI) : turn % 1;
        along(s.path, lengths[i], u, dummy);
        dummy.scale.setScalar(s.size);
        dummy.updateMatrix();
        d.setMatrixAt(i, dummy.matrix);
      });
      d.instanceMatrix.needsUpdate = true;
    }
    invalidate();
  });

  const fit = Math.min(size.width / 400, size.height / 528);
  return (
    <group scale={fit * 118} position={[0, -fit * 4, 0]}>
      <group ref={group}>
        {layers.map((l, i) => {
          const on = i === selected;
          return (
            <mesh
              key={l.id}
              position={[0, y(i), 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(i);
              }}
              onPointerOver={() => (gl.domElement.style.cursor = "pointer")}
              onPointerOut={() => (gl.domElement.style.cursor = "")}
            >
              <planeGeometry args={[HALF * 2, HALF * 2]} />
              <meshBasicMaterial color={on ? t.accent : t.surface} transparent opacity={on ? 0.1 : 0.5} depthWrite={false} side={2} />
              <Edges color={on ? t.accent : t.rule} lineWidth={on ? 1.75 : 1} />
            </mesh>
          );
        })}
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[allLinks, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color={t.muted} transparent opacity={0.45} />
        </lineSegments>
        <lineSegments key={selected}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[linksOf[selected], 3]} />
          </bufferGeometry>
          <lineBasicMaterial color={t.ink} />
        </lineSegments>
        {/* The Unfolding Line: one request's route through the system. */}
        <Line points={route} color={t.thread} lineWidth={2} />
        <instancedMesh ref={parts} args={[undefined, undefined, PARTS.length]}>
          <sphereGeometry args={[0.024, 12, 12]} />
          <meshBasicMaterial />
        </instancedMesh>
        <instancedMesh ref={dots} args={[undefined, undefined, signals.length]} frustumCulled={false}>
          <sphereGeometry args={[0.02, 10, 10]} />
          <meshBasicMaterial />
        </instancedMesh>
      </group>
      <OrbitControls enableZoom={false} enablePan={false} enableDamping minPolarAngle={0.8} maxPolarAngle={1.3} makeDefault />
    </group>
  );
}

export default function System3D(props: Props) {
  return (
    <Canvas
      orthographic
      flat
      camera={{ position: [1600, 1000, 1600], zoom: 1, near: 1, far: 8000 }}
      dpr={[1, 1.5]}
      frameloop={props.active ? "demand" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      role="img"
      aria-label="A system drawn as five layers of parts, joined by the things they depend on, with one request traced through it. Use the list beside it to select a layer."
    >
      <Scene {...props} />
    </Canvas>
  );
}
