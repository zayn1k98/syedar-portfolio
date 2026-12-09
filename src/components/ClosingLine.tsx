"use client";

import { useEffect, useRef } from "react";
import { closing } from "@/lib/closing";
import { Signature } from "./Signature";
import styles from "./ClosingLine.module.css";

// The writing, in seconds.
const WRITE = 1.5;

/**
 * The page's last line, signed. When it is all in view, the pen that wrote the name at the opening writes it
 * (Signature.tsx, src/lib/handwriting.ts), once. Script for that is fetched then, not with the page.
 *
 * The text stays in the page, under the writing, giving it its box: it is what is read aloud, and what
 * scripts/trace-signature.mjs traces (npm run trace:closing, whenever the line changes). A line that is not
 * the one traced is shown as text and not written. Without script, or with less motion, it is just there.
 */
export function ClosingLine({ text }: { text: string }) {
  const line = useRef<HTMLSpanElement>(null);
  const traced = closing.name === text;

  useEffect(() => {
    const el = line.current;
    const svg = el?.querySelector("svg");
    if (!el || !svg) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("no-motion")) {
      svg.dataset.written = "";
      return;
    }
    let writing: { kill: () => void } | undefined;
    let gone = false;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        import("@/lib/handwriting").then(({ handwriting }) => {
          if (!gone) writing = handwriting(svg, { duration: WRITE });
        });
      },
      { threshold: 1 },
    );
    seen.observe(el);
    return () => {
      gone = true;
      seen.disconnect();
      writing?.kill();
    };
  }, []);

  return (
    <span ref={line} className={styles.line} data-closing data-pen={traced ? "" : undefined}>
      {text}
      {traced && (
        <span className={styles.pen} aria-hidden>
          <Signature data={closing} pen />
        </span>
      )}
    </span>
  );
}
