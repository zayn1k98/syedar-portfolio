"use client";

import { useRef } from "react";
import { useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { useReduced } from "@/lib/hooks";
import styles from "./Chapter.module.css";

/**
 * A section the Unfolding Line passes through. `line` is a path in a 0..100 box stretched
 * over the section, so each section's line starts where the last one ended. It is revealed
 * from the top as the reader scrolls: the pen tip stays about two thirds down the screen.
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
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.68", last ? "end end" : "end 0.68"] });
  const clipPath = useTransform(scrollYProgress, (v) => `inset(0 0 ${((1 - v) * 100).toFixed(2)}% 0)`);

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
        // A plain element when still, so no stale clip is left behind by the animated one.
        (reduced ? (
          <svg {...svgProps}>{paths}</svg>
        ) : (
          <m.svg {...svgProps} style={{ clipPath }}>
            {paths}
          </m.svg>
        ))}
      {children}
    </Tag>
  );
}
