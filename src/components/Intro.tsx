"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { handwriting } from "@/lib/handwriting";
import { signature } from "@/lib/signature";
import { Signature } from "./Signature";
import styles from "./Intro.module.css";

// The writing, in seconds: a breath before the pen comes down, the name, and a moment to look at it.
const START = 0.1;
const WRITE = 3.2;
const REST = 0.25;

// What follows the writing, in ms from the hand-off. CSS reads the ones it needs as --intro-* (see the style element below).
const GLIDE = 120; // the name sets off for the header as the thread leaves it
const MOVE = 800; // its journey there: away at once and a long time settling, so it is clear of the line before the thread gets there
const LEG = 460; // meanwhile the thread crosses the screen to the top of the line in Act I
const TRAIL = 160; // how long any point of that crossing stays lit: long enough to read as a line, not a spark
const KNOT = 900; // which is then drawn from there (ActOne.module.css)
// The page arrives in reading order behind the name: nothing appears where the name still is.
const TITLE = LEG; // the headline's first line, as the thread reaches the line: the name is clear of it by then (scripts/qa.mjs holds it to that)
const FOOT = TITLE + 220; // the sentence under it, with the last of its three lines
const NAV = GLIDE + MOVE; // the rest of the header, as the name arrives in it

/**
 * The opening. On a full load of the home page the name is written at the centre of the screen,
 * then travels to the top-left corner and becomes the header's signature while the page appears.
 *
 * It is written as a pen writes it. The name is the signature (Signature.tsx, with its pen): the script
 * typeface's own letters as paths, uncovered stroke by stroke, in the order and at the pace of a hand, by
 * GSAP (src/lib/handwriting.ts). A small tip rides the end of the line and is gone when the last stroke is
 * down. The signature is one name, traced (scripts/trace-signature.mjs): any other is plain text, shown
 * and not written. It is rendered here, in the client, so that its paths are in the page once and in
 * script once: handed in from the server they were in the page twice, and held the first paint back.
 *
 * Then a thread leaves the end of the last letter. It crosses the screen on its own, over the top and
 * straight down into the start of the line in Act I, which is then drawn from that point: one line from
 * the name to the knot. The name, meanwhile, travels to the header.
 *
 * The head script decides whether it plays (class "intro" on <html>) and this component does the rest.
 * The page underneath is painted from the first frame, under the cover; if script never runs, CSS lifts
 * the cover.
 *
 * Until the hand-off the cover is opaque: the name is all there is. Then it is cut away and the page
 * arrives behind the name, in order: the headline as the name clears it, the sentence under it, the
 * header's links as the name lands among them. <html> carries "intro-reveal" while that happens (each
 * part takes its delay from it) and "intro-cascade" for good (the line in Act I, once drawn, must not be
 * drawn again). Any key, click, tap or scroll ends it all at once, and so does a change of width.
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
    const signature = text.querySelector("svg");
    // "scroll" covers a reload part-way down the page: the browser puts the reader back where they were.
    const inputs = ["pointerdown", "keydown", "wheel", "touchmove", "scroll"];
    let over = false;
    // What is still to come when the opening ends early, to be called off.
    const pending: (() => void)[] = [];
    // A window made wider or narrower, or a phone turned: everything measured for the hand-off is off.
    // (Height alone changes as a phone's toolbars come and go.)
    const width = innerWidth;
    const resized = () => innerWidth !== width && skip();

    const stop = () => {
      over = true;
      for (const cancel of pending) cancel();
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
    // What the hand-off sets going on the page. (A looping animation never ends, and cannot be finished; one
    // driven by scrolling, like the line in each act, arrives with the scroll and not with time.)
    const arriving = () => document.getAnimations().filter((a) => a instanceof CSSAnimation && a.timeline === document.timeline && a.effect?.getComputedTiming().endTime !== Infinity);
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
      // The pen's last stroke: where it ends, and which way it was heading as it did.
      const last = Array.from(signature?.querySelectorAll<SVGPathElement>("[data-stroke] path") ?? []).at(-1);
      const m = signature?.getScreenCTM();
      const k = knot?.getScreenCTM();
      if (!paths || !knot || !last || !m || !k) return;
      const [head, tail, line, tip] = paths;
      const length = last.getTotalLength();
      const [before, a] = [length - 8, length].map((at) => last.getPointAtLength(at).matrixTransform(m));
      const way = [(a.x - before.x) / Math.hypot(a.x - before.x, a.y - before.y), (a.y - before.y) / Math.hypot(a.x - before.x, a.y - before.y)];
      const b = knot.getPointAtLength(0).matrixTransform(k);
      const reach = Math.hypot(b.x - a.x, b.y - a.y) * 0.45;
      // Kept on the screen: on a phone the name ends close to the right edge, and the line can start close to the top.
      const out = way[0] > 0 ? Math.min(reach, Math.max(0, innerWidth - 12 - a.x) / way[0]) : reach;
      const up = Math.min(reach, Math.max(0, b.y - 10) * 3);
      const d = `M${a.x} ${a.y}C${a.x + way[0] * out} ${a.y + way[1] * out} ${b.x} ${b.y - up} ${b.x} ${b.y}`;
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

    // Script was so long coming that CSS has lifted the cover ("bail" in Intro.module.css): the reader has the
    // page already, and is not to have it taken away again.
    if (scrollY > 0 || getComputedStyle(el).visibility === "hidden") return skip();
    for (const type of inputs) addEventListener(type, skip, { passive: true });
    addEventListener("resize", resized);
    // Script is here, and will end the opening itself: CSS need not lift the cover (see "bail" in Intro.module.css).
    el.style.animation = "none";
    // The hand-off comes when the name is written and has been looked at for a moment.
    if (signature) {
      const writing = handwriting(signature, { delay: START, duration: WRITE, onComplete: () => over || leave() }).to({}, { duration: REST });
      pending.push(() => writing.kill());
    } else {
      // A name with no signature is not written: it is shown for a moment, and that is all.
      const shown = setTimeout(() => over || leave(), 1000);
      pending.push(() => clearTimeout(shown));
    }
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
      <span ref={name} className={styles.name}>
        {signature.name === site.name ? (
          <>
            {/* Holds the signature's exact box, so the move to the header is one scale. */}
            <span className={styles.ghost}>{site.name}</span>
            <Signature pen />
          </>
        ) : (
          site.name
        )}
      </span>
    </div>
  );
}
