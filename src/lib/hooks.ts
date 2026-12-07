"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { features } from "@/config";
import type { Theme } from "@/design/tokens";

export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const mq = matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}

/**
 * True when the visitor asked for less motion, or motion is switched off in config.
 * Reads false while hydrating, then the real value, so server and browser markup agree.
 */
/** False while the opening covers the page; true from the moment it starts to lift, and when it never played. */
export function useIntroDone() {
  return useSyncExternalStore(
    (cb) => {
      addEventListener("intro:out", cb);
      return () => removeEventListener("intro:out", cb);
    },
    () => !document.documentElement.classList.contains("intro"),
    () => false,
  );
}

export function useReduced() {
  return useMedia("(prefers-reduced-motion: reduce)") || !features.motion;
}

/** The theme currently on <html>, kept in step with the switch. */
export function useTheme(): Theme {
  return useSyncExternalStore(
    (cb) => {
      const o = new MutationObserver(cb);
      o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      return () => o.disconnect();
    },
    () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
    () => "light",
  );
}

let capable: boolean | undefined;
function deviceCanRun3D() {
  if (capable === undefined) {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const lowPower =
      nav.connection?.saveData === true || (nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4;
    const canvas = document.createElement("canvas");
    capable = !lowPower && Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  }
  return capable;
}

/** 3D runs only on capable devices, at 640px and wider, with motion allowed. Everything else gets the 2D version. */
export function useCan3D() {
  const wide = useMedia("(min-width: 640px)");
  const reduced = useReduced();
  const ok = useSyncExternalStore(
    () => () => {},
    deviceCanRun3D,
    () => false,
  );
  return features.three && wide && !reduced && ok;
}

/** Which act is under the reader's eye (home page only). */
export function useActiveAct(enabled: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const o = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive((e.target as HTMLElement).dataset.act ?? null);
      },
      { rootMargin: "-45% 0px -55% 0px" },
    );
    document.querySelectorAll("[data-act]").forEach((el) => o.observe(el));
    return () => o.disconnect();
  }, [enabled]);
  return enabled ? active : null;
}
