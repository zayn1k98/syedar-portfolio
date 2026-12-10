"use client";

import { ViewTransition, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { features } from "@/config";
import { motionTokens } from "@/design/tokens";
import { useReduced } from "@/lib/hooks";

// A drawing's marks: each stroke that can be drawn along its own length (solid, scaling with the drawing,
// not already measured) is drawn so, in document order, all within INK_MS; labels, dashed lines and moving
// dots fade in under them. The same order and timing for every drawing, so they read as one hand.
const INK_MS = 1800;
function ink(figure: Element) {
  const shapes = figure.querySelectorAll<SVGElement>("svg :is(path, line, polyline, polygon, rect, circle, ellipse, text)");
  shapes.forEach((el, k) => {
    if (el.hasAttribute("data-ink")) return; // marked already (an effect run twice)
    const s = getComputedStyle(el);
    const stroke =
      el.tagName !== "text" &&
      s.stroke !== "none" &&
      s.strokeDasharray === "none" &&
      s.offsetPath === "none" &&
      s.vectorEffect !== "non-scaling-stroke" &&
      !el.hasAttribute("pathLength");
    if (stroke) el.setAttribute("pathLength", "1");
    el.setAttribute("data-ink", stroke ? (s.fill === "none" ? "stroke" : "stroke fill") : "fade");
    el.style.setProperty("--ink-at", `${Math.round(k * Math.min(50, 700 / shapes.length))}ms`);
  });
}
function unink(el: Element) {
  if (el.getAttribute("data-ink")?.startsWith("stroke")) el.removeAttribute("pathLength");
  el.removeAttribute("data-ink");
  (el as SVGElement).style.removeProperty("--ink-at");
}

/** The smooth scroller, when there is one: a jump made with plain scrollTo is undone by its glide. */
export const smooth: { lenis?: { resize(): void; scrollTo(y: number, o: { immediate: boolean; force: boolean }): void } } = {};

/** Scrolls straight to y, past any glide in progress (measuring the page first: it may have just grown). */
export function jumpTo(y: number) {
  if (!smooth.lenis) return scrollTo(0, y);
  smooth.lenis.resize();
  smooth.lenis.scrollTo(y, { immediate: true, force: true });
}

export function Providers({ children }: { children: React.ReactNode }) {
  const reduced = useReduced();
  const pathname = usePathname();
  const lenis = useRef<{ destroy(): void; reset(): void; stop(): void; start(): void }>(undefined);

  // Reveals (see Reveal.tsx): branches and drawings arrive as the line's pen tip, 68% of the way down
  // the screen, reaches them. CSS does the drawing; these only mark what to draw and when.
  useEffect(() => {
    const tip = innerHeight * 0.68;
    const all = [...document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-in])")];
    for (const el of all) {
      // Already past the tip when the page opens (a link into the middle): simply there.
      if (el.getBoundingClientRect().top < tip) el.setAttribute("data-in", "");
      else if (el.dataset.reveal === "ink") ink(el);
    }
    const arrive = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-in", "");
          arrive.unobserve(e.target);
          // Once drawn, the marks come off, so later changes to a drawing behave as they always did.
          setTimeout(() => e.target.querySelectorAll("[data-ink]").forEach(unink), INK_MS);
        }
      },
      { rootMargin: "0px 0px -32% 0px" },
    );
    all.forEach((el) => el.hasAttribute("data-in") || arrive.observe(el));
    // A drawing's looping dots pause while it is off screen.
    const shown = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute("data-off", !e.isIntersecting);
    });
    document.querySelectorAll('[data-reveal="ink"]').forEach((el) => shown.observe(el));
    return () => {
      arrive.disconnect();
      shown.disconnect();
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
      if (!cancelled) smooth.lenis = lenis.current = new Lenis({ autoRaf: true, anchors: true, lerp: 0.085, stopInertiaOnNavigate: true });
    });
    return () => {
      cancelled = true;
      lenis.current?.destroy();
      lenis.current = smooth.lenis = undefined;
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
