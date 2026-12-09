"use client";

import { useRef } from "react";
import { useScroll } from "motion/react";
import * as m from "motion/react-m";
import { useReduced } from "@/lib/hooks";

/**
 * A paragraph that comes into focus word by word as it is scrolled through.
 * One scroll value per paragraph; CSS works out each word's opacity (see globals.css).
 * Words are never dimmer than half ink and are all lit by the time the paragraph's end is 75% down the
 * screen. With reduced motion they are simply all there.
 */
export function Words({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduced = useReduced();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.75"] });
  const words = text.split(" ");
  const P = reduced ? "p" : m.p; // a plain element when still, so no stale --p is left behind
  return (
    <P
      ref={ref}
      data-words
      className={className}
      style={{ "--n": words.length, ...(reduced ? {} : { "--p": scrollYProgress }) } as React.CSSProperties}
    >
      {words.map((w, i) => (
        <span key={i} style={{ "--i": i } as React.CSSProperties}>
          {w}{" "}
        </span>
      ))}
    </P>
  );
}
