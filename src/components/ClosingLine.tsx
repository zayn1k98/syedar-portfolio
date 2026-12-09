"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { closing } from "@/lib/closing";
import { Signature } from "./Signature";
import styles from "./ClosingLine.module.css";

// The writing, in seconds.
const WRITE = 1.5;
const noop = () => () => {};

/**
 * The page's last line, signed. When it comes into view, the pen that wrote the name at the opening writes
 * it (Signature.tsx, src/lib/handwriting.ts), once. The pen's script is imported then.
 *
 * The text stays in the page, under the writing, giving it its box: it is what is read aloud, what shows
 * without script, and what scripts/trace-signature.mjs traces (npm run trace:closing, whenever the line
 * changes). A line that is not the one traced is shown as text and not written. The written line is drawn
 * in the browser only, so its paths are not in every page's HTML. With less motion it is simply there.
 */
export function ClosingLine({ text }: { text: string }) {
  const line = useRef<HTMLSpanElement>(null);
  const traced = closing.name === text;
  const client = useSyncExternalStore(noop, () => true, () => false);

  useEffect(() => {
    const el = line.current;
    const svg = el?.querySelector("svg");
    if (!el || !svg) return;
    const show = () => {
      svg.dataset.written = "";
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("no-motion")) {
      show();
      return;
    }
    let writing: { kill: () => void } | undefined;
    let gone = false;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        // If the pen's script cannot be had, the line is shown as it is.
        import("@/lib/handwriting").then(({ handwriting }) => {
          if (!gone) writing = handwriting(svg, { duration: WRITE });
        }, show);
      },
      { threshold: 0.5 },
    );
    seen.observe(el);
    return () => {
      gone = true;
      seen.disconnect();
      writing?.kill();
    };
  }, [client]);

  return (
    <span ref={line} className={styles.line} data-closing data-pen={traced ? "" : undefined}>
      {text}
      {traced && client && (
        <span className={styles.pen} aria-hidden>
          <Signature data={closing} pen />
        </span>
      )}
    </span>
  );
}
