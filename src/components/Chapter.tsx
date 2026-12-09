"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { useReduced } from "@/lib/hooks";
import styles from "./Chapter.module.css";

const noop = () => () => {};
// Scroll-driven animation, so the line is drawn without script on every frame. Ranges are given as
// scroll offsets on the page's own timeline (Safari does not yet move view() timelines along).
const scrollDrawn = () => CSS.supports("animation-timeline: scroll()");
/** The nib's stops down the chapter (see the keyframes in Chapter.module.css): every 2.5%, close enough on a curve. */
const STOPS = 41;

/**
 * A section the Unfolding Line passes through. `line` is a path in a 0..100 box stretched
 * over the section, so each section's line starts where the last one ended. It is revealed
 * from the top as the reader scrolls: the pen tip stays about two thirds down the screen,
 * and a nib rides the end being drawn.
 */
export function Chapter({
  id,
  act,
  line,
  lineMobile,
  className = "",
  labelledBy,
  as: Tag = "section",
  last = false,
  children,
}: {
  id?: string;
  act?: boolean;
  line?: string;
  lineMobile?: string;
  className?: string;
  labelledBy?: string;
  /** "div" for a stretch of line inside a larger section. */
  as?: "section" | "div";
  /** The final stretch on a page: the line finishes exactly as the page does. */
  last?: boolean;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReduced();
  const css = useSyncExternalStore(noop, scrollDrawn, () => false);
  const drawn = Boolean(line) && !reduced && css;

  // Where on the page this chapter's line starts and finishes being drawn, and the nib's way down it.
  // Measured again whenever the page's layout or the window changes; never while scrolling.
  useEffect(() => {
    const el = ref.current;
    if (!drawn || !el) return;
    const place = () => {
      const box = el.getBoundingClientRect();
      const top = box.top + scrollY;
      el.style.setProperty("--from", `${Math.round(top - 0.68 * innerHeight)}px`);
      el.style.setProperty("--to", `${Math.round(top + box.height - (last ? 1 : 0.68) * innerHeight)}px`);
      const path = [...el.querySelectorAll<SVGPathElement>(":scope > svg path")].find((p) => p.getClientRects().length);
      if (path) nibStops(el, path, box.width, box.height);
      el.setAttribute("data-drawn", last ? "last" : "");
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(document.body);
    addEventListener("resize", place);
    return () => {
      ro.disconnect();
      removeEventListener("resize", place);
      el.removeAttribute("data-drawn");
    };
  }, [drawn, last]);

  const svgProps = {
    "data-thread": true,
    "aria-hidden": true,
    className: styles.line,
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
  };
  const paths = line && (
    <>
      <path className={`thread ${styles.desk}`} d={line} vectorEffect="non-scaling-stroke" />
      <path className={`thread ${styles.mob}`} d={lineMobile ?? line} vectorEffect="non-scaling-stroke" />
    </>
  );

  return (
    <Tag
      ref={ref}
      id={id}
      data-act={act ? id : undefined}
      aria-labelledby={Tag === "section" ? (labelledBy ?? (id ? `${id}-title` : undefined)) : undefined}
      className={`${styles.chapter} ${className}`}
    >
      {line &&
        // A plain element when still or drawn by CSS, so no stale clip is left behind by the animated one.
        (reduced || css ? (
          <svg {...svgProps}>{paths}</svg>
        ) : (
          <ScriptLine chapter={ref} last={last} {...svgProps}>
            {paths}
          </ScriptLine>
        ))}
      {drawn && <span className={styles.nib} aria-hidden />}
      {children}
    </Tag>
  );
}

/** Where scroll-driven animation is missing: the same reveal, from script on each scroll frame. */
function ScriptLine({
  chapter,
  last,
  children,
  ...props
}: { chapter: React.RefObject<HTMLDivElement | null>; last: boolean; children: React.ReactNode } & React.SVGProps<SVGSVGElement>) {
  const { scrollYProgress } = useScroll({ target: chapter, offset: ["start 0.68", last ? "end end" : "end 0.68"] });
  const clipPath = useTransform(scrollYProgress, (v) => `inset(0 0 ${((1 - v) * 100).toFixed(2)}% 0)`);
  return (
    <m.svg {...(props as object)} style={{ clipPath }}>
      {children}
    </m.svg>
  );
}

/**
 * The nib's stops, in pixels from the chapter's corner: at each 2.5% of the way down, the point where the line
 * crosses that height (the drawn end), or the line's last point once it has ended above the bottom.
 */
function nibStops(el: HTMLElement, path: SVGPathElement, width: number, height: number) {
  const length = path.getTotalLength();
  const pts = Array.from({ length: 121 }, (_, i) => path.getPointAtLength((length * i) / 120));
  const end = pts.at(-1)!;
  for (let k = 0; k < STOPS; k++) {
    const y = (100 * k) / (STOPS - 1);
    let x = end.x;
    let at = end.y;
    const i = pts.findIndex((p) => p.y >= y);
    if (i === 0) [x, at] = [pts[0].x, pts[0].y];
    else if (i > 0) {
      const [a, b] = [pts[i - 1], pts[i]];
      x = a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1);
      at = y;
    }
    el.style.setProperty(`--x${k}`, `${((x * width) / 100).toFixed(1)}px`);
    el.style.setProperty(`--y${k}`, `${((at * height) / 100).toFixed(1)}px`);
  }
}
