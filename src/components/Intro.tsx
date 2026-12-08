"use client";

import { Fragment, useEffect, useRef } from "react";
import { site } from "@/content/site";
import { curved } from "@/lib/line";
import { signature } from "@/lib/signature";
import styles from "./Intro.module.css";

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
// The trace is a run of straight segments: right for a mask, too angular for a line.
const thread = signature.pen.map((s) => curved(s.d));
// The masks reach past the box: the swashes do.
const region = { x: -EM / 2, y: -EM / 2, width: W + EM, height: H + EM };
// The strokes were traced for one name in one typeface. For any other name, fall back to a plain wipe.
const traced = signature.name === site.name;

// Where the pen leaves the last letter, and which way it is heading as it does (signature units).
const [[fromX, fromY], END] = pen[pen.length - 1].d.split("L").slice(-2).map((xy) => xy.split(" ").map(Number));
const OUT = [(END[0] - fromX) / Math.hypot(END[0] - fromX, END[1] - fromY), (END[1] - fromY) / Math.hypot(END[0] - fromX, END[1] - fromY)];

// What follows the writing, counted from the moment the thread's head runs off the last letter.
// CSS reads the ones it needs as --intro-* (see the style element below).
const GLIDE = LEAD + 40; // the name sets off for the header once the ink has caught up with the thread
const MOVE = 800; // its journey there: away at once and a long time settling, so it is clear of the line before the thread gets there
const LEG = 460; // meanwhile the thread crosses the screen to the top of the line in Act I
const TRAIL = 2 * LEAD; // how long any point of that crossing stays lit: long enough to read as a line, not a spark
const KNOT = 900; // which is then drawn from there (ActOne.module.css)
// The page arrives in reading order behind the name: nothing appears where the name still is.
const TITLE = LEG; // the headline's first line, as the thread reaches the line: the name is clear of it by then (scripts/qa.mjs holds it to that)
const FOOT = TITLE + 220; // the sentence under it, with the last of its three lines
const NAV = GLIDE + MOVE; // the rest of the header, as the name arrives in it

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
 * When its head runs off the last letter the thread does not stop. It lets go of the name and crosses
 * the screen on its own, over the top and straight down into the start of the line in Act I, which is
 * then drawn from that point: one line from the first letter to the knot. The name, meanwhile, travels
 * to the header.
 *
 * The head script decides whether it plays (class "intro" on <html>), CSS does the writing, and
 * this component does what follows it. So the page underneath is painted from the first frame, a
 * slow device never waits on script to see the name, and if script never runs CSS lifts the cover.
 *
 * Until the hand-off the cover is opaque: the name and the thread are all there is. Then it is cut away
 * and the page arrives behind the name, in order: the headline as the name clears it, the sentence under
 * it, the header's links as the name lands among them. <html> carries "intro-reveal" while that happens
 * (each part takes its delay from it) and "intro-cascade" for good (the line in Act I, once drawn, must
 * not be drawn again). Any key, click, tap or scroll ends it all at once, and so does a change of width.
 */
