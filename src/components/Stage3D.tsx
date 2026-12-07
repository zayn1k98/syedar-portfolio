"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { useCan3D, useMedia } from "@/lib/hooks";
import styles from "./Stage3D.module.css";

export type SceneProps = { active: boolean; onReady: () => void };

/**
 * A 3D moment and its 2D counterpart. The 2D version (`children`) is what paints first and is
 * all that phones, low-power devices and reduced-motion visitors ever get. On capable devices
 * the 3D code is fetched once the page has loaded and gone idle, replaces the 2D version once
 * it has drawn a frame, and renders only while it is on screen.
 */
export function Stage3D({
  children,
  scene,
  className = "",
  keep2D = false,
  interactive = false,
}: {
  children: React.ReactNode;
  scene: (p: SceneProps) => React.ReactNode;
  className?: string;
  /** Keep the 2D layer visible under the 3D one (used when 2D carries labels the scene does not). */
  keep2D?: boolean;
  /** The scene is dragged. On touch screens that would trap scrolling, so those keep the 2D version. */
  interactive?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const finePointer = useMedia("(hover: hover) and (pointer: fine)");
  const can3D = useCan3D() && (!interactive || finePointer);
  const [warm, setWarm] = useState(false);
  const active = useInView(ref);
  const [ready, setReady] = useState(false);
  const live = can3D && ready;

  // Loading the 3D library and creating a canvas each take long enough to drop a frame if they
  // land mid-scroll. So on devices that will use it, each scene is set up while the page is idle
  // after load, and then waits (not rendering) until it is on screen.
  useEffect(() => {
    if (!can3D) return;
    const go = () => setWarm(true);
    // The same work would stall the pen while the opening writes the name, or the name's move to the
    // header (measured: one 55 to 85 ms gap in every run, wherever it fell). So it waits for both.
    if (document.documentElement.classList.contains("intro")) {
      addEventListener("intro:end", go);
      return () => removeEventListener("intro:end", go);
    }
    if (!window.requestIdleCallback) {
      const t = setTimeout(go, 1200);
      return () => clearTimeout(t);
    }
    const id = requestIdleCallback(go, { timeout: 4000 });
    return () => cancelIdleCallback(id);
  }, [can3D]);

  return (
    <div ref={ref} className={`${styles.stage} ${className}`} data-3d={live || undefined}>
      <div className={styles.flat} data-hidden={(live && !keep2D) || undefined}>
        {children}
      </div>
      {can3D && warm && (
        <div className={styles.scene} data-ready={ready || undefined}>
          {scene({ active, onReady: () => setReady(true) })}
        </div>
      )}
    </div>
  );
}
