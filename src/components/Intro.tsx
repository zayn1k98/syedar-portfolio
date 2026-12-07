"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { signature } from "@/lib/signature";
import styles from "./Intro.module.css";

const HOLD = 350; // a beat with the finished signature before it moves
const MOVE = 900; // keep in step with the transition in Intro.module.css

// The writing. Each pen stroke takes time by its length (short ones a little longer than their share,
// as a hand does), with a short lift between strokes and a longer one between words.
const START = 200;
const WRITE = 2300; // from the first mark to the last, lifts included
const LIFT = 35;
const WORD = 150;
const gap = (i: number) => (i === 0 ? 0 : signature.pen[i].word === signature.pen[i - 1].word ? LIFT : WORD);
const pace = signature.pen.map((s) => s.len ** 0.85);
const unit = (WRITE - signature.pen.reduce((sum, _, i) => sum + gap(i), 0)) / pace.reduce((a, b) => a + b);
let clock = START;
const pen = signature.pen.map((s, i) => {
  const at = (clock += gap(i));
  clock += pace[i] * unit;
  return { ...s, at: Math.round(at), ms: Math.round(pace[i] * unit) };
});
// The small pieces beside the pen's path appear as it passes them, at its speed.
const ink = signature.ink.map((s) => {
  const by = pen[s.at[0]];
  return { ...s, at: Math.round(by.at + by.ms * s.at[1]), ms: Math.max(60, Math.round((s.len * by.ms) / by.len)) };
});
const DONE = Math.round(clock);
const timing = (s: { at: number; ms: number }) => ({ animationDelay: `${s.at}ms`, animationDuration: `${s.ms}ms` });
const [W, H] = signature.box;
const EM = signature.size;
// The strokes were traced for one name in one typeface. For any other name, fall back to a plain wipe.
const traced = signature.name === site.name;

/**
 * The opening. On a full load of the home page the name is written at the centre of the screen,
 * then travels to the top-left corner and becomes the header's signature while the page appears.
 *
 * It is written the way a pen would write it. The name is real text in the signature's typeface; a
 * mask hides it, and wide strokes drawn along the pen's path (src/lib/signature.ts) uncover it, with
 * a small tip riding the front of each stroke. When the last stroke is down the whole mask opens,
 * so the finished name is the typeface itself whatever the trace missed.
 *
 * The head script decides whether it plays (class "intro" on <html>), CSS does the writing, and
 * this component only does the move. So the page underneath is painted from the first frame, a
 * slow device never waits on script to see the name, and if script never runs CSS lifts the cover.
 * Any key, click, tap or scroll ends it at once.
 */
export function Intro() {
  const cover = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = cover.current;
    const text = name.current;
    if (!el || !text || !root.classList.contains("intro")) return;
    // "scroll" covers a reload part-way down the page: the browser puts the reader back where they were.
    const inputs = ["pointerdown", "keydown", "wheel", "touchmove", "scroll"];
    let timer = 0;
    let over = false;

    const stop = () => {
      over = true;
      clearTimeout(timer);
      for (const type of inputs) removeEventListener(type, end);
    };
    const end = () => {
      if (over) return;
      stop();
      root.classList.remove("intro", "intro-out");
      el.hidden = true;
      dispatchEvent(new Event("intro:out"));
      // Nothing of the opening is left on screen: heavy work elsewhere may start (see Stage3D).
      dispatchEvent(new Event("intro:end"));
    };

    const leave = () => {
      const logo = document.querySelector<HTMLElement>("header a");
      // The header is only where the name should land while the page is at the top.
      if (over || !logo || scrollY > 0) return end();
      const from = text.getBoundingClientRect();
      const to = logo.getBoundingClientRect();
      text.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})`;
      root.classList.replace("intro", "intro-out");
      dispatchEvent(new Event("intro:out"));
      timer = window.setTimeout(end, MOVE);
    };

    if (scrollY > 0) return end();
    for (const type of inputs) addEventListener(type, end, { passive: true });
    // Wait for the writing, however much of it had already played before this script arrived.
    Promise.all(text.getAnimations({ subtree: true }).map((a) => a.finished)).then(() => {
      if (over) return;
      timer = window.setTimeout(leave, HOLD);
    }, end);
    // Unmounted while still writing: stand down and leave the classes, so a remount (React's development
    // double-run, for one) picks the opening up again. Unmounted mid-move: finish, or the logo stays hidden.
    return () => (root.classList.contains("intro-out") ? end() : stop());
  }, []);

  return (
    <div ref={cover} className={styles.intro} data-intro aria-hidden>
      <div className={styles.bg} />
      <span ref={name} className={traced ? styles.name : `${styles.name} ${styles.wipe}`}>
        {traced ? (
          <>
            {/* Holds the signature's exact box, so the move to the header is one scale. */}
            <span className={styles.ghost}>{site.name}</span>
            <svg className={styles.ink} viewBox={`0 0 ${W} ${H}`} focusable={false}>
              <mask id="intro-ink" maskUnits="userSpaceOnUse" x={-EM / 2} y={-EM / 2} width={W + EM} height={H + EM}>
                {[...pen, ...ink].map((s) => (
                  <path key={s.d} d={s.d} pathLength={1} className={styles.stroke} style={{ strokeWidth: s.width, ...timing(s) }} />
                ))}
                <rect x={-EM / 2} y={-EM / 2} width={W + EM} height={H + EM} className={styles.whole} style={{ animationDelay: `${DONE}ms` }} />
              </mask>
              {/* Word by word at measured positions and widths: Safari sets SVG text without kerning. */}
              <g mask="url(#intro-ink)">
                {signature.words.map((w) => (
                  <text key={w.x} x={w.x} y={signature.baseline} fontSize={EM} textLength={w.width} lengthAdjust="spacing">
                    {w.text}
                  </text>
                ))}
              </g>
              {pen.map((s) => (
                // A dot drawn as a stroke with no length, so its size can be set in screen pixels (see .tip).
                <path key={s.d} d="M0 0h.01" className={styles.tip} style={{ offsetPath: `path("${s.d}")`, ...timing(s) }} />
              ))}
            </svg>
          </>
        ) : (
          site.name
        )}
      </span>
    </div>
  );
}
