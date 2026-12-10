"use client";

import { Component, useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useInView } from "motion/react";
import { useCan3D } from "@/lib/hooks";
import { activeBeat, progress, scrollFor, story } from "@/lib/story";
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
  // WebGL lost or failed to start: back to the drawings for good.
  const [lost, setLost] = useState(false);
  // The root, not the stage: the stage only exists once warm, and the two are on screen together.
  const active = useInView(root);
  const live = can3D && ready && !lost;
  const anchor = useRef<{ el: Element; top: number }>(undefined);
  // Set on going live: a place to go back to once the live page is measured (a reload, or a #contact arrival).
  const after = useRef<{ p?: number; hash?: string }>({});

  // Going live (or back to 2D) changes the page's height above the reader (bends in, drawings out, beats
  // lengthened), as much as a few screens when they arrived at #contact. So what they are reading is noted just
  // before, and kept in place.
  const keepPlace = () => {
    const el = [...root.current!.querySelectorAll("section, [data-beat]")].findLast(
      (e) => e.getBoundingClientRect().top <= innerHeight * 0.55,
    );
    if (el) anchor.current = { el, top: el.getBoundingClientRect().top };
  };
  const onReady = () => {
    keepPlace();
    // Arrived at #contact: in 3D that means the contact itself (see place); the rebuild is for those who scroll.
    const target = location.hash === "#contact" ? document.getElementById("contact") : null;
    if (target && Math.abs(target.getBoundingClientRect().top - parseFloat(getComputedStyle(target).scrollMarginTop)) < 4) after.current.hash = "contact";
    // A reload part way through: the browser put back a scroll position measured on the live page, onto the
    // shorter page without 3D. Go back to the same point of the story instead.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const saved = sessionStorage.getItem("story:p");
    if (nav?.type === "reload" && saved) after.current.p = +saved;
    setReady(true);
  };
  const onLost = () => {
    keepPlace();
    setLost(true);
  };
  useLayoutEffect(() => {
    const a = anchor.current;
    if (!a) return;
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
      // Under a tablet's band only the bottom half of the screen is text, so a beat is read low down: it starts
      // as it rises into view and is still below the band when it ends.
      const read = (stage.current?.offsetHeight ?? innerHeight) < 0.8 * innerHeight ? 0.9 : 0.55;
      const knots: number[] = [];
      for (let i = 0; i < beats.length; i++) {
        const box = beats[i].getBoundingClientRect();
        const hold = beats[i].querySelector<HTMLElement>(":scope > [data-hold]");
        const style = hold && getComputedStyle(hold);
        // A held text is the beat's first visible child, so it sticks once the beat's top reaches its sticky top.
        const at = Math.max(knots[knots.length - 2] ?? -Infinity, box.top + scrollY - (style?.position === "sticky" ? parseFloat(style.top) : read * innerHeight));
        knots.push(at, i);
        if (hold && style?.position === "sticky") knots.push(Math.max(at + 1, box.bottom + scrollY - hold.offsetHeight - parseFloat(style.top)), i + 0.9);
      }
      const end = beats[beats.length - 1].getBoundingClientRect().bottom + scrollY - read * innerHeight;
      knots.push(Math.max(end, knots[knots.length - 2] + 1), beats.length);
      Object.assign(story, {
        y: scrollY,
        vh: innerHeight,
        knots,
        names: beats.map((b) => b.dataset.beat!),
        railTop: first.top + scrollY,
        railBottom: last.bottom + scrollY,
        stickyTop: stage.current ? parseFloat(getComputedStyle(stage.current).top) || 0 : 0,
        stageH: stage.current?.offsetHeight ?? 0,
        read,
      });
      // Tablets: the line out of the band starts being drawn at the band's bottom edge, where the scene's thread
      // leaves it (Chapter's pen is lower down, so it would start below the band while the band is still pinned).
      const bends = el.querySelectorAll<HTMLElement>("[data-bend] > *");
      const out = bends[bends.length - 1];
      if (out && read > 0.55) out.style.setProperty("--from", `${Math.round(out.getBoundingClientRect().top + scrollY - story.stickyTop - story.stageH)}px`);
      // In 3D the way to the contact is long (the rebuild, the rest), so a jump to #contact lands on the contact.
      const contact = el.querySelector<HTMLElement>("#contact");
      const block = contact?.querySelector("dl")?.parentElement;
      const live = el.hasAttribute("data-3d");
      if (contact && block && live) contact.style.scrollMarginTop = `${Math.round(0.22 * innerHeight - (block.getBoundingClientRect().top - contact.getBoundingClientRect().top))}px`;
      else contact?.style.removeProperty("scroll-margin-top");
      if (live && after.current.p !== undefined) scrollTo(0, Math.round(scrollFor(after.current.p)));
      if (live && after.current.hash) contact?.scrollIntoView();
      if (live) after.current = {};
      mark();
      story.invalidate();
    };
    const onScroll = () => {
      story.y = scrollY;
      mark();
      story.invalidate();
    };
    const save = () => {
      const p = progress();
      if (el.hasAttribute("data-3d") && p > -1 && p < story.names.length) sessionStorage.setItem("story:p", String(p));
      else sessionStorage.removeItem("story:p");
    };
    addEventListener("pagehide", save);
    place();
    const ro = new ResizeObserver(place);
    ro.observe(document.body);
    addEventListener("resize", place);
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      removeEventListener("resize", place);
      removeEventListener("scroll", onScroll);
      removeEventListener("pagehide", save);
    };
  }, [warm]);

  return (
    <div ref={root} className={styles.story} data-3d={live || undefined}>
      {can3D && warm && !lost && (
        <div ref={rail} className={styles.rail} aria-hidden>
          <div ref={stage} className={styles.stage}>
            <div className={styles.scene} data-ready={ready || undefined}>
              <Fallback onError={onLost}>
                <Story3D active={active} onReady={onReady} onLost={onLost} />
              </Fallback>
            </div>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

/** A scene that fails to load or start (no WebGL after all, a chunk that will not load) hands over to 2D. */
class Fallback extends Component<{ onError: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The whole system as a still drawing: what phones, reduced motion and browsers without WebGL see. */
export function SystemFlat() {
  return (
    <div className={styles.flat}>
      <Flat selected={-1} onSelect={() => {}} />
    </div>
  );
}
