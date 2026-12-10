"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Edges, Line } from "@react-three/drei";
import { Vector3, type Group } from "three";
import type { Line2 } from "three-stdlib";
import { PORT_X } from "@/config";
import { palette } from "@/design/tokens";
import { useTheme } from "@/lib/hooks";
import { PEN, progress, stageTop, story } from "@/lib/story";
import type { SceneProps } from "@/components/Stage3D";
import { useFirstFrame } from "./useFirstFrame";

// Phase A placeholder: one box of five slabs that comes apart over the layer beats and back together at the end,
// and the thread passing through the stage. Everything below is a pure function of scroll (see lib/story).

const SLABS = 5;
// Stable: drei rebuilds the line's geometry when `points` changes identity. The ends are moved in useFrame.
const ends: [number, number, number][] = [
  [0, 0, 0],
  [0, -1, 0],
];
const a = new Vector3();
const b = new Vector3();
const clamp = (v: number) => Math.min(1, Math.max(0, v));

function Scene({ active, onReady }: SceneProps) {
  const t = palette[useTheme()];
  const { size, camera, invalidate } = useThree();
  const box = useRef<Group>(null);
  const slabs = useRef<Group>(null);
  const line = useRef<Line2>(null);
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

  useFrame(() => {
    const p = progress();
    const g = box.current;
    const l = line.current;
    if (!g || !l || !slabs.current) return;

    // Framed in the right half, around the port's column.
    const s = Math.min(size.width / 2, size.height) * 0.32;
    g.position.set((PORT_X / 100 - 0.5) * size.width, 0, 0);
    g.scale.setScalar(s);
    g.rotation.set(0.45, -0.6 + p * 0.25, 0);
    // Apart over the five layer beats, together again over the last two (Act V).
    const apart = clamp(p / SLABS) * (1 - clamp(p - (story.names.length - 2)));
    slabs.current.children.forEach((c, i) => (c.position.y = ((SLABS - 1) / 2 - i) * (0.2 + 0.5 * apart)));

    // The thread: in at the top edge on the port, down to the pen tip (the 2D line is drawn to the same height),
    // and out of the bottom edge once the stage has moved up past the pen. Set in screen space, so any camera works.
    const end = Math.min(size.height, Math.max(0, PEN * story.vh - stageTop()));
    const x = PORT_X / 50 - 1;
    a.set(x, 1, 0).unproject(camera);
    b.set(x, 1 - (2 * end) / size.height, 0).unproject(camera);
    l.visible = end > 0;
    l.geometry.setPositions([a.x, a.y, a.z, b.x, b.y, b.z]);
  });

  return (
    <>
      <group ref={box}>
        <group ref={slabs}>
          {Array.from({ length: SLABS }, (_, i) => (
            <mesh key={i}>
              <boxGeometry args={[1, 0.16, 1]} />
              <meshBasicMaterial color={t.surface} />
              <Edges color={t.ink} />
            </mesh>
          ))}
        </group>
      </group>
      {/* Drawn over the box, as the 2D line is drawn over the page. */}
      <Line ref={line} points={ends} color={t.thread} lineWidth={1.5} depthTest={false} renderOrder={1} frustumCulled={false} />
    </>
  );
}

export default function Story3D(props: SceneProps) {
  return (
    <Canvas
      orthographic
      flat
      camera={{ position: [0, 0, 1000], zoom: 1, near: 1, far: 4000 }}
      dpr={[1, 1.5]}
      frameloop={props.active ? "demand" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <Scene {...props} />
    </Canvas>
  );
}
