"use client";

import { ViewTransition, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { features } from "@/config";
import { motionTokens } from "@/design/tokens";
import { useReduced } from "@/lib/hooks";

export function Providers({ children }: { children: React.ReactNode }) {
  const reduced = useReduced();
  const pathname = usePathname();
  const lenis = useRef<{ destroy(): void; reset(): void; stop(): void; start(): void }>(undefined);

  // Reveals: one observer for the page. Ordinary reveals start a little inside the viewport;
  // drawn branches wait for the line's pen tip, 68% of the way down the screen.
  useEffect(() => {
    const watch = (selector: string, rootMargin: string) => {
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.setAttribute("data-in", "");
            io.unobserve(e.target);
          }
        },
        { rootMargin },
      );
      document.querySelectorAll(selector).forEach((el) => io.observe(el));
      return io;
    };
    const fade = watch('[data-reveal=""]:not([data-in])', "0px 0px -12% 0px");
    const draw = watch('[data-reveal="draw"]:not([data-in])', "0px 0px -32% 0px");
    return () => {
      fade.disconnect();
      draw.disconnect();
    };
  }, [pathname]);

  // Smooth scrolling for wheel and trackpad only: native scroll is kept, touch is untouched,
  // and the library is not downloaded at all when motion is reduced.
  useEffect(() => {
    if (reduced || !matchMedia("(pointer: fine)").matches) return;
    let cancelled = false;
    import("lenis").then(({ default: Lenis }) => {
      // lerp: how much of the remaining distance is covered each frame. Lower glides longer.
      // stopInertiaOnNavigate: a link to another page ends the glide, or it would carry on
      // towards its old target on the new page.
      if (!cancelled) lenis.current = new Lenis({ autoRaf: true, anchors: true, lerp: 0.085, stopInertiaOnNavigate: true });
    });
    return () => {
      cancelled = true;
      lenis.current?.destroy();
      lenis.current = undefined;
    };
  }, [reduced]);

  // A wheel still turning when the new page arrives must not move it: drop whatever glide is left,
  // take the position the router (or Back) has just set, and ignore the wheel for a moment.
  useEffect(() => {
    const l = lenis.current;
    if (!l) return;
    l.reset();
    l.stop();
    const t = setTimeout(() => l.start(), 450);
    return () => {
      clearTimeout(t);
      l.start();
    };
  }, [pathname]);

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig
        reducedMotion={features.motion ? "user" : "always"}
        transition={{ duration: motionTokens.duration.long, ease: motionTokens.ease.out }}
      >
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

/**
 * Route transition: a plain cross-fade between pages, timed with the shared tokens (see
 * globals.css). Keyed by path, so moving between chapters on one page never triggers it,
 * and `update="none"` keeps late-loading content (the 3D scenes) from fading the page.
 * Back and forward are left alone by React, which is what keeps the reader's scroll position.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <ViewTransition key={pathname} update="none">
      {children}
    </ViewTransition>
  );
}
