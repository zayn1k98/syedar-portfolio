"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import { Color, MathUtils, type Fog, type Group } from "three";
import type { Line2 } from "three-stdlib";
import type { MotionValue } from "motion/react";
import { palette } from "@/design/tokens";
import { useTheme } from "@/lib/hooks";
import { LINE_POINTS, linePoint } from "@/lib/line";
import type { SceneProps } from "@/components/Stage3D";

type Props = SceneProps & {
  /** 0 at the top of Act I, 1 when the line has fully settled. */
  progress: MotionValue<number>;
  /** The square the SVG still is drawn in. The 3D line is laid exactly over it. */
  box: React.RefObject<HTMLElement | null>;
};

const positions = new Float32Array(LINE_POINTS * 3);
function fill(tangle: number) {
  for (let i = 0; i < LINE_POINTS; i++) {
    const [x, y, z] = linePoint(i / (LINE_POINTS - 1), tangle);
    positions.set([x, -y, z], i * 3); // SVG y points down, three's points up
  }
  return positions;
}
// A stable array: drei rebuilds the geometry whenever `points` changes identity.
const initial = Array.from(fill(1));

function Thread({ progress, box, onReady }: Props) {
  const group = useRef<Group>(null);
  const line = useRef<Line2>(null);
  const fogRef = useRef<Fog>(null);
  const theme = useTheme();
  const { size, invalidate, gl } = useThree();
  const state = useRef({ tangle: -1, x: 0, y: 0, turn: 0, first: true });
  const target = useMemo(() => ({ thread: new Color(), bg: new Color() }), []);
  const [startBg] = useState(palette[theme].bg);

  useEffect(() => {
    target.thread.set(palette[theme].thread);
    target.bg.set(palette[theme].bg);
    invalidate();
  }, [theme, target, invalidate]);

  useEffect(() => {
    // A mouse or trackpad only: a finger on a touch screen is scrolling, not pointing.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      state.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      state.current.y = (e.clientY / window.innerHeight) * 2 - 1;
      invalidate();
    };
    const off = progress.on("change", () => invalidate());
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      off();
      window.removeEventListener("pointermove", onMove);
    };
  }, [progress, invalidate]);

  useFrame((_, dt) => {
    const s = state.current;
    const g = group.current;
    const l = line.current;
    const el = box.current;
    const fog = fogRef.current;
    if (!g || !l || !el || !fog) return;

    // Lay the group over the still's box: one world unit is one CSS pixel.
    const b = el.getBoundingClientRect();
    const c = gl.domElement.getBoundingClientRect();
    g.position.set(b.left + b.width / 2 - c.left - size.width / 2, size.height / 2 - (b.top + b.height / 2 - c.top), 0);
    g.scale.setScalar(b.width);

    const tangle = 1 - progress.get();
    if (tangle !== s.tangle) {
      l.geometry.setPositions(fill(tangle));
      s.tangle = tangle;
    }

    // While knotted the form turns slowly and faces the pointer (turning towards it, and tilting a few degrees
    // towards its height); as it straightens it comes to rest. Damped by elapsed time, not by frame, so it moves
    // the same at 60 Hz and 120 Hz. Off screen the canvas does not render at all (Stage3D).
    const k = Math.min(dt, 0.05);
    s.turn += k * 0.12 * tangle;
    const aim = (s.turn + s.x * 0.35) * tangle;
    const tilt = s.y * 0.1 * tangle;
    g.rotation.y = MathUtils.damp(g.rotation.y, aim, 4, k);
    g.rotation.x = MathUtils.damp(g.rotation.x, tilt, 4, k);

    fog.color.lerp(target.bg, Math.min(1, k * 7));
    l.material.color.lerp(target.thread, Math.min(1, k * 7));
    // Depth cue: the far side of the knot fades into the page.
    fog.near = 1000 - b.width * 0.2;
    fog.far = 1000 + b.width * 0.75;

    if (s.first) {
      s.first = false;
      onReady();
    }
    const settling = Math.abs(aim - g.rotation.y) > 0.0005 || Math.abs(tilt - g.rotation.x) > 0.0005 || !fog.color.equals(target.bg);
    if (tangle > 0.001 || settling) invalidate();
  });

  return (
    <>
      {/* Starts in the mounting theme's colour; later theme changes ease towards `target`. */}
      <fog ref={fogRef} attach="fog" args={[startBg, 0, 1]} />
      <group ref={group}>
        <Line ref={line} points={initial} color={palette[theme].thread} lineWidth={1.5} fog />
      </group>
    </>
  );
}

export default function HeroLine(props: Props) {
  return (
    <Canvas
      orthographic
      flat
      camera={{ position: [0, 0, 1000], zoom: 1, near: 1, far: 4000 }}
      dpr={[1, 1.5]}
      frameloop={props.active ? "demand" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      style={{ pointerEvents: "none" }}
      aria-hidden
    >
      <Thread {...props} />
    </Canvas>
  );
}
