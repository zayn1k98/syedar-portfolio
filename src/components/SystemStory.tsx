"use client";

import { Component, useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useInView } from "motion/react";
import { useCan3D, useMedia } from "@/lib/hooks";
import { activeBeat, progress, scrollFor, story } from "@/lib/story";
import { jumpTo } from "@/components/Providers";
import { Flat } from "@/components/acts/SystemDiagram";
import styles from "./SystemStory.module.css";

const Story3D = dynamic(() => import("@/components/three/Story3D"), { ssr: false });

/** Where in the story each history entry was left (progress, in its history.state), to come back to it. */
const KEY = "storyP";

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
  // Not on a short screen either (a landscape phone would get a band of a few lines).
  const tall = useMedia("(min-height: 560px)");
  const can3D = useCan3D() && tall;
  const [warm, setWarm] = useState(false);
  const [ready, setReady] = useState(false);
  // WebGL lost or failed to start: back to the drawings for good.
  const [lost, setLost] = useState(false);
  // The scene is unmounted when 3D stops applying (a narrower window), so it must draw again before it is live.
  if (!can3D && ready) setReady(false);
  // The root, not the stage: the stage only exists once warm, and the two are on screen together.
  const active = useInView(root);
  const live = can3D && ready && !lost;
  const anchor = useRef<{ el: Element; top: number }>(undefined);
  // A place to go back to once the live page is measured: where this history entry was left (a reload, Back or
  // Forward), or the contact for a #contact arrival.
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
    setReady(true);
  };
  const onLost = () => {
    if (!root.current) return;
    keepPlace();
    setLost(true);
  };
  useLayoutEffect(() => {
    const a = anchor.current;
    if (!a) return;
    anchor.current = undefined;
    jumpTo(scrollY + a.el.getBoundingClientRect().top - a.top);
  }, [live]);

  // Coming back to this entry (a reload, Back, Forward): the browser puts back a scroll position measured on the
  // live page, onto the shorter page without 3D. Once live, the same point of the story is restored instead, unless
  // the reader has moved on by then.
  useEffect(() => {
    const p = history.state?.[KEY];
    if (typeof p !== "number") return;
    after.current.p = p;
    const moved = () => (after.current.p = undefined);
    const kinds = ["wheel", "touchstart", "keydown", "pointerdown"];
    for (const k of kinds) addEventListener(k, moved, { capture: true, passive: true, once: true });
    return () => kinds.forEach((k) => removeEventListener(k, moved, { capture: true }));
  }, []);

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
      if (beat === shown) return;
      // The beat being played is marked, so the held text of the others can step back (SystemStory.module.css).
      el.querySelector(`[data-beat="${shown}"]`)?.removeAttribute("data-on");
      el.querySelector(`[data-beat="${beat}"]`)?.setAttribute("data-on", "");
      el.setAttribute("data-beat-active", (shown = beat));
    };
    // The point of the story being read, while live, so a change of layout (a resize, a rotation) keeps it.
    // Only once the beats have been measured live: until then progress maps scroll onto the page without 3D.
    let reading: number | undefined;
    let measured = false;
    const place = () => {
      const live = el.hasAttribute("data-3d");
      const keep = live && measured ? reading : undefined;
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
      // Held text is centred on what it is held against: the stage on desktop (where the system is framed), the
      // screen below the band on a tablet. A block taller than that starts at its top instead.
      const pin = stage.current ? parseFloat(getComputedStyle(stage.current).top) || 0 : 0;
      const [from, to2] = read > 0.55 ? [pin + (stage.current?.offsetHeight ?? 0), innerHeight] : [pin, pin + (stage.current?.offsetHeight ?? innerHeight)];
      for (const hold of el.querySelectorAll<HTMLElement>("[data-beat] > [data-hold]")) {
        const top = `${Math.round(Math.max(from + 24, (from + to2 - hold.offsetHeight) / 2))}px`;
        if (hold.style.getPropertyValue("--hold-top") !== top) hold.style.setProperty("--hold-top", top);
      }
      const knots: number[] = [];
      for (let i = 0; i < beats.length; i++) {
        const box = beats[i].getBoundingClientRect();
        const hold = beats[i].querySelector<HTMLElement>(":scope > [data-hold]");
        const style = hold && getComputedStyle(hold);
        // A held text is the beat's first visible child, so it sticks once the beat's top reaches its sticky top.
        const at = Math.max(knots[knots.length - 2] ?? -Infinity, box.top + scrollY - (style?.position === "sticky" ? parseFloat(style.top) : read * innerHeight));
        // An essay's text is held over the middle 0.1..0.9 of its beat: the first and last tenth are the scroll
        // between essays, where one text leaves and the next arrives while the scene reframes (anatomy's essay()).
        const [held, let_go] = beats[i].dataset.beat!.startsWith("essay-") ? [0.1, 0.9] : [0, 0.95];
        knots.push(at, i + held);
        if (hold && style?.position === "sticky") knots.push(Math.max(at + 1, box.bottom + scrollY - hold.offsetHeight - parseFloat(style.top)), i + let_go);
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
      const margin = contact && block ? Math.round(0.22 * innerHeight - (block.getBoundingClientRect().top - contact.getBoundingClientRect().top)) : 0;
      if (contact && live) contact.style.scrollMarginTop = `${margin}px`;
      else contact?.style.removeProperty("scroll-margin-top");
      let to = keep !== undefined ? scrollFor(keep) : undefined;
      if (live && after.current.p !== undefined) to = scrollFor(after.current.p);
      if (live && after.current.hash && contact) to = contact.getBoundingClientRect().top + scrollY - margin;
      if (live) after.current = {};
      if (to !== undefined && Math.abs(to - scrollY) > 1) jumpTo(Math.round(to));
      story.y = scrollY;
      measured = live;
      reading = live ? progress() : undefined;
      mark();
      story.invalidate();
    };
    const onScroll = () => {
      story.y = scrollY;
      if (measured) reading = progress();
      mark();
      clearTimeout(saving);
      saving = setTimeout(save, 200);
      // Nothing to draw while the stage is off screen.
      if (scrollY + innerHeight > story.railTop && scrollY < story.railBottom) story.invalidate();
    };
    // This entry's place in the story, kept in its history state: after a pause in scrolling, and before a link
    // (clicks are seen before the router's) or the page is left.
    let saving: ReturnType<typeof setTimeout> | undefined;
    let saved: number | undefined;
    const save = () => {
      clearTimeout(saving);
      const p = progress();
      const keep = el.hasAttribute("data-3d") && p > -1 && p < story.names.length ? p : undefined;
      if (keep === saved) return;
      saved = keep;
      const state = { ...history.state };
      if (keep === undefined) delete state[KEY];
      else state[KEY] = keep;
      history.replaceState(state, "");
    };
    addEventListener("pagehide", save);
    addEventListener("click", save, true);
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
      removeEventListener("click", save, true);
      clearTimeout(saving);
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
