"use client";

import { Fragment, useEffect, useRef } from "react";
import { site } from "@/content/site";
import { signature } from "@/lib/signature";
import styles from "./Intro.module.css";

const HOLD = 350; // a beat with the finished signature before it moves
// The rest of the opening, counted from the moment the name sets off. CSS reads these as --intro-* (see below).
const MOVE = 900; // the name's journey to the header
const KNOT = 900; // then the line in Act I is drawn from its top (ActOne.module.css)

// The writing. Each pen stroke takes time by its length (short ones a little longer than their share,
// as a hand does), with a short lift between strokes and a longer one between words.
const START = 150;
const WRITE = 1750; // from the first mark to the last, lifts included
const LIFT = 27;
const WORD = 115;
// The thread runs along each stroke this far ahead of the ink: the name is drawn by it, then inked.
const LEAD = 80;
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
const timing = (s: { at: number; ms: number }, lead = 0) => ({ animationDelay: `${s.at - lead}ms`, animationDuration: `${s.ms}ms` });
const [W, H] = signature.box;
const EM = signature.size;
// The trace is a run of straight segments: right for a mask, too angular for a line. Here its corners are
// rounded: a curve through the middle of each segment, bending at each corner. Only the first bend names
// its corner; "T" takes the next from the last, which lands exactly on the next corner (so no rounding here).
const rounded = (d: string) => {
  const p = d.slice(1).split("L").map((xy) => xy.split(" ").map(Number));
  if (p.length < 3) return d;
  const mids = p.slice(1, -1).map(([x, y], i) => `${(x + p[i + 2][0]) / 2} ${(y + p[i + 2][1]) / 2}`);
  return `M${p[0].join(" ")}Q${p[1].join(" ")} ${mids.join("T")}L${p[p.length - 1].join(" ")}`;
};
const thread = signature.pen.map((s) => rounded(s.d));
// The masks reach past the box: the swashes do.
const region = { x: -EM / 2, y: -EM / 2, width: W + EM, height: H + EM };
// The strokes were traced for one name in one typeface. For any other name, fall back to a plain wipe.
const traced = signature.name === site.name;

