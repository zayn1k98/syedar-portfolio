"use client";

import { useEffect, useRef } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { palette } from "@/design/tokens";
import { useReduced, useTheme } from "@/lib/hooks";
import styles from "./DotField.module.css";

const fmt = new Intl.NumberFormat("en-GB");

/**
 * One dot per student. The number is the picture: no trend, no chart, nothing implied
 * beyond the count itself. Rows are drawn as the reader scrolls through them, with a
 * running count; with reduced motion the whole field is simply there.
 */
export function DotField({ count }: { count: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tally = useRef<HTMLSpanElement>(null);
  const grid = useRef({ cols: 1, rows: 1, pitch: 4, drawn: 0 });
  const reduced = useReduced();
  const theme = useTheme();
  const { scrollYProgress } = useScroll({ target: wrap, offset: ["start 0.8", "end 0.75"] });

  const paint = (progress: number) => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const g = grid.current;
    const rows = Math.round(g.rows * Math.min(1, Math.max(0, progress)));
    const dpr = c.width / c.clientWidth || 1;
    const size = Math.max(1, Math.round(g.pitch * 0.42 * dpr));
    if (rows < g.drawn) {
      ctx.clearRect(0, rows * g.pitch * dpr, c.width, c.height);
    } else {
      ctx.fillStyle = palette[theme].ink;
      for (let r = g.drawn; r < rows; r++) {
        const n = r === g.rows - 1 ? count - r * g.cols : g.cols; // the last row is usually short
        for (let i = 0; i < n; i++) ctx.fillRect(Math.round(i * g.pitch * dpr), Math.round(r * g.pitch * dpr), size, size);
      }
    }
    g.drawn = rows;
    if (tally.current) tally.current.textContent = fmt.format(Math.min(count, rows * g.cols));
  };

  // Lay the grid out for the available width, and again whenever the width or theme changes.
  useEffect(() => {
    const el = wrap.current;
    const c = canvas.current;
    if (!el || !c) return;
    const layout = () => {
      const w = el.clientWidth;
      // Aim for a field under half a screen tall: the count should read at a glance, not be scrolled through.
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const ideal = Math.min(5, Math.sqrt((w * window.innerHeight * 0.42) / count));
      // A whole number of device pixels, so the grid is even, and never so tight that dots touch.
      const pitch = Math.max(dpr >= 2 ? 3 : 2, Math.round(ideal * dpr)) / dpr;
      const cols = Math.floor(w / pitch);
      const rows = Math.ceil(count / cols);
      c.style.height = `${rows * pitch}px`;
      c.width = Math.round(w * dpr);
      c.height = Math.round(rows * pitch * dpr);
      grid.current = { cols, rows, pitch, drawn: 0 };
      paint(reduced ? 1 : scrollYProgress.get());
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, theme, reduced]);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (!reduced) paint(v);
  });

  return (
    <div ref={wrap} className={styles.field}>
      <p className={`meta ${styles.tally}`} aria-hidden>
        <span ref={tally}>{fmt.format(count)}</span> of {fmt.format(count)}
      </p>
      <canvas
        ref={canvas}
        className={styles.canvas}
        role="img"
        aria-label={`${fmt.format(count)} dots, one for each student who uses the product in a month.`}
      />
    </div>
  );
}
