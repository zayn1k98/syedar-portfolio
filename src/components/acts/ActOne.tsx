"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { LINE_X, features } from "@/config";
import { site } from "@/content/site";
import { useIntroDone, useReduced } from "@/lib/hooks";
import { linePath } from "@/lib/line";
import { Stage3D } from "@/components/Stage3D";
import styles from "./ActOne.module.css";

const HeroLine = dynamic(() => import("@/components/three/HeroLine"), { ssr: false });
const still = linePath();

// The headline in three lines. Together they are `site.tagline`.
const KEY = "Figuring";

/** The key word arrives as an anagram of itself and sorts into place: it figures itself out. */
function useUnscramble(word: string, run: boolean) {
  const [text, setText] = useState(word);
  useEffect(() => {
    if (!run) return;
    let settled = 1; // the capital stays put
    let timer = 0;
    const tick = () => {
      const rest = [...word.slice(settled)];
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
      }
      setText(word.slice(0, settled) + rest.join(""));
      if (settled++ < word.length) timer = window.setTimeout(tick, 85);
    };
    timer = window.setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [word, run]);
  return text;
}

export function ActOne() {
  const ref = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  // The line has settled a little before the act lets go, so there is a beat of stillness.
  const progress = useTransform(scrollYProgress, [0, 0.85], [0, 1], { clamp: true });
  // The invitation to scroll has done its job once scrolling starts.
  const cue = useTransform(scrollYProgress, [0, 0.1], [1, 0], { clamp: true });
  const introDone = useIntroDone();
  const reduced = useReduced();
  const key = useUnscramble(KEY, introDone && !reduced && features.motion);

  return (
    <section
      ref={ref}
      id="story"
      data-act="story"
      className={styles.act}
      style={{ "--line-x": `${LINE_X.desktop}%`, "--line-x-mobile": `${LINE_X.mobile}%` } as React.CSSProperties}
    >
      <div className={styles.stage}>
        <Stage3D className={styles.form} scene={(p) => <HeroLine {...p} progress={progress} box={box} />}>
          <div ref={box} className={styles.box}>
            <svg viewBox="-500 -500 1000 1000" aria-hidden>
              <path className={`thread ${styles.still}`} d={still} pathLength={1} />
            </svg>
          </div>
        </Stage3D>

        <div className={`wrap ${styles.copy}`}>
          <h1 className={styles.title}>
            {/* The name is written once, in the header's signature; here it is for screen readers and search only. */}
            <span className="meta">
              <span className="sr-only">{site.name}, </span>Portfolio<span className="sr-only">. </span>
            </span>
            {/* Read as one sentence; the three set lines are decoration over it. */}
            <span className="sr-only">{site.tagline}</span>
            <span className={styles.display} aria-hidden>
              <span className={styles.line}>
                <span>The Art of</span>
              </span>
              <span className={styles.line} style={{ "--i": 1 } as React.CSSProperties}>
                <span>
                  <em className={styles.key}>{key}</em>
                </span>
              </span>
              <span className={styles.line} style={{ "--i": 2 } as React.CSSProperties}>
                <span>Things Out.</span>
              </span>
            </span>
          </h1>
          <div className={styles.foot}>
            <p className={styles.position}>
              I build mobile and web products. This is a record of how I work things out.
            </p>
            <ul className={`meta ${styles.facts}`}>
              <li>
                {site.role}, {site.level}
              </li>
              <li>{site.stack.primary.join(" and ")}</li>
              <li>{site.location}</li>
            </ul>
          </div>
        </div>
        <m.a href="#about" className={`meta ${styles.cue}`} style={{ opacity: cue }}>
          Begin
          <span aria-hidden />
        </m.a>
      </div>
    </section>
  );
}