export function Intro() {
  const cover = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const leg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = cover.current;
    const text = name.current;
    if (!el || !text || !root.classList.contains("intro")) return;
    // "scroll" covers a reload part-way down the page: the browser puts the reader back where they were.
    const inputs = ["pointerdown", "keydown", "wheel", "touchmove", "scroll"];
    let over = false;
    // A window made wider or narrower, or a phone turned: everything measured for the hand-off is off.
    // (Height alone changes as a phone's toolbars come and go.)
    const width = innerWidth;
    const resized = () => innerWidth !== width && skip();

    const stop = () => {
      over = true;
      for (const type of inputs) removeEventListener(type, skip);
      removeEventListener("resize", resized);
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
      root.classList.remove("intro-reveal");
      dispatchEvent(new Event("intro:end"));
    };
    // What the hand-off sets going on the page. (A looping animation never ends, and cannot be finished.)
    const arriving = () => document.getAnimations().filter((a) => a instanceof CSSAnimation && a.effect?.getComputedTiming().endTime !== Infinity);
    const skip = () => {
      if (over) return;
      land();
      // All of it arrives at once.
      if (root.classList.contains("intro-reveal")) for (const a of arriving()) a.finish();
      done();
    };

    // The thread's crossing: from the end of the last letter, the way the pen was heading, over the top
    // and straight down into the first point of the line in Act I (which starts out heading straight down).
    const cross = () => {
      const paths = leg.current?.querySelectorAll("path");
      const knot = document.querySelector<SVGPathElement>("#story path.thread");
      const m = text.querySelector("svg")?.getScreenCTM();
      const k = knot?.getScreenCTM();
      if (!paths || !knot || !m || !k) return;
      const [head, tail, line, tip] = paths;
      const a = new DOMPoint(END[0], END[1]).matrixTransform(m);
      const b = knot.getPointAtLength(0).matrixTransform(k);
      const reach = Math.hypot(b.x - a.x, b.y - a.y) * 0.45;
      // Kept on the screen: on a phone the name ends close to the right edge, and the line can start close to the top.
      const out = OUT[0] > 0 ? Math.min(reach, Math.max(0, innerWidth - 12 - a.x) / OUT[0]) : reach;
      const up = Math.min(reach, Math.max(0, b.y - 10) * 3);
      const d = `M${a.x} ${a.y}C${a.x + OUT[0] * out} ${a.y + OUT[1] * out} ${b.x} ${b.y - up} ${b.x} ${b.y}`;
      for (const path of [head, tail, line]) path.setAttribute("d", d);
      tip.style.offsetPath = `path("${d}")`;
      // Quick off the letter and quick into the line, as the pen was and as the line will be drawn; unhurried between.
      const fly = { duration: LEG, easing: "cubic-bezier(0.1, 0.3, 0.9, 0.7)", fill: "both" as const };
      // The same window as in the name: opened by the head, closed behind it a fixed time later.
      head.animate({ strokeDashoffset: [1, 0] }, fly);
      tail.animate({ strokeDashoffset: [1, 0] }, { ...fly, delay: TRAIL });
      tip.animate({ offsetDistance: ["0%", "100%"], opacity: [1, 1] }, { ...fly, fill: "none" });
    };

    const leave = () => {
      const logo = document.querySelector<HTMLElement>("header a");
      // The header is only where the name should land while the page is at the top.
      if (over || !logo || scrollY > 0) return skip();
      const from = text.getBoundingClientRect();
      const to = logo.getBoundingClientRect();
      cross();
      // Set going from here, and landed when it gets there: Safari does not always start a transition that
      // is declared in the same breath as the change it should carry, and a timer would not wait for it.
      // Eased out, not in and out: on a phone the name's way to the corner runs through the place where
      // the line starts, and it has to be past there before the thread arrives.
      const glide = text.animate(
        { transform: ["none", `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})`] },
        { delay: GLIDE, duration: MOVE, easing: getComputedStyle(root).getPropertyValue("--ease-out"), fill: "both" },
      );
      glide.finished.then(() => over || land(), () => {});
      root.classList.replace("intro", "intro-out");
      root.classList.add("intro-cascade", "intro-reveal");
      dispatchEvent(new Event("intro:out"));
      // The opening is over when the last of the page has arrived, whatever CSS says that is.
      Promise.allSettled(arriving().map((a) => a.finished)).then(() => over || done());
    };

    if (scrollY > 0) return skip();
    for (const type of inputs) addEventListener(type, skip, { passive: true });
    addEventListener("resize", resized);
    // The hand-off is the moment the thread's head runs off the last letter. If that has passed before this
    // script arrived (or the name is not a traced one), it is whenever the writing is finished.
    const head = text.querySelector("[data-exit]")?.getAnimations() ?? [];
    Promise.all((head.length ? head : text.getAnimations({ subtree: true })).map((a) => a.finished)).then(() => {
      if (!over) leave();
    }, skip);
    // Unmounted while still writing: stand down and leave the classes, so a remount (React's development
    // double-run, for one) picks the opening up again. Unmounted later: finish, or the logo stays hidden.
    return () => (root.classList.contains("intro") ? stop() : skip());
  }, []);

  return (
    <div ref={cover} className={styles.intro} data-intro aria-hidden>
      <style>{`:root{--intro-leg:${LEG}ms;--intro-knot:${KNOT}ms;--intro-title:${TITLE}ms;--intro-foot:${FOOT}ms;--intro-nav:${NAV}ms}`}</style>
      <div className={styles.bg} />
      {/* The thread's crossing. In screen pixels; its path is only known at the hand-off (see `cross`). */}
      <svg ref={leg} className={styles.leg} focusable={false}>
        <mask id="intro-leg">
          <path pathLength={1} className={styles.window} style={{ strokeWidth: 12 }} />
          <path pathLength={1} className={`${styles.window} ${styles.spent}`} style={{ strokeWidth: 16 }} />
        </mask>
        <path className="thread" mask="url(#intro-leg)" />
        <path d="M0 0h.01" className={styles.tip} />
      </svg>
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
              {pen.map((s, i) => (
                // The thread's head. A dot drawn as a stroke with no length, so its size can be set in screen pixels (see .tip).
                <path key={s.d} d="M0 0h.01" className={styles.tip} data-exit={i === pen.length - 1 || undefined} style={{ offsetPath: `path("${s.d}")`, ...timing(s, LEAD) }} />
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