/**
 * The opening. On a full load of the home page the name is written at the centre of the screen,
 * then travels to the top-left corner and becomes the header's signature while the page appears.
 *
 * It is written the way a pen would write it. The name is real text in the signature's typeface; a
 * mask hides it, and wide strokes drawn along the pen's path (src/lib/signature.ts) uncover it. When
 * the last stroke is down the whole mask opens, so the finished name is the typeface itself whatever
 * the trace missed.
 *
 * What does the writing is the thread: a thin line in the Unfolding Line's colour that runs along the
 * same path a moment ahead of the ink, a small tip at its head. Each stretch of it is gone once the ink
 * has caught up, so the finished name carries none of it.
 *
 * The head script decides whether it plays (class "intro" on <html>), CSS does the writing, and
 * this component only does the move. So the page underneath is painted from the first frame, a
 * slow device never waits on script to see the name, and if script never runs CSS lifts the cover.
 *
 * From the move on, <html> carries "intro-cascade" for good: what the page brings in after the name
 * (the line in Act I, so far) takes its delay from it. Any key, click, tap or scroll ends it all at once.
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
    let timers: number[] = [];
    let over = false;

    const stop = () => {
      over = true;
      timers.forEach(clearTimeout);
      for (const type of inputs) removeEventListener(type, skip);
    };
    // The cover is gone and the header carries the name.
    const land = () => {
      root.classList.remove("intro", "intro-out");
      el.hidden = true;
      dispatchEvent(new Event("intro:out"));
    };
    // Nothing of the opening is left to play: heavy work elsewhere may start (see Stage3D).
    const done = () => {
      stop();
      dispatchEvent(new Event("intro:end"));
    };
    const skip = () => {
      if (over) return;
      land();
      // Whatever the name's move had set going arrives at once. (A looping animation cannot be finished.)
      if (root.classList.contains("intro-cascade"))
        for (const a of document.getAnimations())
          if (a instanceof CSSAnimation && a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
      done();
    };

    const leave = () => {
      const logo = document.querySelector<HTMLElement>("header a");
      // The header is only where the name should land while the page is at the top.
      if (over || !logo || scrollY > 0) return skip();
      const from = text.getBoundingClientRect();
      const to = logo.getBoundingClientRect();
      text.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})`;
      root.classList.replace("intro", "intro-out");
      root.classList.add("intro-cascade");
      dispatchEvent(new Event("intro:out"));
      // A few frames' grace at the end: the animations start a frame after these timers do.
      timers = [window.setTimeout(land, MOVE), window.setTimeout(done, MOVE + KNOT + 100)];
    };

    if (scrollY > 0) return skip();
    for (const type of inputs) addEventListener(type, skip, { passive: true });
    // Wait for the writing, however much of it had already played before this script arrived.
    Promise.all(text.getAnimations({ subtree: true }).map((a) => a.finished)).then(() => {
      if (over) return;
      timers = [window.setTimeout(leave, HOLD)];
    }, skip);
    // Unmounted while still writing: stand down and leave the classes, so a remount (React's development
    // double-run, for one) picks the opening up again. Unmounted later: finish, or the logo stays hidden.
    return () => (root.classList.contains("intro") ? stop() : skip());
  }, []);

  return (
    <div ref={cover} className={styles.intro} data-intro aria-hidden>
      <style>{`:root{--intro-move:${MOVE}ms;--intro-knot:${KNOT}ms}`}</style>
      <div className={styles.bg} />
      <span ref={name} className={traced ? styles.name : `${styles.name} ${styles.wipe}`}>
        {traced ? (
          <>
            {/* Holds the signature's exact box, so the move to the header is one scale. */}
            <span className={styles.ghost}>{site.name}</span>
            <svg className={styles.ink} viewBox={`0 0 ${W} ${H}`} focusable={false}>
              <mask id="intro-ink" maskUnits="userSpaceOnUse" {...region}>
                {[...pen, ...ink].map((s) => (
                  <path key={s.d} d={s.d} pathLength={1} className={styles.stroke} style={{ strokeWidth: s.width, ...timing(s) }} />
                ))}
                <rect {...region} className={styles.whole} style={{ animationDelay: `${DONE}ms` }} />
              </mask>
              {/* The thread shows only between its head and the ink behind it: one stroke of the mask opens
                  the window from the front, a second closes it from the back at the ink's own pace. (A dash
                  on the line itself would break: its width is held in screen pixels.) */}
              <mask id="intro-thread" maskUnits="userSpaceOnUse" {...region}>
                {pen.map((s) => (
                  <Fragment key={s.d}>
                    <path d={s.d} pathLength={1} className={styles.stroke} style={{ strokeWidth: 30, ...timing(s, LEAD) }} />
                    <path d={s.d} pathLength={1} className={`${styles.stroke} ${styles.spent}`} data-spent style={{ strokeWidth: 34, ...timing(s) }} />
                  </Fragment>
                ))}
              </mask>
              {/* Under the text, so the ink covers it as it arrives. */}
              <g mask="url(#intro-thread)">
                {thread.map((d) => (
                  <path key={d} d={d} className={`thread ${styles.line}`} />
                ))}
              </g>
              {/* Word by word at measured positions and widths: Safari sets SVG text without kerning. */}
              <g mask="url(#intro-ink)">
                {signature.words.map((w) => (
                  <text key={w.x} x={w.x} y={signature.baseline} fontSize={EM} textLength={w.width} lengthAdjust="spacing">
                    {w.text}
                  </text>
                ))}
              </g>
              {pen.map((s) => (
                // The thread's head. A dot drawn as a stroke with no length, so its size can be set in screen pixels (see .tip).
                <path key={s.d} d="M0 0h.01" className={styles.tip} style={{ offsetPath: `path("${s.d}")`, ...timing(s, LEAD) }} />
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
