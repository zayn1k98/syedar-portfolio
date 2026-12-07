import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

/**
 * Draws one frame shortly after the scene exists, and reports it. A canvas does not render while it is off
 * screen, so without this its shaders would compile on the frame it scrolls into view: about 19ms
 * measured, more than a whole frame at 120 Hz.
 */
export function useFirstFrame(onReady: () => void) {
  const advance = useThree((s) => s.advance);
  const first = useRef(true);
  useFrame(() => {
    if (first.current) {
      first.current = false;
      onReady();
    }
  });
  // In a task of its own, so set-up and first frame do not add up to one long task.
  useEffect(() => {
    const t = setTimeout(() => advance(performance.now()), 200);
    return () => clearTimeout(t);
  }, [advance]);
}
