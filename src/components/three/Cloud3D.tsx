"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { useFirstFrame } from "./useFirstFrame";
import { Billboard, Line, OrbitControls } from "@react-three/drei";
import { Color, type BufferAttribute, type Points } from "three";
import { palette } from "@/design/tokens";
import { useTheme } from "@/lib/hooks";
import { THRESHOLD, cloud, probes } from "@/lib/cloud";
import type { SceneProps } from "@/components/Stage3D";

const positions = new Float32Array(cloud.flatMap((c) => c.p));
const ring = Array.from({ length: 65 }, (_, i) => {
  const a = (i / 64) * Math.PI * 2;
  return [Math.cos(a) * THRESHOLD, Math.sin(a) * THRESHOLD, 0] as [number, number, number];
});

function Scene({ selected, onReady }: { selected: number; onReady: () => void }) {
  const theme = useTheme();
  const t = palette[theme];
  const pr = probes[selected];
  const points = useRef<Points>(null);
  const { invalidate, size } = useThree();
  const colours = useMemo(() => new Float32Array(cloud.length * 3), []);

  // Colour the matched cluster; everything else recedes.
  useEffect(() => {
    const base = new Color(t.muted);
    const hit = new Color(t.accent);
    cloud.forEach((c, i) => (pr.match && c.cluster === pr.nearest ? hit : base).toArray(colours, i * 3));
    const attr = points.current?.geometry.getAttribute("color") as BufferAttribute | undefined;
    if (attr) attr.needsUpdate = true;
    invalidate();
  }, [pr, t, colours, invalidate]);

  useFirstFrame(onReady);

  const line = pr.match ? t.accent : t.muted;
  return (
    <group scale={Math.min(size.width, size.height) * 0.4}>
      <points ref={points}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colours, 3]} />
        </bufferGeometry>
        <pointsMaterial size={3.5} sizeAttenuation={false} vertexColors />
      </points>
      <mesh position={pr.p}>
        <sphereGeometry args={[0.022, 16, 16]} />
        <meshBasicMaterial color={t.accent} />
      </mesh>
      <Line points={[pr.p, pr.centre]} color={line} lineWidth={1.5} dashed={!pr.match} dashSize={0.03} gapSize={0.03} />
      <Billboard position={pr.centre}>
        <Line points={ring} color={line} lineWidth={1.5} dashed={!pr.match} dashSize={0.03} gapSize={0.03} />
      </Billboard>
      <OrbitControls enableZoom={false} enablePan={false} enableDamping makeDefault />
    </group>
  );
}

export default function Cloud3D({ active, onReady, selected }: SceneProps & { selected: number }) {
  return (
    <Canvas
      orthographic
      flat
      camera={{ position: [1500, 800, 2100], zoom: 1, near: 1, far: 8000 }}
      dpr={[1, 1.5]}
      frameloop={active ? "demand" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      role="img"
      aria-label="Point cloud of face representations. Use the buttons beside it to choose a face."
    >
      <Scene selected={selected} onReady={onReady} />
    </Canvas>
  );
}
