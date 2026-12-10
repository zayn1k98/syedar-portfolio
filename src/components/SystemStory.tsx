"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useInView } from "motion/react";
import { useCan3D } from "@/lib/hooks";
import { activeBeat, story } from "@/lib/story";
import { Flat } from "@/components/acts/SystemDiagram";
import styles from "./SystemStory.module.css";

const Story3D = dynamic(() => import("@/components/three/Story3D"), { ssr: false });

/**
 * Acts IV and V as one scroll-driven system. The text (server-rendered children) is the track; beside it a stage
 * is pinned for the length of the rail, from the first [data-track] to the end of the last. The 3D scene is set up
 * as Stage3D does (at idle, or after the opening), and once it has drawn a frame the root gets `data-3d`: only then
 * do the drawings in [data-flat] give way, the bends of the line appear and the track's own line steps aside.
 */
export function SystemStory({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const can3D = useCan3D();
  const [warm, setWarm] = useState(false);
  const [ready, setReady] = useState(false);
  // The root, not the stage: the stage only exists once warm, and the two are on screen together.
  const active = useInView(root);
  const live = can3D && ready;
  const anchor = useRef<{ el: Element; top: number }>(undefined);

  // Going live changes the page's height above the reader (bends in, drawings out, beats lengthened), as much as a
  // few screens when they arrived at #contact. So what they are reading is noted just before, and kept in place.
  const onReady = () => {
    const el = [...root.current!.querySelectorAll("section, [data-beat]")].findLast(
      (e) => e.getBoundingClientRect().top <= innerHeight * 0.55,
    );
    if (el) anchor.current = { el, top: el.getBoundingClientRect().top };
    setReady(true);
  };
  useLayoutEffect(() => {
    const a = anchor.current;
    if (!live || !a) return;
    anchor.current = undefined;
    scrollTo(0, scrollY + a.el.getBoundingClientRect().top - a.top);
  }, [live]);

  // Same warm-up as Stage3D: never on scroll approach, and never while the opening is writing the name.
  useEffect(() => {
    if (!can3D) return;
    const go = () => setWarm(true);
    if (document.documentElement.classList.contains("intro")) {
      addEventListener("intro:end", go);
      return () => removeEventListener("intro:end", go);
    }
    if (!window.requestIdleCallback) {
      const t = setTimeout(go, 1200);
      return () => clearTimeout(t);
    }
    const id = requestIdleCallback(go, { timeout: 4000 });
    return () => cancelIdleCallback(id);
  }, [can3D]);

  // Beats and the rail are measured whenever the layout or the window changes (and when 3D goes live, as the
  // page's height changes with it); scrolling only stores scrollY.
  useEffect(() => {
    const el = root.current!;
    let shown = "";
    const mark = () => {
      const beat = activeBeat();
      if (beat !== shown) el.setAttribute("data-beat-active", (shown = beat));
    };
    const place = () => {
      const top = el.getBoundingClientRect().top + scrollY;
      const tracks = el.querySelectorAll<HTMLElement>("[data-track]");
      const first = tracks[0].getBoundingClientRect();
      const last = tracks[tracks.length - 1].getBoundingClientRect();
      rail.current?.style.setProperty("top", `${first.top + scrollY - top}px`);
      rail.current?.style.setProperty("height", `${last.bottom - first.top}px`);
      const beats = [...el.querySelectorAll<HTMLElement>("[data-beat]")];
      const boxes = beats.map((b) => b.getBoundingClientRect());
      Object.assign(story, {
        y: scrollY,
        vh: innerHeight,
        beats: [...boxes.map((b) => b.top + scrollY), boxes[boxes.length - 1].bottom + scrollY],
        names: beats.map((b) => b.dataset.beat!),
        railTop: first.top + scrollY,
        railBottom: last.bottom + scrollY,
        stickyTop: stage.current ? parseFloat(getComputedStyle(stage.current).top) || 0 : 0,
        stageH: stage.current?.offsetHeight ?? 0,
        // Under a tablet's band only the bottom half of the screen is text, so a beat is read low down: it starts
        // as it rises into view and is still below the band when it ends.
        read: (stage.current?.offsetHeight ?? innerHeight) < 0.8 * innerHeight ? 0.9 : 0.55,
      });
      mark();
      story.invalidate();
    };
    const onScroll = () => {
      story.y = scrollY;
      mark();
      story.invalidate();
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(document.body);
    addEventListener("resize", place);
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      removeEventListener("resize", place);
      removeEventListener("scroll", onScroll);
    };
  }, [warm]);

  return (
    <div ref={root} className={styles.story} data-3d={live || undefined}>
      {can3D && warm && (
        <div ref={rail} className={styles.rail} aria-hidden>
          <div ref={stage} className={styles.stage}>
            <div className={styles.scene} data-ready={ready || undefined}>
              <Story3D active={active} onReady={onReady} />
            </div>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

/** The whole system as a still drawing: what phones, reduced motion and browsers without WebGL see. */
export function SystemFlat() {
  return (
    <div className={styles.flat}>
      <Flat selected={-1} onSelect={() => {}} />
    </div>
  );
}
